'use strict';

/**
 * In-process publish/subscribe bus for domain events.
 * Mirrors app/core/event_bus.py.
 *
 * Handlers are invoked synchronously and in registration order. A failing
 * handler must never break the publisher, so errors are isolated per handler.
 *
 * Supports a single trailing wildcard, e.g. "session.*" or "*".
 */
class EventBus {
  constructor() {
    this._handlers = new Map();
  }

  subscribe(topic, handler) {
    if (!this._handlers.has(topic)) {
      this._handlers.set(topic, new Set());
    }
    this._handlers.get(topic).add(handler);
    return () => this._handlers.get(topic).delete(handler);
  }

  publish(topic, payload = {}) {
    const event = Object.freeze({ topic, payload, occurredAt: Date.now() });
    for (const [pattern, handlers] of this._handlers) {
      if (!matches(pattern, topic)) continue;
      for (const handler of handlers) {
        try {
          handler(event);
        } catch (err) {
          // Intentionally swallowed, see class comment.
        }
      }
    }
    return event;
  }
}

function matches(pattern, topic) {
  if (pattern === '*' || pattern === topic) return true;
  if (pattern.endsWith('.*')) {
    return topic.startsWith(pattern.slice(0, -1));
  }
  return false;
}

module.exports = { EventBus };
