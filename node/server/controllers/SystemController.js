'use strict';

/**
 * Exposes the subset of configuration and copy the client needs.
 * Never return the raw config object from here.
 */
class SystemController {
  constructor({ config, messages, featureFlags }) {
    this.config = config;
    this.messages = messages;
    this.featureFlags = featureFlags;
  }

  clientConfig() {
    return {
      status: 200,
      data: {
        locale: this.config.get('locale', 'en'),
        windowTitle: this.config.get('ui.windowTitle', 'Untitled'),
        labels: {
          requestGuidance: this.messages.format('action.requestGuidance'),
          markDone: this.messages.format('action.markDone'),
          yes: this.messages.format('action.yes'),
          no: this.messages.format('action.no'),
          recreationTitle: this.messages.format('recreation.title'),
        },
        featureFlags: this.featureFlags.all(),
      },
    };
  }
}

module.exports = { SystemController };
