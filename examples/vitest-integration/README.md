# Vitest integration example

This package is part of the repository's pnpm workspace and uses `workspace:*`
dependencies. Install it from the repository root with pnpm:

```bash
pnpm install
pnpm --filter @bachsproof/example-vitest-integration test
```

Do not run `npm install` inside this directory; it will not resolve the local
workspace dependencies in the same way.

The test starts an isolated in-memory reference wallet and HTTP server, builds a
normal `BachsProofConfig`, and calls `runConfig()` from Vitest. Its 20-second
test timeout is intentionally longer than BachsProof's default 10-second
financial verification deadline, so a verification timeout can be reported as
`UNVERIFIED` before Vitest aborts the test.

In an application integration, replace the in-memory callbacks with helpers
that create a fresh test payment and query all committed payment and ledger
records for its reference. Include duplicate, incorrect-amount, and
unexpected-currency rows instead of filtering them out.
