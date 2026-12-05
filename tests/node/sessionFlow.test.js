'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { createContainer } = require('../../node/server/bootstrap/registerServices');
const { ClientPresenceMonitor } = require('../../node/server/lifecycle/ClientPresenceMonitor');
const { Logger } = require('../../node/server/core/Logger');
const { EventEmitter } = require('node:events');

function buildService() {
  return createContainer({ argv: ['--log-level=silent'], env: {} }).resolve('sessionService');
}

function reachRecreation(service) {
  const { sessionId } = service.createSession();
  service.dispatch(sessionId, 'REQUEST_GUIDANCE');
  service.dispatch(sessionId, 'MARK_DONE');
  service.dispatch(sessionId, 'ACCEPT_SYSTEM_ACTION');
  return sessionId;
}

test('declining the system prompt returns to idle', () => {
  const service = buildService();
  const created = service.createSession();
  assert.equal(created.status, 'Ready');

  const issued = service.dispatch(created.sessionId, 'REQUEST_GUIDANCE');
  assert.equal(issued.state, 'GUIDANCE_ISSUED');
  assert.equal(issued.status, 'Enjoy');
  assert.ok(['Drink water.', 'Go fuck yourself.'].includes(issued.message));

  // Completion can be reported immediately (ADR-0005).
  const done = service.dispatch(created.sessionId, 'MARK_DONE');
  assert.equal(done.message, 'Nice.');
  assert.equal(done.status, 'No pressure');
  assert.match(done.data.prompt.question, /^Do you want to delete .+\?$/);

  const declined = service.dispatch(created.sessionId, 'DECLINE_SYSTEM_ACTION');
  assert.equal(declined.state, 'IDLE');
  assert.equal(declined.message, 'Okay.');
});

test('accepting the system prompt starts recreation', () => {
  const service = buildService();
  const { sessionId } = service.createSession();
  service.dispatch(sessionId, 'REQUEST_GUIDANCE');
  service.dispatch(sessionId, 'MARK_DONE');

  const accepted = service.dispatch(sessionId, 'ACCEPT_SYSTEM_ACTION');
  assert.equal(accepted.state, 'RECREATION');
  assert.equal(accepted.message, "That's cool m8.");
  assert.equal(accepted.status, 'Have fun');
});

test('winning returns to idle with the link', () => {
  const service = buildService();
  const won = service.dispatch(reachRecreation(service), 'RECREATION_WON');
  assert.equal(won.state, 'IDLE');
  assert.equal(won.message, 'You win.');
  assert.equal(won.data.link, 'https://www.youtube.com/watch?v=O7FIiYsVy3U');
  assert.deepEqual(won.allowedEvents, ['REQUEST_GUIDANCE']);
});

test('losing or closing returns to idle without a link', () => {
  for (const eventType of ['RECREATION_LOST', 'END_RECREATION']) {
    const service = buildService();
    const view = service.dispatch(reachRecreation(service), eventType);
    assert.equal(view.state, 'IDLE');
    assert.equal(view.message, 'Ready.');
    assert.equal(view.data.link, undefined);
  }
});

test('out-of-order events are rejected', () => {
  const service = buildService();
  const { sessionId } = service.createSession();
  assert.throws(() => service.dispatch(sessionId, 'MARK_DONE'), { code: 'INVALID_TRANSITION' });
  assert.throws(() => service.dispatch(sessionId, 'NOT_AN_EVENT'), { code: 'VALIDATION_ERROR' });
});

test('critical directory resolver cannot touch the filesystem', () => {
  const source = fs.readFileSync(
    path.join(__dirname, '..', '..', 'node', 'server', 'domain', 'platform', 'CriticalDirectoryResolver.js'),
    'utf8'
  );
  assert.doesNotMatch(source, /require\(/);
});

test('presence monitor reports idle after the last window disconnects', async () => {
  const monitor = new ClientPresenceMonitor({
    logger: new Logger({ level: 'silent' }),
    graceMs: 20,
    startupTimeoutMs: 10000,
  });
  const idle = new Promise((resolve) => monitor.start(resolve));

  const first = new EventEmitter();
  const second = new EventEmitter();
  monitor.attach(first);
  monitor.attach(second);
  first.emit('close');
  assert.equal(monitor.connections, 1);
  second.emit('close');

  await idle;
  assert.equal(monitor.connections, 0);
});
