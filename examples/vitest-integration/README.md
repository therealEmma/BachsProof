# Internal runner compatibility fixture

This workspace is retained only as regression coverage for existing package
exports. It is not a supported application integration example.

Application developers should follow the repository's CLI workflow: install
`@bachsproof/cli`, run `bachsproof init`, configure `defineConfig()` with
`createPayment()` and `verify()`, then run `bachsproof test`.
