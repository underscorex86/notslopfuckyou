'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Layered configuration. Reads the same files as app/config/config_loader.py.
 *
 * Precedence (lowest to highest):
 *   1. config/default.json
 *   2. config/local.json        (optional, git-ignored)
 *   3. environment variables    (APP_PORT, APP_LOG_LEVEL)
 *   4. command line arguments   (--port=NNNN, --no-open, --log-level=LEVEL)
 */
class Config {
  constructor(values) {
    this._values = values;
  }

  /**
   * @param {string} keyPath dot separated, e.g. "nodeRuntime.port"
   * @param {*} [fallback]
   */
  get(keyPath, fallback) {
    let node = this._values;
    for (const segment of keyPath.split('.')) {
      if (node === null || typeof node !== 'object' || !(segment in node)) {
        return fallback;
      }
      node = node[segment];
    }
    return node === undefined ? fallback : node;
  }
}

class ConfigLoader {
  static load({ configDir, argv = [], env = {} }) {
    const defaults = readJson(path.join(configDir, 'default.json'), true);
    const local = readJson(path.join(configDir, 'local.json'), false) || {};

    let merged = deepMerge(defaults, local);
    merged = deepMerge(merged, fromEnvironment(env));
    merged = deepMerge(merged, fromArguments(argv));
    return new Config(merged);
  }
}

function readJson(filePath, required) {
  if (!fs.existsSync(filePath)) {
    if (required) {
      throw new Error(`Required configuration file is missing: ${filePath}`);
    }
    return null;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function fromEnvironment(env) {
  const out = {};
  if (env.APP_PORT) out.nodeRuntime = { port: Number(env.APP_PORT) };
  if (env.APP_LOG_LEVEL) out.logging = { level: String(env.APP_LOG_LEVEL) };
  return out;
}

function fromArguments(argv) {
  const out = {};
  for (const arg of argv) {
    if (arg === '--no-open') {
      out.nodeRuntime = { ...out.nodeRuntime, openWindowOnStart: false };
    } else if (arg.startsWith('--port=')) {
      out.nodeRuntime = { ...out.nodeRuntime, port: Number(arg.slice('--port='.length)) };
    } else if (arg.startsWith('--log-level=')) {
      out.logging = { level: arg.slice('--log-level='.length) };
    }
  }
  return out;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function deepMerge(base, override) {
  const result = { ...base };
  for (const [key, value] of Object.entries(override || {})) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = deepMerge(result[key], value);
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

module.exports = { Config, ConfigLoader, deepMerge };
