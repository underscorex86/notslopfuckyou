'use strict';

/**
 * Process entry point for the Node runtime.
 *
 * Keep this file thin. All wiring lives in bootstrap/registerServices.js so
 * that the composition root can be exercised from tests without binding a
 * socket. (We learned this the hard way in 0.4.x, see ADR-0001.)
 */

const { createContainer } = require('./bootstrap/registerServices');
const { openAppWindow } = require('./utils/openAppWindow');

async function main() {
  const container = createContainer({
    argv: process.argv.slice(2),
    env: process.env,
  });

  const config = container.resolve('config');
  const logger = container.resolve('logger').child('bootstrap');
  const httpServer = container.resolve('httpServer');
  const presenceMonitor = container.resolve('clientPresenceMonitor');

  // Subscribers must be attached before the first request is accepted,
  // otherwise early domain events are dropped silently.
  container.resolve('auditSubscriber').attach();

  const { port } = await httpServer.listen();
  const url = `http://${config.get('nodeRuntime.host')}:${port}/`;
  logger.info(`Application is running at ${url}`);

  const shutdown = async (reason) => {
    logger.info(`Shutting down (${reason})`);
    await httpServer.close();
    process.exit(0);
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // The launcher starts this process without a console, so there is nobody
  // to press Ctrl+C. The process ends itself once its window is gone.
  if (config.get('nodeRuntime.exitWhenWindowCloses', true)) {
    presenceMonitor.start(() => shutdown('window closed'));
  }

  if (config.get('nodeRuntime.openWindowOnStart', true)) {
    openAppWindow(url, {
      width: config.get('nodeRuntime.windowWidth', 660),
      height: config.get('nodeRuntime.windowHeight', 560),
      logger,
    });
  }
}

main().catch((err) => {
  // Logger may not exist yet if the container itself failed to build.
  console.error('[fatal] Application failed to start:', err);
  process.exit(1);
});
