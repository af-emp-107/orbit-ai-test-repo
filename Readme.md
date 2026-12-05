This is the Readme.md file of orbit-ai-test-repo

## Login page (KAN-80)

- Route: `GET /login` (also served at `/`) — reachable without authentication.
- Fields: email/username and password, plus a submit button that stays disabled
  until both fields are non-empty.
- `POST /login` with valid credentials returns a success response (302) and
  redirects to the post-login landing page at `GET /dashboard`.
- Invalid credentials return a 401 with a generic inline error message that
  does not reveal which field was wrong.
- Demo credentials: `admin@example.com` / `orbit-test-123` (username `admin` also works).

Run the server: `node app.js` (defaults to port 3000, override with `PORT`).
Run the tests: `node --test`.
