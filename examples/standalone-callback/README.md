# Internal package compatibility fixture

This directory is retained only for packed-package regression coverage of
existing exports. It is not a supported application integration example.

Application developers should follow the repository's CLI workflow: install
`@bachsproof/cli`, run `bachsproof init`, configure `defineConfig()` with
`createPayment()` and `verify()`, then run `bachsproof test`.
