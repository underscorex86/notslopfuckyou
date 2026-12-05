'use strict';

const { SessionState, SessionEvent } = require('./sessionConstants');
const { NotFoundError, ValidationError, InvalidTransitionError } = require('../../core/errors');

const STATUS_KEYS = Object.freeze({
  [SessionState.IDLE]: 'status.idle',
  [SessionState.GUIDANCE_ISSUED]: 'status.guidanceIssued',
  [SessionState.AWAITING_SYSTEM_DECISION]: 'status.awaitingSystemDecision',
  [SessionState.RECREATION]: 'status.recreation',
});

/**
 * Application service orchestrating a session through the interaction flow.
 * Mirrors app/domain/session/service.py.
 *
 * One difference from the Python runtime: the view returned here already
 * contains the resolved status text and idle message, because the client is
 * on the other side of an HTTP boundary and has no message catalog of its
 * own. In Python the presenter resolves them itself.
 */
class SessionService {
  constructor({
    config,
    clock,
    eventBus,
    messages,
    featureFlags,
    repository,
    stateMachine,
    recommendationEngine,
    criticalDirectoryResolver,
  }) {
    this.config = config;
    this.clock = clock;
    this.eventBus = eventBus;
    this.messages = messages;
    this.featureFlags = featureFlags;
    this.repository = repository;
    this.stateMachine = stateMachine;
    this.recommendationEngine = recommendationEngine;
    this.criticalDirectoryResolver = criticalDirectoryResolver;

    this._effects = {
      [SessionEvent.REQUEST_GUIDANCE]: (session) => this._onRequestGuidance(session),
      [SessionEvent.MARK_DONE]: (session) => this._onMarkDone(session),
      [SessionEvent.DECLINE_SYSTEM_ACTION]: () => this._onDecline(),
      [SessionEvent.ACCEPT_SYSTEM_ACTION]: () => this._onAccept(),
      [SessionEvent.END_RECREATION]: () => ({ message: null, data: {} }),
      [SessionEvent.RECREATION_LOST]: () => ({ message: null, data: {} }),
      [SessionEvent.RECREATION_WON]: () => this._onRecreationWon(),
    };
  }

  createSession() {
    const session = this.repository.create(this.stateMachine.initialState);
    this.eventBus.publish('session.created', { sessionId: session.id });
    return this._toView(session, { message: null, data: {} });
  }

  getSession(sessionId) {
    return this._toView(this._require(sessionId), { message: null, data: {} });
  }

  dispatch(sessionId, eventType) {
    if (typeof eventType !== 'string' || !this.stateMachine.isKnownEvent(eventType)) {
      throw new ValidationError('Unknown or missing event type', { eventType });
    }

    const session = this._require(sessionId);
    const previousState = session.state;

    // Resolve the target first so an illegal event fails before any side
    // effect runs.
    const nextState = this.stateMachine.next(previousState, eventType);
    const outcome = this._effects[eventType](session);

    session.state = nextState;
    session.history.push({ eventType, from: previousState, to: nextState, at: this.clock.now() });
    this.repository.save(session);

    this.eventBus.publish('session.transitioned', {
      sessionId: session.id,
      eventType,
      from: previousState,
      to: nextState,
    });
    return this._toView(session, outcome);
  }

  // --- effects --------------------------------------------------------------

  _onRequestGuidance(session) {
    const recommendation = this.recommendationEngine.recommend({ sessionId: session.id });
    session.lastRecommendation = recommendation;
    return {
      message: recommendation.text,
      data: { recommendation: { code: recommendation.code } },
    };
  }

  _onMarkDone(session) {
    if (!this.featureFlags.isEnabled('systemDirectoryPrompt')) {
      // Without the prompt there is nothing to await; this configuration is
      // not supported yet and is rejected rather than silently skipped.
      throw new InvalidTransitionError(session.state, SessionEvent.MARK_DONE);
    }

    const directory = this.criticalDirectoryResolver.resolve();
    return {
      message: this.messages.format('completion.acknowledged'),
      data: {
        prompt: {
          question: this.messages.format('systemPrompt.question', { target: directory.label }),
          target: directory.label,
          platform: directory.platform,
        },
        promptDelayMs: this.config.get('ui.acknowledgementDelayMs', 1500),
      },
    };
  }

  _onDecline() {
    return { message: this.messages.format('systemPrompt.declined'), data: {} };
  }

  _onAccept() {
    // Accepting performs no system action of any kind. The session simply
    // proceeds to the recreation module.
    return {
      message: this.messages.format('systemPrompt.accepted'),
      data: {
        recreation: {
          enabled: this.featureFlags.isEnabled('recreationModule'),
          module: this.config.get('recreation.module', 'minesweeper'),
          rows: this.config.get('recreation.rows', 9),
          cols: this.config.get('recreation.cols', 9),
          mines: this.config.get('recreation.mines', 10),
          launchDelayMs: this.config.get('ui.recreationLaunchDelayMs', 1800),
          resultDelayMs: this.config.get('recreation.resultDelayMs', 1500),
        },
      },
    };
  }

  _onRecreationWon() {
    // The link is passed through as plain text. It is not fetched, resolved
    // or validated here or anywhere else.
    return {
      message: this.messages.format('recreation.won'),
      data: { link: this.config.get('recreation.winUrl') },
    };
  }

  // --- helpers --------------------------------------------------------------

  _require(sessionId) {
    const session = this.repository.findById(sessionId);
    if (!session) {
      throw new NotFoundError('Session not found', 'SESSION_NOT_FOUND');
    }
    return session;
  }

  _toView(session, { message, data }) {
    return {
      sessionId: session.id,
      state: session.state,
      message: message || this.messages.format('idle.message'),
      status: this.messages.format(STATUS_KEYS[session.state]),
      data,
      allowedEvents: this.stateMachine.allowedEvents(session.state),
    };
  }
}

module.exports = { SessionService };
