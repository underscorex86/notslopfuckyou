'use strict';

const crypto = require('crypto');

/**
 * In-memory session store. Mirrors app/domain/session/repository.py.
 * Sessions are deliberately not persisted.
 */
class SessionRepository {
  constructor({ clock }) {
    this.clock = clock;
    this._sessions = new Map();
  }

  create(initialState) {
    const now = this.clock.now();
    const session = {
      id: crypto.randomUUID(),
      state: initialState,
      createdAt: now,
      updatedAt: now,
      lastRecommendation: null,
      history: [],
    };
    this._sessions.set(session.id, session);
    return session;
  }

  findById(id) {
    return this._sessions.get(id) || null;
  }

  save(session) {
    session.updatedAt = this.clock.now();
    this._sessions.set(session.id, session);
    return session;
  }

  count() {
    return this._sessions.size;
  }
}

module.exports = { SessionRepository };
