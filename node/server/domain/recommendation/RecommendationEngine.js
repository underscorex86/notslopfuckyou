'use strict';

const { NoStrategyAvailableError } = require('../../core/errors');

/**
 * Selects one recommendation per request using weighted random selection
 * across all applicable strategies.
 *
 * This must stay behaviourally identical to
 * app/domain/recommendation/recommendation_engine.py. A user must not be
 * able to tell from the recommendations which runtime the launcher chose.
 */
class RecommendationEngine {
  constructor({ strategyRegistry, randomness, eventBus, logger }) {
    this.strategyRegistry = strategyRegistry;
    this.randomness = randomness;
    this.eventBus = eventBus;
    this.logger = logger.child('recommendation');
  }

  /**
   * @param {{ sessionId?: string }} [context]
   * @returns {{ code: string, text: string, strategyId: string }}
   */
  recommend(context = {}) {
    const candidates = this.strategyRegistry
      .getEnabled()
      .filter((strategy) => strategy.isApplicable(context));

    if (candidates.length === 0) {
      throw new NoStrategyAvailableError();
    }

    const selected = this._select(candidates);
    const recommendation = Object.freeze({
      code: selected.code,
      text: selected.produce(context),
      strategyId: selected.id,
    });

    this.logger.debug(`Selected strategy "${selected.id}"`);
    this.eventBus.publish('recommendation.issued', {
      sessionId: context.sessionId,
      code: recommendation.code,
    });
    return recommendation;
  }

  _select(candidates) {
    const totalWeight = candidates.reduce((sum, s) => sum + s.weight, 0);
    let roll = this.randomness.nextFloat() * totalWeight;
    for (const candidate of candidates) {
      roll -= candidate.weight;
      if (roll < 0) {
        return candidate;
      }
    }
    // Floating point edge: roll landed exactly on the upper bound.
    return candidates[candidates.length - 1];
  }
}

module.exports = { RecommendationEngine };
