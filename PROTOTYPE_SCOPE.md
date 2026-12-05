# Prototype Scope (KAN-81)

Agreed with the requester: build a **simple prototype only**.

## Agreed single end-to-end flow to demo

1. User submits a demo request (`POST`-style input to the prototype).
2. The prototype calls the (stubbed) backend connector.
3. The prototype returns a confirmation containing the processed result.

The prototype completes this one flow locally in well under 5 minutes.

## Explicit out-of-scope items

- No real/persistent database (in-memory data only).
- No real external connectors — the connector is stubbed/mocked.
- No production credentials of any kind.
- No authentication, authorisation or user management.
- No UI polish, styling or theming.
- No deployment, CI/CD setup or production configuration.
- No additional flows, error-retry logic or monitoring.

## Start command

```
node prototype/demo.js
```

## Follow-up tickets (gaps intentionally deferred)

- KAN-82: Replace stubbed connector with the real integration (out of scope here).
- KAN-83: Add persistence layer for the demo flow (out of scope here).
- KAN-84: Add authentication for the demo flow (out of scope here).

## Sign-off

Requester confirms the prototype meets the agreed simple scope above; any
further gaps are logged as the follow-up tickets listed above.
