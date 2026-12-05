'use strict';

const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

const {
  GENERIC_LOGIN_ERROR,
  LOGIN_PAGE_ROUTE,
  LANDING_PAGE_ROUTE,
  createServer,
} = require('./app');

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

test('login page is reachable at /login without authentication', async () => {
  const res = await request('GET', LOGIN_PAGE_ROUTE);
  assert.strictEqual(res.status, 200);
  assert.match(res.body, /<input[^>]+name="username"/);
  assert.match(res.body, /<input[^>]+name="password"[^>]+type="password"/);
  assert.match(res.body, /<button[^>]+type="submit"/);
  // Submit starts disabled until both fields are filled.
  assert.match(res.body, /<button[^>]+type="submit"[^>]*disabled/);
});

test('successful login returns a success response and redirects to landing page', async () => {
  const res = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=admin@example.com&password=orbit-test-123'
  );
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.location, LANDING_PAGE_ROUTE);
});

test('failed login shows generic inline error without disclosing which field was wrong', async () => {
  const wrongPassword = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=admin@example.com&password=wrong-password'
  );
  const wrongUser = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=nobody@nowhere.test&password=orbit-test-123'
  );
  for (const res of [wrongPassword, wrongUser]) {
    assert.strictEqual(res.status, 401);
    assert.ok(res.body.includes(GENERIC_LOGIN_ERROR), 'expected the generic error message');
    assert.doesNotMatch(res.body, /password is incorrect|user not found|unknown user/i);
  }
});

test('submitting with an empty field is rejected', async () => {
  const missingPassword = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=admin@example.com&password='
  );
  const missingUser = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=&password=orbit-test-123'
  );
  for (const res of [missingPassword, missingUser]) {
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.includes(GENERIC_LOGIN_ERROR));
  }
});

// KAN-80 regression: the client reported logging in with a newly built page.
// Reproduce the end-to-end flow: valid credentials -> success + landing page.
test('regression: full login flow from the new login page lands on the dashboard', async () => {
  const page = await request('GET', LOGIN_PAGE_ROUTE);
  assert.strictEqual(page.status, 200);

  const login = await request(
    'POST',
    LOGIN_PAGE_ROUTE,
    'username=admin&password=orbit-test-123'
  );
  assert.strictEqual(login.status, 302);
  assert.strictEqual(login.headers.location, LANDING_PAGE_ROUTE);

  const landing = await request('GET', LANDING_PAGE_ROUTE);
  assert.strictEqual(landing.status, 200);
  assert.match(landing.body, /Dashboard/);
});

test('unknown routes return 404', async () => {
  const res = await request('GET', '/nope');
  assert.strictEqual(res.status, 404);
});
