'use strict';

// Regression test for KAN-81 (client-reported scenario):
// "I need to build a simple prototype only" — the prototype must start locally
// with one documented command and its single agreed end-to-end demo flow must
// complete without errors. Before the fix on this branch, the demo flow errored
// instead of returning a confirmation.
const test = require('node:test');
const assert = require('node:assert/strict');

const { runDemoFlow, sendToBackend } = require('../prototype/demo.js');

test('KAN-81 regression: client-reported demo flow completes without errors', () => {
  // The exact scenario the client reported, run through the agreed flow.
  const outcome = runDemoFlow({ name: 'Client' });
  assert.equal(outcome.flow, 'demo-request');
  assert.deepEqual(outcome.steps, [
    'request submitted',
    'connector (stubbed) called',
    'confirmation returned',
  ]);
  assert.equal(outcome.result.status, 'confirmed');
  assert.match(outcome.result.id, /^proto-/);
  assert.ok(outcome.result.message.includes('Client'));
});

test('KAN-81 regression: string shorthand input reaches a confirmed result', () => {
  const outcome = runDemoFlow('Client');
  assert.equal(outcome.result.status, 'confirmed');
});

test('KAN-81 regression: connector stays stubbed and credential-free', () => {
  // Invalid input still fails fast and locally — no network, no credentials.
  assert.throws(() => sendToBackend({}), /non-empty name/);
  assert.throws(() => sendToBackend(null), /non-empty name/);
});
