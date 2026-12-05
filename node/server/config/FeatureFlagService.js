'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Static feature flags, read once at startup.
 * Mirrors app/config/feature_flags.py.
 */
class FeatureFlagService {
  constructor(flags) {
    this._flags = Object.freeze({ ...flags });
  }

  static load({ configDir }) {
    const filePath = path.join(configDir, 'feature-flags.json');
    const flags = fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : {};
    return new FeatureFlagService(flags);
  }

  isEnabled(name) {
    return this._flags[name] === true;
  }

  all() {
    return { ...this._flags };
  }
}

module.exports = { FeatureFlagService };
