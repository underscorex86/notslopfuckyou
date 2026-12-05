'use strict';

const KEEPALIVE_INTERVAL_MS = 20000;

/**
 * Holds a server-sent event stream open for each application window so the
 * presence monitor can tell when the window goes away. No application events
 * are sent over it; only periodic comments to keep intermediaries from
 * timing the connection out.
 */
class LifecycleController {
  constructor({ presenceMonitor }) {
    this.presenceMonitor = presenceMonitor;
  }

  attach(ctx) {
    ctx.res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store',
      Connection: 'keep-alive',
    });
    ctx.res.write(': connected\n\n');

    const keepalive = setInterval(() => ctx.res.write(': keepalive\n\n'), KEEPALIVE_INTERVAL_MS);
    ctx.res.on('close', () => clearInterval(keepalive));

    this.presenceMonitor.attach(ctx.res);
    return { streaming: true };
  }
}

module.exports = { LifecycleController };
