'use strict';

/**
 * Route table. All API routes are versioned under /api/v1.
 */
function registerRoutes(router, { guidance, system, health, lifecycle }) {
  router.add('GET', '/api/v1/health', (ctx) => health.show(ctx));
  router.add('GET', '/api/v1/config', (ctx) => system.clientConfig(ctx));
  router.add('GET', '/api/v1/lifecycle', (ctx) => lifecycle.attach(ctx));

  router.add('POST', '/api/v1/sessions', (ctx) => guidance.createSession(ctx));
  router.add('GET', '/api/v1/sessions/:sessionId', (ctx) => guidance.showSession(ctx));
  router.add('POST', '/api/v1/sessions/:sessionId/events', (ctx) => guidance.dispatchEvent(ctx));
}

module.exports = { registerRoutes };
