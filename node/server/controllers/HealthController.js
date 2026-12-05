'use strict';

const path = require('path');

/**
 * Liveness endpoint.
 */
class HealthController {
  constructor({ clock, rootDir, presenceMonitor }) {
    this.clock = clock;
    this.presenceMonitor = presenceMonitor;
    this.startedAt = clock.now();
    this.version = require(path.join(rootDir, 'package.json')).version;
  }

  show() {
    return {
      status: 200,
      data: {
        status: 'ok',
        runtime: 'node',
        version: this.version,
        uptimeMs: this.clock.now() - this.startedAt,
        openWindows: this.presenceMonitor.connections,
      },
    };
  }
}

module.exports = { HealthController };
