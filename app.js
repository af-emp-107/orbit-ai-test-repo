'use strict';

// KAN-80: new login page.
// Route documentation lives in Readme.md. No external dependencies.

const http = require('http');

const GENERIC_LOGIN_ERROR = 'Invalid credentials. Please try again.';

// Demo credential store. Replace with a real backend integration later.
const USERS = new Map([
  ['admin@example.com', 'orbit-test-123'],
  ['admin', 'orbit-test-123'],
]);

const LOGIN_PAGE_ROUTE = '/login';
const LANDING_PAGE_ROUTE = '/dashboard';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function renderLoginPage(error) {
  const errorBlock = error
    ? `      <p class="error" role="alert">${escapeHtml(error)}</p>\n`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Log in</title>
</head>
<body>
  <main>
    <h1>Log in</h1>
${errorBlock}    <form id="login-form" method="post" action="${LOGIN_PAGE_ROUTE}">
      <label for="username">Email or username</label>
      <input id="username" name="username" type="text" autocomplete="username">

      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="current-password">

      <button id="login-submit" type="submit" disabled>Log in</button>
    </form>
    <script>
      (function () {
        var form = document.getElementById('login-form');
        var username = document.getElementById('username');
        var password = document.getElementById('password');
        var submit = document.getElementById('login-submit');
        function updateSubmitState() {
          submit.disabled = !(username.value.trim() !== '' && password.value !== '');
        }
        username.addEventListener('input', updateSubmitState);
        password.addEventListener('input', updateSubmitState);
        updateSubmitState();
      })();
    </script>
  </main>
</body>
</html>
`;
}

function renderLandingPage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Dashboard</title>
</head>
<body>
  <main>
    <h1>Dashboard</h1>
    <p>You are logged in.</p>
  </main>
</body>
</html>
`;
}

function parseLoginForm(body) {
  const params = new URLSearchParams(body);
  const username = (params.get('username') || params.get('email') || '').trim();
  const password = params.get('password') || '';
  return { username, password };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 10 * 1024) reject(new Error('Body too large'));
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function handleLoginPost(req, res) {
  const { username, password } = parseLoginForm(await readBody(req));

  // Validation state: both fields must be non-empty before submission counts.
  if (username === '' || password === '') {
    res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderLoginPage(GENERIC_LOGIN_ERROR));
    return;
  }

  const expected = USERS.get(username.toLowerCase());
  if (!expected || expected !== password) {
    // Same generic message regardless of which field is wrong.
    res.writeHead(401, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderLoginPage(GENERIC_LOGIN_ERROR));
    return;
  }

  // Success response + redirect to the post-login landing page.
  res.writeHead(302, { Location: LANDING_PAGE_ROUTE });
  res.end('Login successful. Redirecting…\n');
}

async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;

  try {
    if (req.method === 'GET' && (pathname === '/' || pathname === LOGIN_PAGE_ROUTE)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderLoginPage());
      return;
    }
    if (req.method === 'POST' && pathname === LOGIN_PAGE_ROUTE) {
      await handleLoginPost(req, res);
      return;
    }
    if (req.method === 'GET' && pathname === LANDING_PAGE_ROUTE) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(renderLandingPage());
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found\n');
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Internal server error\n');
  }
}

function createServer() {
  return http.createServer(handler);
}

module.exports = {
  GENERIC_LOGIN_ERROR,
  LOGIN_PAGE_ROUTE,
  LANDING_PAGE_ROUTE,
  USERS,
  handler,
  createServer,
};

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    process.stdout.write(`Login page running at http://localhost:${port}${LOGIN_PAGE_ROUTE}\n`);
  });
}
