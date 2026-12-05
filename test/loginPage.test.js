import test from 'node:test';
import assert from 'node:assert/strict';
import { submitLogin, nextErrorState } from '../src/loginValidation.js';

// The component itself (src/LoginPage.jsx) cannot be rendered without a React
// test renderer (no test dependencies are allowed). These tests exercise the
// exact logic the component wires to its inputs, submit handler and error
// rendering, covering the acceptance criteria for the page's behaviour.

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

test('both fields empty: error shown, auth endpoint not called', () => {
  const authCalls = { count: 0 };
  let state = { email: '', password: '', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /email and password/i);
  assert.equal(authCalls.count, 0);
});

test('email filled, password empty: error identifies the missing password', () => {
  const authCalls = { count: 0 };
  let state = { email: 'user@example.com', password: '', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /password/i);
  assert.equal(authCalls.count, 0);
});

test('password filled, email empty: error identifies the missing email', () => {
  const authCalls = { count: 0 };
  let state = { email: '', password: 'secret', error: { error: null, field: null } };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /email/i);
  assert.equal(authCalls.count, 0);
});

test('error clears once the previously empty field is filled', () => {
  let state = { email: 'user@example.com', password: '', error: { error: null, field: null } };
  state = simulateSubmit(state, { count: 0 });
  assert.match(state.error.error, /password/i);
  // user types into the password field
  state = simulateChange(state, { password: 'secret' });
  assert.deepEqual(state.error, { error: null, field: null });
});

test('regression: exact client scenario — email left empty, error shown, then cleared when filled', () => {
  let state = { email: '', password: '', error: { error: null, field: null } };
  const authCalls = { count: 0 };
  state = simulateSubmit(state, authCalls);
  assert.match(state.error.error, /email and password/i);
  assert.equal(authCalls.count, 0);
  state = simulateChange(state, { email: 'user@example.com', password: 'secret' });
  assert.deepEqual(state.error, { error: null, field: null });
});
