# `@bachsproof/cli`

The supported BachsProof entry point for testing financial correctness in an
application that integrates Bachs. It sends signed local fixtures to an
isolated webhook route, then verifies the application's committed payment and
ledger records.

Requires Node.js 22 or later.

```bash
pnpm add -D @bachsproof/cli
pnpm exec bachsproof init
pnpm exec bachsproof test --name sequential-duplicate-webhook
pnpm exec bachsproof test
```

`init` creates `bachsproof.config.mjs`. Its complete developer-facing shape is:

```ts
import { defineConfig } from "@bachsproof/cli";

export default defineConfig({
  webhookUrl: "http://127.0.0.1:3000/webhooks/bachs",
  secret: process.env.BACHS_WEBHOOK_SECRET ?? "",
  amountMinor: 500_000,
  currency: "NGN",

  async createPayment({ scenario, amountMinor, currency, paymentIndex, paymentCount }) {
    const payment = await testApplication.createPayment({ amountMinor, currency });
    return payment.reference;
  },

  async verify(reference) {
    const payment = await database.payments.findByReference(reference);
    const credits = await database.ledger.findAllByPaymentReference(reference);
    return {
      reference,
      creditCount: credits.length,
      creditedAmountMinor: credits.reduce((sum, row) => sum + row.amountMinor, 0),
      currency: credits[0]?.currency ?? payment.currency,
      status: payment.status,
      pending: payment.status === "PROCESSING",
      ledgerEntries: credits.map((row) => ({
        id: String(row.id),
        type: row.type,
        amountMinor: row.amountMinor,
        currency: row.currency
      }))
    };
  },

  // Optional: omit for the five standard scenarios.
  // scenarios: ["sequential-duplicate-webhook"],

  // Optional: default is 10 seconds per payment reference.
  verificationTimeoutMs: 20_000
});
```

`createPayment()` must create a fresh isolated application record and return a
unique non-empty reference. `verify()` may be synchronous or asynchronous and
is polled until processing finishes. It must read every relevant financial row,
including duplicate credits, incorrect amounts, and unexpected currencies.
Returning only the expected row can hide a real failure.

BachsProof does not calculate the top-level `creditCount`,
`creditedAmountMinor`, or `currency` from `ledgerEntries`. Populate those
summary fields from the complete observed record set, and use the currency
actually credited when a credit exists.

## Results and exit codes

Financial outcome drives the overall result:

- `PASS`: meaningful financial evidence satisfies all invariants.
- `FAIL`: completed evidence violates an invariant.
- `UNVERIFIED`: financial evidence is missing, timed out, or insufficient.

Webhook delivery is assessed independently as `PASS`, `WARN`, or `FAIL`. A
financial `PASS` remains overall `PASS` when delivery warnings exist. The CLI
exits `0` only when every selected scenario is overall `PASS`; both `FAIL` and
`UNVERIFIED` exit `1`.

`--json` prints the same `BachsProofCliRun[]` array returned by `runConfig()`:

```bash
pnpm exec bachsproof test --json > bachsproof-results.json
```

## Programmatic use

```ts
import { loadConfig, runConfig, summarizeRuns } from "@bachsproof/cli";

const config = await loadConfig("bachsproof.config.mjs");
const runs = await runConfig(config);
console.log(summarizeRuns(runs));

if (runs.some(({ result }) => !result.passed)) process.exitCode = 1;
```

The exact runner signatures are:

```ts
loadConfig(configPath?: string): Promise<BachsProofConfig>;
runConfig(config: BachsProofConfig, options?: { testName?: string }): Promise<BachsProofCliRun[]>;
summarizeRuns(results: BachsProofCliRun[]): BachsProofSummary;
```

The summary's `scenariosWithDeliveryIssues` value counts affected scenarios
once, not individual deliveries or messages.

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
