# `@bachsproof/bachs`

The internal Bachs fixture and adapter package used by `@bachsproof/cli`. It
provides local Bachs-shaped scenario data, exact-money behavior, and webhook
signing. It does not call Bachs, create provider-side payments, or move money.

Application projects should install `@bachsproof/cli`, run `bachsproof init`,
configure `defineConfig()` with `createPayment()` and `verify()`, and execute
scenarios with `bachsproof test`. The CLI configures this package automatically.
Existing exports remain unchanged for compatibility, but they are not a
separately documented integration path.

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
