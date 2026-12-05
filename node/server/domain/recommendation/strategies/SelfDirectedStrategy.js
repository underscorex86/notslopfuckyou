'use strict';

const { AbstractRecommendationStrategy } = require('./AbstractRecommendationStrategy');

/** Recommends a self-directed activity. */
class SelfDirectedStrategy extends AbstractRecommendationStrategy {
  get id() {
    return 'selfDirected';
  }

  get code() {
    return 'SELF_DIRECTED';
  }

  get messageKey() {
    return 'guidance.selfDirected';
  }
}

module.exports = { SelfDirectedStrategy };
