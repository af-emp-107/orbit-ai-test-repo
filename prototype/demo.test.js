'use strict';

// Regression test for the client-reported scenario (KAN-81):
// "I need to build a simple prototype only" — a minimal prototype whose
// single end-to-end demo flow completes without errors.
const test = require('node:test');
const assert = require('node:assert/strict');

const { runDemoFlow, sendToBackend } = require('./demo.js');

test('agreed end-to-end demo flow completes without errors', () => {
  const outcome = runDemoFlow({ name: 'Client' });
  assert.equal(outcome.flow, 'demo-request');
  assert.deepEqual(outcome.steps, [
    'request submitted',
    'connector (stubbed) called',
    'confirmation returned',
  ]);
  assert.equal(outcome.result.status, 'confirmed');
});

test('client-reported scenario: prototype accepts simple request', () => {
  const outcome = runDemoFlow('Client');
  assert.equal(outcome.result.status, 'confirmed');
  assert.ok(outcome.result.message.includes('Client'));
});

test('stubbed connector requires a name (no production credentials used)', () => {
  assert.throws(() => sendToBackend({}), /non-empty name/);
  assert.throws(() => sendToBackend(null), /non-empty name/);
});
