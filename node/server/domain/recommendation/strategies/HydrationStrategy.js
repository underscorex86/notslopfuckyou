'use strict';

const { AbstractRecommendationStrategy } = require('./AbstractRecommendationStrategy');

/** Recommends hydration. */
class HydrationStrategy extends AbstractRecommendationStrategy {
  get id() {
    return 'hydration';
  }

  get code() {
    return 'HYDRATE';
  }

  get messageKey() {
    return 'guidance.hydration';
  }
}

module.exports = { HydrationStrategy };
