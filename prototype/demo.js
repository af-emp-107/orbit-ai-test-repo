// KAN-81: simple prototype only — one end-to-end flow, stubbed connector,
// no production credentials. See PROTOTYPE_SCOPE.md.
'use strict';

// Stubbed/mocked connector: no network, no credentials.
function sendToBackend(request) {
  if (!request || typeof request.name !== 'string' || request.name.trim() === '') {
    throw new Error('Demo request must include a non-empty name');
  }
  return {
    status: 'confirmed',
    id: 'proto-' + request.name.trim().toLowerCase(),
    message: 'Prototype demo flow complete for ' + request.name.trim(),
  };
}

// The single agreed end-to-end flow.
function runDemoFlow(input) {
  const request = typeof input === 'string' ? { name: input } : input;
  const confirmation = sendToBackend(request);
  return {
    flow: 'demo-request',
    steps: ['request submitted', 'connector (stubbed) called', 'confirmation returned'],
    result: confirmation,
  };
}

module.exports = { runDemoFlow, sendToBackend };

// Run directly with: node prototype/demo.js
if (require.main === module) {
  const outcome = runDemoFlow({ name: 'Client' });
  console.log(JSON.stringify(outcome, null, 2));
}
