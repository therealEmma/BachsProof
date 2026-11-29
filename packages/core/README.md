# `@bachsproof/core`

The internal financial verification engine used by `@bachsproof/cli`. It
prepares application payment references, delivers scenario events, records
delivery health, polls committed financial state, and evaluates BachsProof's
financial invariants.

Application projects should use the CLI workflow:

1. Install `@bachsproof/cli` as a development dependency.
2. Run `bachsproof init` to create `bachsproof.config.mjs`.
3. Use `defineConfig()` to implement `createPayment()` and `verify()`.
4. Run `bachsproof test`, optionally selecting a scenario or JSON output.

Existing package exports remain unchanged for compatibility, but this package
is not a separately documented integration path.

Financial correctness determines the overall result. A completed and
meaningfully exercised verification is `PASS` only when every financial
invariant passes. Violations are `FAIL`; missing, timed-out, or insufficient
evidence is `UNVERIFIED`. Webhook delivery is assessed independently as
`PASS`, `WARN`, or `FAIL`.

Verification must read all committed financial records for the payment
reference, including duplicate, wrong-amount, and wrong-currency rows. The
engine does not derive top-level summary fields from ledger entries, so the
configuration's `verify()` callback must populate both views from the same
complete record set.
