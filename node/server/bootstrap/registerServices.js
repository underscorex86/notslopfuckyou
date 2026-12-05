'use strict';

const path = require('path');

const { Container } = require('./Container');
const { ConfigLoader } = require('../config/ConfigLoader');
const { FeatureFlagService } = require('../config/FeatureFlagService');
const { Logger } = require('../core/Logger');
const { EventBus } = require('../core/EventBus');
const { Clock } = require('../core/Clock');
const { MessageCatalog } = require('../i18n/MessageCatalog');
const { AuditSubscriber } = require('../subscribers/AuditSubscriber');
const { ClientPresenceMonitor } = require('../lifecycle/ClientPresenceMonitor');

const { RandomnessProvider } = require('../domain/recommendation/RandomnessProvider');
const { StrategyRegistry } = require('../domain/recommendation/StrategyRegistry');
const { RecommendationEngine } = require('../domain/recommendation/RecommendationEngine');
const { HydrationStrategy } = require('../domain/recommendation/strategies/HydrationStrategy');
const { SelfDirectedStrategy } = require('../domain/recommendation/strategies/SelfDirectedStrategy');
const { CriticalDirectoryResolver } = require('../domain/platform/CriticalDirectoryResolver');
const { SessionRepository } = require('../domain/session/SessionRepository');
const { SessionStateMachine } = require('../domain/session/SessionStateMachine');
const { SessionService } = require('../domain/session/SessionService');

const { Router } = require('../http/Router');
const { HttpServer } = require('../http/HttpServer');
const { StaticFileHandler } = require('../http/StaticFileHandler');
const { requestId } = require('../http/middleware/requestId');
const { requestLogger } = require('../http/middleware/requestLogger');
const { jsonBody } = require('../http/middleware/jsonBody');

const { GuidanceController } = require('../controllers/GuidanceController');
const { SystemController } = require('../controllers/SystemController');
const { HealthController } = require('../controllers/HealthController');
const { LifecycleController } = require('../controllers/LifecycleController');
const { registerRoutes } = require('../http/routes');

const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
const CONFIG_DIR = path.join(PROJECT_ROOT, 'config');
// Shared with the Python runtime.
const LOCALES_DIR = path.join(PROJECT_ROOT, 'locales');
const CLIENT_DIR = path.join(PROJECT_ROOT, 'node', 'client');

/**
 * Composition root. Every service in the Node runtime is wired here and
 * nowhere else. Keep the registration order and names aligned with
 * app/bootstrap/composition.py so the two runtimes stay comparable.
 */
function createContainer({ argv = [], env = {} } = {}) {
  const c = new Container();

  // --- infrastructure -----------------------------------------------------
  c.register('config', () => ConfigLoader.load({ configDir: CONFIG_DIR, argv, env }));
  c.register('featureFlags', () => FeatureFlagService.load({ configDir: CONFIG_DIR }));
  c.register('logger', (k) => new Logger({ level: k.resolve('config').get('logging.level', 'info') }));
  c.register('eventBus', () => new EventBus());
  c.register('clock', () => new Clock());
  c.register('messages', (k) =>
    MessageCatalog.load({ dir: LOCALES_DIR, locale: k.resolve('config').get('locale', 'en') })
  );
  c.register('auditSubscriber', (k) =>
    new AuditSubscriber({
      eventBus: k.resolve('eventBus'),
      logger: k.resolve('logger'),
      featureFlags: k.resolve('featureFlags'),
    })
  );
  c.register('clientPresenceMonitor', (k) =>
    new ClientPresenceMonitor({
      logger: k.resolve('logger'),
      graceMs: k.resolve('config').get('nodeRuntime.windowCloseGraceMs', 3000),
      startupTimeoutMs: k.resolve('config').get('nodeRuntime.startupTimeoutMs', 60000),
    })
  );

  // --- domain: recommendation ---------------------------------------------
  c.register('randomness', () => new RandomnessProvider());
  c.register('strategyRegistry', (k) => {
    const config = k.resolve('config');
    const messages = k.resolve('messages');
    return new StrategyRegistry()
      .register(new HydrationStrategy({ messages, ...config.get('guidance.strategies.hydration', {}) }))
      .register(
        new SelfDirectedStrategy({ messages, ...config.get('guidance.strategies.selfDirected', {}) })
      );
  });
  c.register('recommendationEngine', (k) =>
    new RecommendationEngine({
      strategyRegistry: k.resolve('strategyRegistry'),
      randomness: k.resolve('randomness'),
      eventBus: k.resolve('eventBus'),
      logger: k.resolve('logger'),
    })
  );

  // --- domain: platform / session -----------------------------------------
  c.register('criticalDirectoryResolver', () => new CriticalDirectoryResolver());
  c.register('sessionRepository', (k) => new SessionRepository({ clock: k.resolve('clock') }));
  c.register('sessionStateMachine', () => new SessionStateMachine());
  c.register('sessionService', (k) =>
    new SessionService({
      config: k.resolve('config'),
      clock: k.resolve('clock'),
      eventBus: k.resolve('eventBus'),
      messages: k.resolve('messages'),
      featureFlags: k.resolve('featureFlags'),
      repository: k.resolve('sessionRepository'),
      stateMachine: k.resolve('sessionStateMachine'),
      recommendationEngine: k.resolve('recommendationEngine'),
      criticalDirectoryResolver: k.resolve('criticalDirectoryResolver'),
    })
  );

  // --- http -----------------------------------------------------------------
  c.register('router', (k) => {
    const router = new Router();
    registerRoutes(router, {
      guidance: new GuidanceController({ sessionService: k.resolve('sessionService') }),
      system: new SystemController({
        config: k.resolve('config'),
        messages: k.resolve('messages'),
        featureFlags: k.resolve('featureFlags'),
      }),
      health: new HealthController({
        clock: k.resolve('clock'),
        rootDir: PROJECT_ROOT,
        presenceMonitor: k.resolve('clientPresenceMonitor'),
      }),
      lifecycle: new LifecycleController({ presenceMonitor: k.resolve('clientPresenceMonitor') }),
    });
    return router;
  });
  c.register('staticFileHandler', () => new StaticFileHandler({ rootDir: CLIENT_DIR }));
  c.register('httpServer', (k) => {
    const config = k.resolve('config');
    const logger = k.resolve('logger');
    return new HttpServer({
      config,
      logger,
      router: k.resolve('router'),
      staticFileHandler: k.resolve('staticFileHandler'),
      // Order matters: requestId must run before requestLogger.
      middleware: [
        requestId(),
        requestLogger({ logger }),
        jsonBody({ maxBytes: config.get('nodeRuntime.maxBodyBytes', 16384) }),
      ],
    });
  });

  return c;
}

module.exports = { createContainer, PROJECT_ROOT, LOCALES_DIR };
