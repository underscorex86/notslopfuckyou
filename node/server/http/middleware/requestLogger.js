'use strict';

/**
 * Logs one line per completed request at debug level.
 */
function requestLogger({ logger }) {
  const log = logger.child('access');
  return async function requestLoggerMiddleware(ctx) {
    const startedAt = process.hrtime.bigint();
    ctx.res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      log.debug(
        `${ctx.req.method} ${ctx.url.pathname} ${ctx.res.statusCode} ${durationMs.toFixed(1)}ms`
      );
    });
  };
}

module.exports = { requestLogger };
