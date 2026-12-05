'use strict';

/**
 * Application error hierarchy. Codes match app/core/errors.py exactly; the
 * HTTP status is specific to this runtime.
 */
class AppError extends Error {
  constructor(message, { code = 'INTERNAL_ERROR', status = 500, details } = {}) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

class ValidationError extends AppError {
  constructor(message, details) {
    super(message, { code: 'VALIDATION_ERROR', status: 400, details });
  }
}

class NotFoundError extends AppError {
  constructor(message, code = 'NOT_FOUND') {
    super(message, { code, status: 404 });
  }
}

class InvalidTransitionError extends AppError {
  constructor(state, eventType) {
    super(`Event "${eventType}" is not permitted in state "${state}"`, {
      code: 'INVALID_TRANSITION',
      status: 409,
      details: { state, eventType },
    });
  }
}

class NoStrategyAvailableError extends AppError {
  constructor() {
    super('No recommendation strategy is available', {
      code: 'NO_STRATEGY_AVAILABLE',
      status: 503,
    });
  }
}

class PayloadTooLargeError extends AppError {
  constructor(limit) {
    super(`Request body exceeds ${limit} bytes`, { code: 'PAYLOAD_TOO_LARGE', status: 413 });
  }
}

module.exports = {
  AppError,
  ValidationError,
  NotFoundError,
  InvalidTransitionError,
  NoStrategyAvailableError,
  PayloadTooLargeError,
};
