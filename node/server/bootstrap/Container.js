'use strict';

/**
 * Minimal dependency injection container.
 *
 * Mirrors app/bootstrap/container.py. We evaluated several off-the-shelf DI
 * libraries but all of them would have broken the zero-dependency guarantee,
 * so this is hand-rolled. It supports exactly what the application needs:
 * lazy singleton factories and cycle detection.
 */
class Container {
  constructor() {
    this._factories = new Map();
    this._instances = new Map();
    this._resolving = [];
  }

  /**
   * @param {string} name
   * @param {(c: Container) => any} factory
   * @param {{ singleton?: boolean }} [options]
   */
  register(name, factory, options = {}) {
    if (this._factories.has(name)) {
      throw new Error(`Service "${name}" is already registered`);
    }
    this._factories.set(name, { factory, singleton: options.singleton !== false });
    return this;
  }

  has(name) {
    return this._factories.has(name);
  }

  resolve(name) {
    if (this._instances.has(name)) {
      return this._instances.get(name);
    }

    const entry = this._factories.get(name);
    if (!entry) {
      throw new Error(`Service "${name}" is not registered`);
    }
    if (this._resolving.includes(name)) {
      throw new Error(`Circular dependency detected: ${[...this._resolving, name].join(' -> ')}`);
    }

    this._resolving.push(name);
    try {
      const instance = entry.factory(this);
      if (entry.singleton) {
        this._instances.set(name, instance);
      }
      return instance;
    } finally {
      this._resolving.pop();
    }
  }
}

module.exports = { Container };
