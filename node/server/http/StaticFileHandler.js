'use strict';

const fs = require('fs');
const path = require('path');
const { NotFoundError, AppError } = require('../core/errors');

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
});

/**
 * Serves the client from a single root directory.
 *
 * Path handling is intentionally strict: the resolved path must remain
 * inside the root, otherwise the request is rejected.
 */
class StaticFileHandler {
  constructor({ rootDir }) {
    this.rootDir = path.resolve(rootDir);
  }

  async handle(ctx) {
    if (ctx.req.method !== 'GET' && ctx.req.method !== 'HEAD') {
      throw new AppError('Method not allowed', { code: 'METHOD_NOT_ALLOWED', status: 405 });
    }

    let relative;
    try {
      relative = decodeURIComponent(ctx.url.pathname);
    } catch (err) {
      throw new NotFoundError('Resource not found');
    }
    if (relative.endsWith('/')) {
      relative += 'index.html';
    }

    const filePath = path.resolve(this.rootDir, '.' + relative);
    const insideRoot = filePath === this.rootDir || filePath.startsWith(this.rootDir + path.sep);
    if (!insideRoot) {
      throw new NotFoundError('Resource not found');
    }

    let stat;
    try {
      stat = await fs.promises.stat(filePath);
    } catch (err) {
      throw new NotFoundError('Resource not found');
    }
    if (!stat.isFile()) {
      throw new NotFoundError('Resource not found');
    }

    ctx.res.writeHead(200, {
      'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Length': stat.size,
      // The client is small and local; never cache so edits show up on reload.
      'Cache-Control': 'no-store',
    });

    if (ctx.req.method === 'HEAD') {
      ctx.res.end();
      return;
    }

    await new Promise((resolve, reject) => {
      const stream = fs.createReadStream(filePath);
      stream.on('error', reject);
      stream.on('end', resolve);
      stream.pipe(ctx.res);
    });
  }
}

module.exports = { StaticFileHandler };
