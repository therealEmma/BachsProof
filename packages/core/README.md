# `@bachsproof/core`

Provider-neutral execution and financial verification for BachsProof. Most
applications should install `@bachsproof/cli`; the CLI supplies the Bachs
adapter, signing, default scenarios, and configuration loader.

The engine prepares real application payment references, sends provider
events, records delivery health, polls asynchronous financial verification,
and evaluates the five financial invariants.

```ts
import { BachsProof } from "@bachsproof/core";

const proof = new BachsProof({
  provider,
  webhookUrl: "http://127.0.0.1:3000/webhooks/bachs",
  createPayment: async ({ scenario, amountMinor, currency, paymentIndex, paymentCount }) => {
    const payment = await testApplication.createPayment({ amountMinor, currency });
    return payment.reference;
  },
  verify: async (reference) => {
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
  financialVerification: {
    completionDeadlineMs: 20_000,
    pollIntervalMs: 50,
    negativeObservationWindowMs: 250
  }
});

const result = await proof.run({
  scenario: "sequential-duplicate-webhook",
  amountMinor: 500_000,
  currency: "NGN"
});
```

The public runner contracts are:

```ts
interface BachsProofOptions<TEvent extends PaymentEvent = PaymentEvent> {
  provider: ProviderAdapter<TEvent>;
  webhookUrl: string;
  createPayment: PaymentReferenceCreator;
  verify: FinancialVerifier;
  financialVerification?: {
    completionDeadlineMs?: number;
    pollIntervalMs?: number;
    negativeObservationWindowMs?: number;
  };
}

interface RunOptions {
  scenario: ScenarioName;
  concurrency?: number;
  amountMinor?: number;
  currency?: string;
}

class BachsProof<TEvent extends PaymentEvent = PaymentEvent> {
  constructor(options: BachsProofOptions<TEvent>);
  run(input: RunOptions): Promise<BachsProofResult>;
}
```

`BachsProofResult` contains `{ passed, report }`. `passed` is true only when the
financial-first `report.overallOutcome` is `PASS`. `report.financialOutcome` is
`PASS`, `FAIL`, or `UNVERIFIED`; webhook delivery is reported independently in
`report.deliveryAssessment` as `PASS`, `WARN`, or `FAIL`. A financially verified
result can therefore be overall `PASS` with delivery warnings.

The verifier is polled until the state is complete. It must read all committed
financial records for the reference, including duplicate, wrong-amount, and
wrong-currency rows. A pending verifier or a failed delivery without meaningful
application evidence becomes `UNVERIFIED`, not an assumed zero balance.

The engine does not derive `creditCount`, `creditedAmountMinor`, or the
top-level `currency` from `ledgerEntries`; invariant checks use the top-level
summary fields. Populate both views from the same complete record set and
report the currency actually credited when a credit exists.

The package also exports `SUPPORTED_SCENARIOS`, the report and callback types,
`verifyPaymentState`, `normalizeCallbackState`, `verifyWithCallback`,
`writeReport`, and `redactSecrets`.
