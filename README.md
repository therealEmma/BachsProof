# BachsProof

Beyond webhook delivery. Verify financial correctness.

BachsProof is a CLI-first, independent, unofficial test tool for applications that
process Bachs payments. It sends simulated, signed payment webhooks to an
isolated application and reads the payment and ledger records your application
actually saved. It does not call Bachs, move money, or certify production
readiness.

Financial correctness is the result that decides whether a scenario passes:

- `PASS`: verification completed, the scenario was meaningfully exercised,
  and every financial invariant passed.
- `FAIL`: verification completed and the saved records violated a financial
  invariant.
- `UNVERIFIED`: verification timed out, failed, or did not provide enough
  evidence that the scenario ran.

Webhook delivery is assessed independently as `PASS`, `WARN`, or `FAIL`. A
financial `PASS` can therefore be reported as `PASS with delivery warnings`.

## Install

| Package manager | Install | Initialize |
| --- | --- | --- |
| npm | `npm install --save-dev @bachsproof/cli` | `npx bachsproof init` |
| pnpm | `pnpm add --save-dev @bachsproof/cli` | `pnpm exec bachsproof init` |
| Yarn | `yarn add --dev @bachsproof/cli` | `yarn bachsproof init` |
| Bun | `bun add --dev @bachsproof/cli` | `bunx bachsproof init` |

In a workspace or monorepo, install the CLI in the package that will contain
`bachsproof.config.mjs`, or at the workspace root if the config will live there.
Use your package manager's normal workspace targeting option when installing
from the root.

The command creates one file: `bachsproof.config.mjs`.

You can implement the two callbacks manually or use your preferred [AI coding
agent with the Quickstart prompt](docs/quickstart.mdx#integrate-with-an-ai-coding-agent).

## Configure two callbacks

Set the webhook URL, a test-only secret, amount, and currency. Then implement
the two callbacks in the generated file. In the example, `testApplication` is
your own test-only database helper: `createPayment` inserts a pending payment
and `readFinancialState` reads that payment and its ledger entries.

```js
import { defineConfig } from "@bachsproof/cli";

export default defineConfig({
  webhookUrl: "http://localhost:3000/webhooks/bachs",
  secret: process.env.BACHS_WEBHOOK_SECRET ?? "",
  amountMinor: 500000,
  currency: "NGN",

  async createPayment({ scenario, amountMinor, currency, paymentIndex, paymentCount }) {
    const payment = await testApplication.createPayment({
      scenario,
      amountMinor,
      currency,
      paymentIndex,
      paymentCount
    });
    return payment.reference;
  },

  async verify(reference, context) {
    const state = await testApplication.readFinancialState({
      reference,
      eventIds: context?.eventIdentifiers ?? []
    });
    return {
      reference,
      creditCount: state.credits.length,
      creditedAmountMinor: state.credits.reduce((sum, credit) => sum + credit.amountMinor, 0),
      currency: state.credits[0]?.currency ?? state.currency,
      status: state.status,
      pending: state.pending,
      ledgerEntries: state.credits.map((credit) => ({
        id: String(credit.id),
        type: String(credit.type),
        amountMinor: credit.amountMinor,
        currency: credit.currency
      }))
    };
  }
});
```

`createPayment()` creates a fresh payment record before a webhook is sent.
`verify()` reads committed records after delivery. Return what the database
contains, not the values you expect to see. Its query must return every credit
connected to the payment or delivered event identities, including duplicate,
wrong-amount, wrong-currency, and otherwise unexpected entries. Filtering those
records out can create a false pass.

`creditCount`, `creditedAmountMinor`, and `currency` must summarize the records
actually found. BachsProof does not recalculate those top-level fields from
`ledgerEntries`.

Amounts are integer minor units. `500000` means `NGN 5,000.00` in this
example. BigInt values are accepted when they fit JavaScript's safe integer
range. If a worker is still processing the webhook, return `pending: true`;
BachsProof polls until processing completes or the verification deadline ends.

## Run the tests

| Package manager | One scenario | Default suite | JSON output |
| --- | --- | --- | --- |
| npm | `npx bachsproof test --name "sequential-duplicate-webhook"` | `npx bachsproof test` | `npx bachsproof test --json` |
| pnpm | `pnpm exec bachsproof test --name "sequential-duplicate-webhook"` | `pnpm exec bachsproof test` | `pnpm exec bachsproof test --json` |
| Yarn | `yarn bachsproof test --name "sequential-duplicate-webhook"` | `yarn bachsproof test` | `yarn bachsproof test --json` |
| Bun | `bunx bachsproof test --name "sequential-duplicate-webhook"` | `bunx bachsproof test` | `bunx bachsproof test --json` |

Without a `--name`, BachsProof runs the five default scenarios. Optional
scenarios can be selected through the `scenarios` config property or `--name`.
Each webhook delivery has its own expected response. A 400, 409, or 422 is
only an allowed rejection when that individual delivery declares it; a valid
payment delivery still requires a 2xx response. Financial correctness is the
primary scenario result: a meaningfully verified financial `PASS` exits `0`,
even with delivery warnings. Financial `FAIL` and `UNVERIFIED` exit `1`. An HTTP
response alone is never enough. An unchanged empty database after a failed
delivery is `UNVERIFIED`, not a financial pass.

The human-readable report shows `PASS`, `FAIL`, or `UNVERIFIED` financial
outcomes separately from delivery warnings and failures. Use `--json` when a
machine-readable report is needed.

A financially correct duplicate scenario can still show an allowed delivery
warning:

```text
BachsProof v2.1.0

PASS  Sequential duplicate webhook
  Scenario: sequential-duplicate-webhook
  Payment reference: test-payment-123
  Webhook deliveries:
    PASS HTTP 200 collection.succeeded (evt_test_123)
      Expected: HTTP 2xx
    ALLOWED REJECTION HTTP 409 collection.succeeded (evt_test_123)
      Expected: HTTP 2xx, 400, 409, 422
      Response body: {"error":"duplicate"}
  Delivery assessment: WARN
  Financial correctness: PASS
  Overall: PASS with delivery warnings
  Expected: 1 credit(s), totalling NGN 5,000.00 (500000 minor units) (eligible)
  Observed: 1 credit(s), totalling NGN 5,000.00 (500000 minor units); currency NGN; status PAID
  Delivery warnings:
    - Webhook delivery sequential-2 returned an allowed rejection HTTP 409
  Duration: 38ms

Final summary
  1 scenario(s): 1 passed, 0 failed, 0 unverified
  Financial correctness: 1 PASS, 0 FAIL, 0 UNVERIFIED
  Scenarios with delivery issues: 1
  Financial invariant violations: 0
  Duration: 38ms
```

The delivery-issue counter counts affected scenarios, not individual deliveries
or warning messages. JSON mode prints an array of scenario results, including
`result.passed` and the complete report.

## Safety

Use a separate test application, database, background worker, and webhook
secret. Create fresh test payment records for every scenario. Never point
BachsProof at production. BachsProof does not delete your application data.

Read the [documentation](docs/index.mdx) for guided installation,
initialization, configuration, CLI testing, application-side payment concepts,
scenario explanations, and troubleshooting.

## License and disclaimer

MIT. BachsProof is an independent, unofficial project. It is not produced,
endorsed, or certified by Bachs.
