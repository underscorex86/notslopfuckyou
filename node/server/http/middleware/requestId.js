'use strict';

const crypto = require('crypto');

/**
 * Assigns a correlation id to every request and echoes it in the response
 * headers so client-side reports can be matched against server logs.
 */
function requestId() {
  return async function requestIdMiddleware(ctx) {
    ctx.requestId = crypto.randomUUID();
    ctx.res.setHeader('X-Request-Id', ctx.requestId);
  };
}

module.exports = { requestId };
