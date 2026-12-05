'use strict';

/**
 * Base class for recommendation strategies.
 * Mirrors app/domain/recommendation/strategies/abstract_strategy.py.
 */
class AbstractRecommendationStrategy {
  constructor({ messages, enabled = true, weight = 1 } = {}) {
    if (new.target === AbstractRecommendationStrategy) {
      throw new TypeError('AbstractRecommendationStrategy cannot be instantiated directly');
    }
    this.messages = messages;
    this.enabled = enabled !== false;
    this.weight = Number.isFinite(weight) ? weight : 1;
  }

  /** @returns {string} unique strategy id */
  get id() {
    throw new Error('Not implemented: id');
  }

  /** @returns {string} stable outcome code */
  get code() {
    throw new Error('Not implemented: code');
  }

  /** @returns {string} key into the message catalog */
  get messageKey() {
    throw new Error('Not implemented: messageKey');
  }

  /** Hook for context-sensitive strategies. All current ones always apply. */
  isApplicable(_context) {
    return true;
  }

  produce(_context) {
    return this.messages.format(this.messageKey);
  }
}

module.exports = { AbstractRecommendationStrategy };
