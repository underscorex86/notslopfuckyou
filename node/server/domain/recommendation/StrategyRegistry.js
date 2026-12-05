'use strict';

const { AbstractRecommendationStrategy } = require('./strategies/AbstractRecommendationStrategy');

/**
 * Holds all known recommendation strategies, keyed by id.
 */
class StrategyRegistry {
  constructor() {
    this._strategies = new Map();
  }

  register(strategy) {
    if (!(strategy instanceof AbstractRecommendationStrategy)) {
      throw new TypeError('Strategy must extend AbstractRecommendationStrategy');
    }
    if (this._strategies.has(strategy.id)) {
      throw new Error(`Strategy "${strategy.id}" is already registered`);
    }
    this._strategies.set(strategy.id, strategy);
    return this;
  }

  get(id) {
    return this._strategies.get(id) || null;
  }

  /** Strategies that are enabled and carry a positive weight. */
  getEnabled() {
    return [...this._strategies.values()].filter((s) => s.enabled && s.weight > 0);
  }
}

module.exports = { StrategyRegistry };
