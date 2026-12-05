'use strict';

/**
 * Writes every domain event to the log at debug level.
 * Mirrors app/subscribers/audit_subscriber.py.
 */
class AuditSubscriber {
  constructor({ eventBus, logger, featureFlags }) {
    this.eventBus = eventBus;
    this.logger = logger.child('audit');
    this.featureFlags = featureFlags;
    this._unsubscribe = null;
  }

  attach() {
    if (this._unsubscribe || !this.featureFlags.isEnabled('auditTrail')) {
      return;
    }
    this._unsubscribe = this.eventBus.subscribe('*', (event) => {
      this.logger.debug(event.topic, event.payload);
    });
  }

  detach() {
    if (this._unsubscribe) {
      this._unsubscribe();
      this._unsubscribe = null;
    }
  }
}

module.exports = { AuditSubscriber };
