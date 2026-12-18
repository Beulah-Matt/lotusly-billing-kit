# Review rules

Report correctness problems first. Skip anything ESLint, Prettier, TypeScript or dependency-cruiser already checks.

## Always report

- Floating-point arithmetic on money, or amounts combined across currencies.
- Ledger entries that may not sum to zero per currency.
- Writes that bypass `store.commit()`, or one use case split across several commits ([ADR 0003](docs/adr/0003-atomic-commit-store-port.md)).
- Changes to an issued invoice's lines or to existing ledger entries.
- Subscription status stored as the source of truth instead of derived ([ADR 0002](docs/adr/0002-derived-subscription-status.md)).
- `Date.now()`, `new Date()` without an argument, or `Math.random()` in `packages/core/src`.
- Paid access granted from unverified input ([security model](docs/security.md)).
- Secrets, tokens, webhook bodies or personal data in logs or errors.
- A breaking change to a port interface without a changeset that says so.

## Tests

Report missing tests required by [Testing expectations](CONTRIBUTING.md#testing-expectations), especially property tests for money code.

## Do not report

- Packages or features the docs describe as planned but that do not exist yet.
- Style preferences, or problems that predate the change, unless the change re-exposes them.
- Nitpicks: anything that does not affect correctness, security, money, data or behaviour users rely on. Report only findings with real impact.
