'use strict';

// KAN-80 regression test.
//
// Client report: "built a new login page".
// This file reproduces the client's original scenario end to end:
//
//   1. The new login page is reachable at its documented route without
//      authentication, and renders the email/username field, the password
//      field and a submit control that starts disabled until both fields
//      are non-empty.
//   2. Submitting valid credentials returns a success response and
//      redirects to the post-login landing page.
//   3. Submitting invalid credentials shows an inline, user-readable error
//      that does not disclose which field was wrong.
//
// Without the KAN-80 fix (no login page served) every assertion below
// fails: the documented route answers 404 and no form is rendered.

const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const {
  GENERIC_LOGIN_ERROR,
  LOGIN_PAGE_ROUTE,
  LANDING_PAGE_ROUTE,
  createServer,
} = require('./app');

const VALID_USERNAME = 'admin@example.com';
const VALID_PASSWORD = 'orbit-test-123';

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, () => {
      const { port } = server.address();
      const req = http.request(
        { host: '127.0.0.1', port, method, path },
        (res) => {
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => {
            server.close();
            resolve({ status: res.statusCode, headers: res.headers, body: data });
          });
        }
      );
      req.on('error', (err) => {
        server.close();
        reject(err);
      });
      if (body) req.write(body);
      req.end();
    });
  });
}

test('KAN-80 regression: new login page is served at the documented route without authentication', async () => {
  const res = await request('GET', LOGIN_PAGE_ROUTE);
  assert.strictEqual(res.status, 200, 'the new login page must answer 200 at /login');

  // Email/username field, password field and a submit control are present.
  assert.match(res.body, /<input[^>]+name="username"/);
  assert.match(res.body, /<input[^>]+name="password"[^>]+type="password"/);
  assert.match(res.body, /<button[^>]+type="submit"/);

  // Submit stays disabled until both fields are non-empty.
  assert.match(res.body, /<button[^>]+type="submit"[^>]*disabled/);
  assert.match(res.body, /updateSubmitState/);
});

test('KAN-80 regression: valid credentials return a success response and redirect to the landing page', async () => {
  const res = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    `username=${encodeURIComponent(VALID_USERNAME)}&password=${encodeURIComponent(VALID_PASSWORD)}`
  );
  assert.strictEqual(res.status, 302, 'valid login must return a success redirect');
  assert.strictEqual(res.headers.location, LANDING_PAGE_ROUTE);

  const landing = await request('GET', LANDING_PAGE_ROUTE);
  assert.strictEqual(landing.status, 200);
  assert.match(landing.body, /Dashboard/);
});

test('KAN-80 regression: invalid credentials show an inline generic error without disclosing the wrong field', async () => {
  const wrongPassword = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    `username=${encodeURIComponent(VALID_USERNAME)}&password=definitely-wrong`
  );
  const wrongUser = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=nobody@nowhere.test&password=orbit-test-123'
  );
  for (const res of [wrongPassword, wrongUser]) {
    assert.strictEqual(res.status, 401);
    assert.ok(res.body.includes(GENERIC_LOGIN_ERROR), 'expected the inline error message');
    assert.doesNotMatch(res.body, /password is incorrect|user not found|unknown user/i);
  }
});

test('KAN-80 regression: submit with an empty field never reaches the credential check', async () => {
  const missingPassword = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    `username=${encodeURIComponent(VALID_USERNAME)}&password=`
  );
  const missingUser = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    `username=&password=${encodeURIComponent(VALID_PASSWORD)}`
  );
  for (const res of [missingPassword, missingUser]) {
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.includes(GENERIC_LOGIN_ERROR));
  }
});
