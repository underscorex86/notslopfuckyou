'use strict';

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

/**
 * Opens the application in its own window.
 *
 * Chromium-based browsers can show a page in "app mode": a plain window with
 * no tabs, address bar or toolbar. One of them is present on practically
 * every desktop, so this looks for an installed one and uses it. If none is
 * found the page opens in the default browser instead, which works but is
 * not the intended experience.
 *
 * Nothing is installed or downloaded. The only filesystem access is checking
 * whether the well-known browser locations below exist.
 */

const WINDOWS_RELATIVE_PATHS = [
  'Microsoft\\Edge\\Application\\msedge.exe',
  'Google\\Chrome\\Application\\chrome.exe',
  'BraveSoftware\\Brave-Browser\\Application\\brave.exe',
  'Chromium\\Application\\chrome.exe',
];

const MACOS_PATHS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
];

const LINUX_COMMANDS = [
  'google-chrome',
  'google-chrome-stable',
  'chromium',
  'chromium-browser',
  'microsoft-edge',
  'brave-browser',
];

function findAppModeBrowser({ platform = process.platform, env = process.env } = {}) {
  if (platform === 'win32') {
    const roots = [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter(Boolean);
    for (const relative of WINDOWS_RELATIVE_PATHS) {
      for (const root of roots) {
        const candidate = path.join(root, relative);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
    return null;
  }

  if (platform === 'darwin') {
    return MACOS_PATHS.find((candidate) => fs.existsSync(candidate)) || null;
  }

  const directories = (env.PATH || '').split(path.delimiter).filter(Boolean);
  for (const command of LINUX_COMMANDS) {
    for (const directory of directories) {
      const candidate = path.join(directory, command);
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function openAppWindow(url, { width, height, logger }) {
  const browser = findAppModeBrowser();
  if (browser) {
    logger.info(`Opening application window with ${path.basename(browser)}`);
    launch(browser, [`--app=${url}`, `--window-size=${width},${height}`], url, logger);
    return;
  }

  logger.warn('No app-mode capable browser found, opening the default browser instead');
  switch (process.platform) {
    case 'win32':
      // The empty string is the window title argument required by `start`.
      launch('cmd', ['/c', 'start', '', url], url, logger);
      break;
    case 'darwin':
      launch('open', [url], url, logger);
      break;
    default:
      launch('xdg-open', [url], url, logger);
      break;
  }
}

function launch(command, args, url, logger) {
  try {
    const child = spawn(command, args, { stdio: 'ignore', detached: true, windowsHide: false });
    child.on('error', () => logger.warn(`Could not open a window. Please open ${url} manually.`));
    child.unref();
  } catch (err) {
    logger.warn(`Could not open a window. Please open ${url} manually.`);
  }
}

module.exports = { openAppWindow, findAppModeBrowser };
