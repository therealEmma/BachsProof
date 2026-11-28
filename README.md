# BachsProof

Beyond webhook delivery. Verify financial correctness.

BachsProof is an independent, unofficial test tool for applications that
process Bachs payments. It sends simulated, signed payment webhooks to an
isolated application and reads the payment and ledger records your application
actually saved. It does not call Bachs, move money, or certify production
readiness.

## Install

```bash
pnpm add -D @bachsproof/cli
pnpm exec bachsproof init
```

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
  secret: process.env.BACHS_WEBHOOK_SECRET,
  amountMinor: 500000,
  currency: "NGN",

  async createPayment({ amountMinor, currency }) {
    const payment = await testApplication.createPayment({ amountMinor, currency });
    return payment.reference;
  },

  async verify(reference) {
    const state = await testApplication.readFinancialState(reference);
    return {
      reference,
      creditCount: state.credits.length,
      creditedAmountMinor: state.credits.reduce((sum, credit) => sum + credit.amountMinor, 0),
      currency: state.currency,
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
contains, not the values you expect to see.

Amounts are integer minor units. `500000` means `NGN 5,000.00` in this
example. BigInt values are accepted when they fit JavaScript's safe integer
range.

## Run the tests

```bash
pnpm exec bachsproof test --name "sequential duplicate webhook"
pnpm exec bachsproof test
pnpm exec bachsproof test --json
```

Without a `--name`, BachsProof runs the five default scenarios. Optional
scenarios can be selected through the `scenarios` config property or `--name`.
Each webhook delivery has its own expected response. A 400, 409, or 422 is
only an allowed rejection when that individual delivery declares it; a valid
payment delivery still requires a 2xx response. Financial correctness is the
primary scenario result: a meaningfully verified financial PASS can pass with
delivery warnings, while financial FAIL and UNVERIFIED results return a
non-zero exit code. An HTTP response alone is never enough. An unchanged empty
database after a failed delivery is UNVERIFIED, not a financial pass.

The human-readable report shows `PASS`, `FAIL`, or `UNVERIFIED` financial
outcomes separately from delivery warnings and failures. Use `--json` when a
machine-readable report is needed.

A failed result explains the expected and observed financial state, for example:

```text
BachsProof v2.1.0

FAIL  Concurrent duplicate credit
  Webhook deliveries:
    PASS HTTP 200 collection.succeeded
    PASS HTTP 200 collection.succeeded
  Financial correctness: FAIL
  Expected: 1 credit(s), totalling NGN 5,000.00 (500000 minor units) (eligible)
  Observed: 2 credit(s), totalling NGN 10,000.00 (1000000 minor units)
  Financial invariant violations:
    - INV-001 Unique Credit: Payment test-payment-123 created 2 credits
```

## Safety

Use a separate test application, database, background worker, and webhook
secret. Create fresh test payment records for every scenario. Never point
BachsProof at production. BachsProof does not delete your application data.

Read the [documentation](docs/index.mdx) for the complete Prisma example,
application-side payment concepts, scenario explanations, programmatic API,
troubleshooting, and the [v1 to v2 changelog](docs/resources/changelog.mdx).

## License and disclaimer

MIT. BachsProof is an independent, unofficial project. It is not produced,
endorsed, or certified by Bachs.
