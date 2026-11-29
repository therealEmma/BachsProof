# `@bachsproof/bachs`

Local Bachs-shaped fixtures, scenario plans, exact-money helpers, and webhook
signing for BachsProof. The package is test-only: it does not call Bachs, create
provider-side payments, or move money. `@bachsproof/cli` configures it
automatically for normal use.

```ts
import { bachsAdapter, signBachsWebhook } from "@bachsproof/bachs";

const provider = bachsAdapter({
  mode: "mock",
  customerId: "isolated-test-customer" // optional
});

const headers = signBachsWebhook(rawBody, testWebhookSecret);
```

The relevant signatures are:

```ts
bachsAdapter(options: {
  mode: "mock";
  customerId?: string;
}): ProviderAdapter<BachsPaymentEvent>;

signBachsWebhook(
  rawBody: string | Uint8Array,
  secret: string,
  timestamp?: number
): Record<string, string>;
```

All scenario references come from the application's `createPayment()` callback.
Fixtures are delivery inputs only and never replace application payment records.

## Scenario delivery expectations

An allowed `2xx` is a successful delivery. Allowed `400`, `409`, and `422`
responses are application rejections and produce a delivery warning. Financial
state is verified independently in every case.

| Scenario | Expected response for each delivery |
| --- | --- |
| `sequential-duplicate-webhook` | first: `2xx`; duplicate: `2xx`, `400`, `409`, or `422` |
| `concurrent-duplicate-credit` | each: `2xx`, `400`, `409`, or `422` |
| `concurrent-unique-payments` | each: `2xx` |
| `cross-event-duplicate-payment` | both concurrent events: `2xx`, `400`, `409`, or `422` |
| `out-of-order-events` | newer success: `2xx`; older expiry: `2xx`, `400`, `409`, or `422` |
| `incomplete-checkout` | `2xx`, `400`, `409`, or `422` |
| `expired-checkout` | `2xx`, `400`, `409`, or `422` |
| `incorrect-payment-amount` | `2xx`, `400`, or `422` |
| `incorrect-payment-currency` | `2xx`, `400`, or `422` |
| `underpaid-payment` | `2xx`, `400`, `409`, or `422` |
| `failed-payment` | `2xx`, `400`, `409`, or `422` |

`401`, `403`, `429`, redirects, `5xx`, timeouts, and network errors remain
delivery failures regardless of financial outcome.

## Other exports

- Fixtures and normalization: `createBachsMockFixture`,
  `createBachsScenario`, `expectedBachsState`, `BachsWebhookEventSchema`,
  `parseBachsWebhookEvent`, `normalizeBachsWebhookEvent`, and
  `serializeBachsPaymentEvent`.
- Exact money: `parseBachsMoney`, `compareBachsMoney`,
  `toBachsMinorUnits`, `safeNumberMoney`, and `formatBachsMoney`.
- Types: `BachsAdapterOptions`, `BachsFixtureOptions`, `BachsPaymentEvent`,
  `BachsWebhookEvent`, `NormalizedBachsPayment`, and `ExactMoney`.
