import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { submitLogin, nextErrorState } from '../src/loginValidation.js';

// KAN-78 regression tests.
//
// Client report: "Please add a simple login page in React for our dashboard:
// email and password fields, a Sign in button, and an error message when the
// email or password is empty."
//
// The component (src/LoginPage.jsx) cannot be rendered without a React test
// renderer (no test dependencies are allowed), so these tests verify the two
// halves of the fix the same way the existing suite does:
//   1. The component markup statically (labels, inputs, Sign in button,
//      masking, a11y announcements, form submitted via Enter).
//   2. The exact pure logic the component wires to its handlers
//      (src/loginValidation.js), simulating submit/change state transitions.

const componentSource = readFileSync(
  new URL('../src/LoginPage.jsx', import.meta.url),
  'utf8'
);

// --- Static markup of the rendered login page -------------------------------

test('regression: login page renders an email input, a password input and a Sign in button', () => {
  assert.match(componentSource, /<input[\s\S]*?id="login-email"[\s\S]*?type="email"/);
  assert.match(componentSource, /<input[\s\S]*?id="login-password"/);
  assert.match(componentSource, /<button type="submit">\s*Sign in\s*<\/button>/);
});

test('regression: password field masks characters (type="password")', () => {
  assert.match(componentSource, /id="login-password"[\s\S]{0,200}?type="password"/);
});

test('regression: form is keyboard-operable and submittable via Enter', () => {
  // A <form> with onSubmit plus a type="submit" button submits on Enter.
  assert.match(componentSource, /<form[^>]*onSubmit=\{handleSubmit\}/);
  assert.match(componentSource, /<button type="submit">/);
});

test('regression: error message is announced to assistive tech (role=alert / aria-live) and described on the fields', () => {
  assert.match(componentSource, /role="alert"/);
  assert.match(componentSource, /aria-live="assertive"/);
  assert.match(componentSource, /aria-describedby=\{error\.error \? 'login-error' : undefined\}/);
});

// --- Behaviour: the client's reported empty-field scenario -------------------

function simulateChange(state, { email, password }) {
  const next = {
    email: email !== undefined ? email : state.email,
    password: password !== undefined ? password : state.password,
  };
  const error = nextErrorState(state.error, next);
  return { ...next, error };
}

function simulateSubmit(state, authCalls) {
  const result = submitLogin(
    { email: state.email, password: state.password },
    { signIn: () => authCalls.count++ }
  );
  const error = result.valid ? { error: null, field: null } : result;
  return { ...state, error, authCalled: result.authCalled };
}

test('regression (client report): submitting the empty login form shows an error and never calls auth', () => {
  const authCalls = { count: 0 };
  let state = { email: '', password: '', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /email and password/i);
  assert.equal(state.authCalled, false);
  assert.equal(authCalls.count, 0);
});

test('regression: both fields empty error is cleared once both are filled and auth is then called', () => {
  const authCalls = { count: 0 };
  let state = { email: '', password: '', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /email and password/i);
  assert.equal(authCalls.count, 0);

  // The user fills both fields; the error is cleared and submission succeeds.
  state = simulateChange(state, { email: 'user@example.com', password: 'secret' });
  assert.deepEqual(state.error, { error: null, field: null });
  state = simulateSubmit(state, authCalls);
  assert.equal(state.error.error, null);
  assert.equal(state.authCalled, true);
  assert.equal(authCalls.count, 1);
});

test('regression: only email filled — error identifies the missing password, no auth call', () => {
  const authCalls = { count: 0 };
  let state = { email: 'user@example.com', password: '', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /password/i);
  assert.equal(state.authCalled, false);
  assert.equal(authCalls.count, 0);

  // Filling the password clears the error.
  state = simulateChange(state, { password: 'secret' });
  assert.deepEqual(state.error, { error: null, field: null });
});

test('regression: only password filled — error identifies the missing email, no auth call', () => {
  const authCalls = { count: 0 };
  let state = { email: '', password: 'secret', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /email/i);
  assert.equal(state.authCalled, false);
  assert.equal(authCalls.count, 0);

  // Filling the email clears the error.
  state = simulateChange(state, { email: 'user@example.com' });
  assert.deepEqual(state.error, { error: null, field: null });
});
