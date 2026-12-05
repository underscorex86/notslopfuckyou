'use strict';

const http = require('http');
const { AppError, NotFoundError } = require('../core/errors');

const API_PREFIX = '/api/';
const API_VERSION = 'v1';

/**
 * HTTP front door of the Node runtime. Runs the middleware chain, then the
 * API router, then falls through to static assets.
 *
 * Built directly on `http` from the standard library. A framework was
 * considered and rejected to keep the launcher a single `node` invocation
 * with no install step.
 */
class HttpServer {
  constructor({ config, logger, router, staticFileHandler, middleware = [] }) {
    this.config = config;
    this.logger = logger.child('http');
    this.router = router;
    this.staticFileHandler = staticFileHandler;
    this.middleware = middleware;
    this.server = null;
  }

  /**
   * Binds to the configured port, walking upwards if it is already in use.
   * @returns {Promise<{ port: number }>}
   */
  listen() {
    const host = this.config.get('nodeRuntime.host', '127.0.0.1');
    const basePort = this.config.get('nodeRuntime.port', 9898);
    const retries = this.config.get('nodeRuntime.portRetryAttempts', 10);

    return new Promise((resolve, reject) => {
      const attempt = (port, remaining) => {
        const server = http.createServer((req, res) => this._handle(req, res));
        server.once('error', (err) => {
          if (err.code === 'EADDRINUSE' && remaining > 0) {
            this.logger.warn(`Port ${port} is in use, trying ${port + 1}`);
            attempt(port + 1, remaining - 1);
          } else {
            reject(err);
          }
        });
        server.listen(port, host, () => {
          this.server = server;
          resolve({ port });
        });
      };
      attempt(basePort, retries);
    });
  }

  close() {
    return new Promise((resolve) => {
      if (!this.server) return resolve();
      this.server.close(() => resolve());
      // Long-lived connections would otherwise hold the process open.
      if (typeof this.server.closeAllConnections === 'function') {
        this.server.closeAllConnections();
      }
    });
  }

  async _handle(req, res) {
    const ctx = {
      req,
      res,
      url: new URL(req.url, 'http://localhost'),
      params: {},
      body: null,
      requestId: null,
    };

    try {
      for (const mw of this.middleware) {
        await mw(ctx);
      }

      const pathname = ctx.url.pathname;
      const match = this.router.match(req.method, pathname);
      if (match) {
        ctx.params = match.params;
        const result = await match.handler(ctx);
        // A handler that returns `streaming` has taken over the response.
        if (!result.streaming) {
          this._sendJson(ctx, result.status || 200, { ok: true, data: result.data });
        }
        return;
      }

      if (pathname.startsWith(API_PREFIX)) {
        if (this.router.hasPath(pathname)) {
          throw new AppError('Method not allowed', { code: 'METHOD_NOT_ALLOWED', status: 405 });
        }
        throw new NotFoundError(`No such endpoint: ${pathname}`);
      }

      await this.staticFileHandler.handle(ctx);
    } catch (err) {
      this._sendError(ctx, err);
    }
  }

  _sendJson(ctx, status, payload) {
    const body = JSON.stringify({
      ...payload,
      meta: { requestId: ctx.requestId, apiVersion: API_VERSION },
    });
    ctx.res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store',
    });
    ctx.res.end(body);
  }

  _sendError(ctx, err) {
    if (ctx.res.headersSent) {
      ctx.res.end();
      return;
    }
    const known = err instanceof AppError;
    if (!known) {
      this.logger.error('Unhandled error while processing request', err);
    }
    this._sendJson(ctx, known ? err.status : 500, {
      ok: false,
      error: {
        code: known ? err.code : 'INTERNAL_ERROR',
        message: known ? err.message : 'An unexpected error occurred',
        details: known ? err.details : undefined,
      },
    });
  }
}

module.exports = { HttpServer };
