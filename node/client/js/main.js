import { ApiClient } from './core/ApiClient.js';
import { Store } from './core/Store.js';
import { AppController } from './app/AppController.js';

/**
 * Client composition root. Mirrors the server's registerServices.js on a
 * much smaller scale; there are few enough objects here that a container
 * would be overkill.
 */
function bootstrap() {
  const app = new AppController({
    api: new ApiClient(),
    store: new Store({ view: null, busy: false, error: null }),
    desktopEl: document.getElementById('desktop'),
    taskbarEl: document.getElementById('taskbar'),
  });
  app.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
