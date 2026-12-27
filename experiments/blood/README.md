# Optional Blood / WebAssembly comparison

The Blood compiler is external. The .blood function is experimental, has not been compiled here and is excluded from production decisions. Add the file to a local Blood workspace package with namespace oracle.budget. Follow [Blood's WebAssembly setup](https://github.com/anomalyco/blood/blob/dev/bench/wasm/README.md) for the compiler, standard library, clang and wasm-ld.

From the configured Blood workspace, build the package with `blood build oracle.budget --emit cdylib --target wasm32-unknown-unknown -o budget.wasm`. From this repository run `node experiments/blood/compare.mjs /path/to/budget.wasm`. Use only artifacts you built and trust.

The harness requires 882 agreements with the SDK, checks loop checksums and compares median time across eleven alternating trials after two warmups. This measures arithmetic and call overhead only. It does not measure signing, proving or settlement. Retain the JavaScript implementation unless a workload-level benchmark justifies integration.
