'use strict';

const { ValidationError } = require('../core/errors');

/**
 * HTTP adapter for the session flow. Controllers translate between the
 * transport and the application service and contain no business rules.
 */
class GuidanceController {
  constructor({ sessionService }) {
    this.sessionService = sessionService;
  }

  createSession() {
    return { status: 201, data: this.sessionService.createSession() };
  }

  showSession(ctx) {
    return { status: 200, data: this.sessionService.getSession(ctx.params.sessionId) };
  }

  dispatchEvent(ctx) {
    const type = ctx.body && ctx.body.type;
    if (!type) {
      throw new ValidationError('Field "type" is required');
    }
    return { status: 200, data: this.sessionService.dispatch(ctx.params.sessionId, type) };
  }
}

module.exports = { GuidanceController };
