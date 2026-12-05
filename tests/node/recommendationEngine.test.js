'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { RecommendationEngine } = require('../../node/server/domain/recommendation/RecommendationEngine');
const { StrategyRegistry } = require('../../node/server/domain/recommendation/StrategyRegistry');
const { HydrationStrategy } = require('../../node/server/domain/recommendation/strategies/HydrationStrategy');
const { SelfDirectedStrategy } = require('../../node/server/domain/recommendation/strategies/SelfDirectedStrategy');
const { MessageCatalog } = require('../../node/server/i18n/MessageCatalog');
const { EventBus } = require('../../node/server/core/EventBus');
const { Logger } = require('../../node/server/core/Logger');
const { LOCALES_DIR } = require('../../node/server/bootstrap/registerServices');

function buildEngine(roll, weights = { hydration: 0.5, selfDirected: 0.5 }) {
  const messages = MessageCatalog.load({ dir: LOCALES_DIR, locale: 'en' });
  const registry = new StrategyRegistry()
    .register(new HydrationStrategy({ messages, weight: weights.hydration }))
    .register(new SelfDirectedStrategy({ messages, weight: weights.selfDirected }));
  return new RecommendationEngine({
    strategyRegistry: registry,
    randomness: { nextFloat: () => roll },
    eventBus: new EventBus(),
    logger: new Logger({ level: 'silent' }),
  });
}

test('low roll selects the hydration strategy', () => {
  const result = buildEngine(0.1).recommend();
  assert.equal(result.code, 'HYDRATE');
  assert.equal(result.text, 'Drink water.');
});

test('high roll selects the self-directed strategy', () => {
  assert.equal(buildEngine(0.9).recommend().code, 'SELF_DIRECTED');
});

test('a strategy with zero weight is never selected', () => {
  const engine = buildEngine(0.1, { hydration: 0, selfDirected: 1 });
  assert.equal(engine.recommend().code, 'SELF_DIRECTED');
});

test('throws when no strategy is available', () => {
  const engine = buildEngine(0.5, { hydration: 0, selfDirected: 0 });
  assert.throws(() => engine.recommend(), { code: 'NO_STRATEGY_AVAILABLE' });
});
