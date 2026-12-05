'use strict';

const fs = require('fs');
const path = require('path');

/**
 * User-facing copy lives in the shared locale files, never in code.
 * Mirrors app/i18n/message_catalog.py and reads the same files.
 */
class MessageCatalog {
  constructor({ locale, messages, fallback = {} }) {
    this.locale = locale;
    this._messages = messages;
    this._fallback = fallback;
  }

  static load({ dir, locale = 'en' }) {
    const read = (name) => {
      const filePath = path.join(dir, `${name}.json`);
      return fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, 'utf8')) : null;
    };
    const fallback = read('en') || {};
    return new MessageCatalog({ locale, messages: read(locale) || fallback, fallback });
  }

  /**
   * @param {string} key
   * @param {Record<string, string>} [params] replaces {name} placeholders
   */
  format(key, params = {}) {
    const template = this._messages[key] ?? this._fallback[key];
    if (template === undefined) {
      return key;
    }
    return template.replace(/\{(\w+)\}/g, (match, name) =>
      name in params ? String(params[name]) : match
    );
  }
}

module.exports = { MessageCatalog };
