import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLogin, nextErrorState, submitLogin } from '../src/loginValidation.js';

test('both fields empty shows a generic error and no auth call', () => {
  const result = validateLogin({ email: '', password: '' });
  assert.equal(result.valid, false);
  assert.match(result.error, /email and password/i);
  assert.equal(result.field, 'both');
});

test('empty email shows an error identifying the missing email', () => {
  const result = validateLogin({ email: '', password: 'secret' });
  assert.equal(result.valid, false);
  assert.match(result.error, /email/i);
  assert.equal(result.field, 'email');
});

test('empty password shows an error identifying the missing password', () => {
  const result = validateLogin({ email: 'user@example.com', password: '' });
  assert.equal(result.valid, false);
  assert.match(result.error, /password/i);
  assert.equal(result.field, 'password');
});

test('filled fields validate cleanly', () => {
  const result = validateLogin({ email: 'user@example.com', password: 'secret' });
  assert.equal(result.valid, true);
  assert.equal(result.error, null);
});

test('nextErrorState clears the error once the empty field is filled', () => {
  const missingPassword = { error: 'Password is required.', field: 'password' };
  assert.deepEqual(
    nextErrorState(missingPassword, { email: 'user@example.com', password: 'secret' }),
    { error: null, field: null }
  );
  const missingEmail = { error: 'Email is required.', field: 'email' };
  assert.deepEqual(
    nextErrorState(missingEmail, { email: 'user@example.com', password: 'secret' }),
    { error: null, field: null }
  );
  const bothEmpty = { error: 'Email and password are required.', field: 'both' };
  assert.deepEqual(
    nextErrorState(bothEmpty, { email: 'user@example.com', password: 'secret' }),
    { error: null, field: null }
  );
});

test('nextErrorState keeps the error while the named field is still empty', () => {
  const missingPassword = { error: 'Password is required.', field: 'password' };
  assert.deepEqual(
    nextErrorState(missingPassword, { email: 'user@example.com', password: '' }),
    missingPassword
  );
});

test('regression (KAN-78 client report): submitting an empty form shows an error and never hits auth', () => {
  let authCalls = 0;
  const signIn = () => { authCalls += 1; };
  const result = submitLogin({ email: '', password: '' }, { signIn });
  assert.equal(result.valid, false);
  assert.match(result.error, /email and password/i);
  assert.equal(result.authCalled, false);
  assert.equal(authCalls, 0);
});

test('regression: partially filled forms do not call auth either', () => {
  let authCalls = 0;
  const signIn = () => { authCalls += 1; };
  assert.equal(submitLogin({ email: '', password: 'secret' }, { signIn }).authCalled, false);
  assert.equal(submitLogin({ email: 'user@example.com', password: '' }, { signIn }).authCalled, false);
  assert.equal(authCalls, 0);
});

test('valid credentials call the auth endpoint exactly once', () => {
  let authCalls = 0;
  const seen = [];
  const signIn = (v) => { authCalls += 1; seen.push(v); };
  const result = submitLogin({ email: 'user@example.com', password: 'secret' }, { signIn });
  assert.equal(result.valid, true);
  assert.equal(result.authCalled, true);
  assert.equal(authCalls, 1);
  assert.deepEqual(seen[0], { email: 'user@example.com', password: 'secret' });
});
