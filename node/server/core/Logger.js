'use strict';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

/**
 * Console logger with scoped children.
 */
class Logger {
  constructor({ level = 'info', scope = 'app', sink = console } = {}) {
    this.level = level in LEVELS ? level : 'info';
    this.scope = scope;
    this.sink = sink;
  }

  child(scope) {
    return new Logger({ level: this.level, scope: `${this.scope}.${scope}`, sink: this.sink });
  }

  debug(message, meta) { this._write('debug', message, meta); }
  info(message, meta) { this._write('info', message, meta); }
  warn(message, meta) { this._write('warn', message, meta); }
  error(message, meta) { this._write('error', message, meta); }

  _write(level, message, meta) {
    if (LEVELS[level] < LEVELS[this.level]) return;
    const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} [${this.scope}] ${message}`;
    const method = level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log';
    if (meta !== undefined) {
      this.sink[method](line, meta);
    } else {
      this.sink[method](line);
    }
  }
}

module.exports = { Logger, LEVELS };
