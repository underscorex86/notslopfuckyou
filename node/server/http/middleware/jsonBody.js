'use strict';

const { ValidationError, PayloadTooLargeError } = require('../../core/errors');

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']);

/**
 * Reads and parses a JSON request body into ctx.body.
 * An empty body is treated as an empty object.
 */
function jsonBody({ maxBytes = 16384 } = {}) {
  return async function jsonBodyMiddleware(ctx) {
    if (!METHODS_WITH_BODY.has(ctx.req.method)) {
      return;
    }

    const raw = await readBody(ctx.req, maxBytes);
    if (raw.length === 0) {
      ctx.body = {};
      return;
    }

    try {
      ctx.body = JSON.parse(raw);
    } catch (err) {
      throw new ValidationError('Request body is not valid JSON');
    }
    if (ctx.body === null || typeof ctx.body !== 'object' || Array.isArray(ctx.body)) {
      throw new ValidationError('Request body must be a JSON object');
    }
  };
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;
    req.on('data', (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > maxBytes) {
        rejected = true;
        reject(new PayloadTooLargeError(maxBytes));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!rejected) resolve(Buffer.concat(chunks).toString('utf8'));
    });
    req.on('error', reject);
  });
}

module.exports = { jsonBody };
