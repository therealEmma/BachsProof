# `@bachsproof/cli`

The supported BachsProof entry point for testing financial correctness in an
application that integrates Bachs. It sends signed local fixtures to an
isolated webhook route, then verifies the application's committed payment and
ledger records.

Requires Node.js 22 or later.

| Package manager | Install | Initialize |
| --- | --- | --- |
| npm | `npm install --save-dev @bachsproof/cli` | `npx bachsproof init` |
| pnpm | `pnpm add --save-dev @bachsproof/cli` | `pnpm exec bachsproof init` |
| Yarn | `yarn add --dev @bachsproof/cli` | `yarn bachsproof init` |
| Bun | `bun add --dev @bachsproof/cli` | `bunx bachsproof init` |

| Package manager | One scenario | Default suite |
| --- | --- | --- |
| npm | `npx bachsproof test --name sequential-duplicate-webhook` | `npx bachsproof test` |
| pnpm | `pnpm exec bachsproof test --name sequential-duplicate-webhook` | `pnpm exec bachsproof test` |
| Yarn | `yarn bachsproof test --name sequential-duplicate-webhook` | `yarn bachsproof test` |
| Bun | `bunx bachsproof test --name sequential-duplicate-webhook` | `bunx bachsproof test` |

`init` creates `bachsproof.config.mjs`. Set its URL, secret, `amountMinor`, and
currency, then adapt these illustrative pseudocode callbacks to your existing
database schema, ORM, and payment architecture. They are not executable code;
BachsProof does not require scenario/test-sequence columns or a formal ledger.

```text
FUNCTION createPayment({ amountMinor, currency }):

    reference = GENERATE_UNIQUE_REFERENCE()

    CREATE payment in test database:
        reference: reference
        amountMinor: amountMinor
        currency: currency
        status: PENDING

    RETURN reference
```

```text
FUNCTION verify(reference):

    payment = FIND payment by reference

    IF payment does not exist:
        THROW "Payment not found"

    credits = FIND ALL committed credits associated with reference

    RETURN {
        reference: reference,
        creditCount: COUNT(credits),
        creditedAmountMinor: SUM(credits.amountMinor),
        currency: observed credit currency or payment currency,
        status: payment.status,
        pending: IS_PROCESSING_INCOMPLETE(payment),
        ledgerEntries: credits mapped to financial evidence
    }
```

`createPayment()` must create a fresh isolated application record and return a
unique non-empty reference. Its required callback inputs are only
`amountMinor` and `currency`; BachsProof also supplies `scenario`,
`paymentIndex`, and `paymentCount` as optional context for applications that
need them. `verify()` may be synchronous or asynchronous and is polled until
processing finishes. It must read every relevant financial row, including
duplicate credits, incorrect amounts, and unexpected currencies. Returning
only the expected row can hide a real failure.

BachsProof does not calculate the top-level `creditCount`,
`creditedAmountMinor`, or `currency` from `ledgerEntries`. Populate those
summary fields from the complete observed record set, preserve individual
credit amounts and currencies in financial evidence when available, and use
the currency actually credited when a credit exists.

## Results and exit codes

Financial outcome drives the overall result:

- `PASS`: meaningful financial evidence satisfies all invariants.
- `FAIL`: completed evidence violates an invariant.
- `UNVERIFIED`: financial evidence is missing, timed out, or insufficient.

Webhook delivery is assessed independently as `PASS`, `WARN`, or `FAIL`. A
financial `PASS` remains overall `PASS` when delivery warnings exist. The CLI
exits `0` only when every selected scenario is overall `PASS`; both `FAIL` and
`UNVERIFIED` exit `1`.

`Scenarios with delivery issues` counts affected scenarios once, not individual
deliveries or messages.

`--json` prints an array of scenario results with the complete financial and
delivery reports:

| Package manager | Save JSON output |
| --- | --- |
| npm | `npx bachsproof test --json > bachsproof-results.json` |
| pnpm | `pnpm exec bachsproof test --json > bachsproof-results.json` |
| Yarn | `yarn bachsproof test --json > bachsproof-results.json` |
| Bun | `bunx bachsproof test --json > bachsproof-results.json` |

## Supported scenario identifiers

The five defaults are marked with `*`:

```text
sequential-duplicate-webhook *
concurrent-duplicate-credit *
concurrent-unique-payments *
cross-event-duplicate-payment
out-of-order-events
incomplete-checkout
expired-checkout
incorrect-payment-amount *
incorrect-payment-currency *
underpaid-payment
failed-payment
```

BachsProof uses local fixtures and never calls Bachs or moves money. Use a
test-only application, database, queue, and webhook secret.
