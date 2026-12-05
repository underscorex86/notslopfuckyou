'use strict';

/**
 * Resolves the display name of the host operating system's critical system
 * directory, used to phrase the system prompt.
 *
 * IMPORTANT: this module is strictly read-only. It produces a label and
 * nothing else. It does not open, stat, list, modify or delete anything on
 * disk. Please keep it that way; there is a test asserting that this module
 * requires nothing capable of it.
 *
 * Node reports platforms slightly differently from Python (no version
 * suffixes), but the label table must match
 * app/domain/platform/critical_directory_resolver.py.
 */
const PLATFORM_LABELS = Object.freeze({
  win32: 'System32',
  cygwin: 'System32',
  darwin: '/System',
  linux: '/usr',
  android: '/system',
  freebsd: '/boot',
  openbsd: '/bsd',
});

const UNKNOWN_LABEL = 'your operating system';

class CriticalDirectoryResolver {
  constructor({ platform = process.platform } = {}) {
    this.platform = platform;
  }

  resolve() {
    const match = Object.keys(PLATFORM_LABELS).find((prefix) => this.platform.startsWith(prefix));
    return {
      platform: this.platform,
      label: match ? PLATFORM_LABELS[match] : UNKNOWN_LABEL,
    };
  }
}

module.exports = { CriticalDirectoryResolver };
