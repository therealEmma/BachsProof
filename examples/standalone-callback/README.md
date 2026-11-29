# Standalone callback example

This directory is intentionally outside the pnpm workspace. It verifies that a
consumer can use the packed `@bachsproof/cli` exports instead of importing
monorepo source files.

From the repository root, build the current 2.1.0 archives first:

```bash
pnpm pack:check
```

Then install and run the standalone example with pnpm:

```bash
cd examples/standalone-callback
pnpm install
pnpm test
```

The local archive paths and overrides in `package.json` all use the same 2.1.0
release. Update them together when the package version changes, then regenerate
this directory's lockfile.

The test demonstrates the two-callback configuration. It creates a payment
reference, sends signed local events to an isolated HTTP server, and verifies
financial state through `verify()`. An application integration should query all
real payment and ledger records for the reference rather than keeping the
in-memory set used by this small packaging example.
