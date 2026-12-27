# ZKOracle Policy Lab · v0.1

A small language for asking yes/no questions about four private readings. The compiler emits Circom. A local interpreter supplies a reference answer. A Groth16 prover produces evidence, and a separate ML-DSA-65 signature binds a demo report to a session. A wire experiment measures the cost of carrying the proof in a Solana v0 transaction.

**Research only.** Local disposable setup, synthetic data, ephemeral keys, no RPC calls, no deployed verifier. Groth16 is classical. The report signature is post-quantum. No end-to-end post-quantum guarantee.

## Quick start

Use Node 24 and npm in this folder. No wallet or credentials required.

```sh
npm ci --ignore-scripts
npm test
node src/cli.mjs run examples/reserve.zko 109 104 120 98
node src/cli.mjs compile examples/reserve.zko
node src/cli.mjs prove examples/reserve.zko 109 104 120 98
node src/cli.mjs verify examples/reserve.zko
```

The CLI proof is valid for the remainder of the current 30-second epoch. Regenerate it if the clock crosses the boundary. The test suite uses a fixed clock. Verify returns success only for a verified true answer. A verified false answer is a valid proof of a condition that did not hold. Use only synthetic numbers on the command line because shell history and process listings can retain them.

## A program

```
oracle ReserveCheck
private readings[4]
let midpoint = lower_median(readings)
let enough = midpoint >= 100
reveal enough
```

- One program name and one private array of exactly four integers in [0, 1000000000].
- Single-assignment bindings. Use lower_median(array), compare a numeric binding to a literal using <, <=, > or >=, or combine two Boolean bindings with and or or.
- A single final reveal accepts a Boolean. Numeric disclosure is a compiler error. Whitespace separates operators and operands. A # starts a line comment.
- Each run also emits a Poseidon commitment to the ordered readings and fresh 192-bit salt. The compiler does not enforce information-theoretic privacy across queries. Repeated threshold answers can reveal the median.

## Change a policy

Run the interpreter or compile command immediately. Only the default program ships with matched proving artifacts. For another policy run the following in a separate copy using Bash and OpenSSL. This overwrites the local setup and invalidates old reports.

```sh
bash setup.sh examples/band.zko
node src/cli.mjs prove examples/band.zko 109 104 120 98
node src/cli.mjs verify examples/band.zko
```

The setup uses a small fixed development capacity, optimized constraints and one machine. Larger programs may require more capacity. The tests assume the default setup. Pin the compiler, verification key and program fingerprint together. The fingerprint alone cannot authenticate a verification key.

## What to inspect

| File | Purpose |
| --- | --- |
| src/compiler.mjs | Parser, type checks, interpreter and Circom generation |
| circuits/base.circom | Four-input lower median and commitment |
| artifacts/policy.circom | Generated default circuit |
| src/runtime.mjs | Proving and report checks |
| src/size.mjs | Offline Solana v0 serialization and deserialization |
| demo.mjs | Deterministic policy cases and randomized proof round trips |
| DESIGN.md | Trust boundaries, byte layout and proposed next work |

Original code under MIT. Dependencies retain their respective licenses. Use the pinned npm versions for circomlib and snarkjs, both GPL-3.0. The setup script builds demonstration artifacts locally.

## Browser playground

Run `node build.mjs` with the original default artifacts. Open ZKOracle-Playground.html in a modern browser. The standalone page embeds snarkjs and the default circuit artifacts. It generates and verifies a classical proof, flips the public bit for a negative control and exports the original proof as JSON. Use the CLI for the signature, epoch and wire tests.

Third-party package sources in vendor/ are the original npm distributions. See vendor/COPYING for snarkjs terms. The snarkjs browser distribution is embedded without functional changes.

## Solana build budgets

Run `node src/cli.mjs check examples/solana.zko`. The optional first line is a build directive. It does not change the circuit, proof, or program ID.

```
target solana_v0 bytes 640 signature offchain
oracle ReserveCheck
private readings[4]
let midpoint = lower_median(readings)
let enough = midpoint >= 100
reveal enough
```

The compiler serializes a fixed-width placeholder using the same v0 framing used in the proof tests. This example fits with 33 bytes left in the declared budget. Set the budget to 606 or replace offchain with inline to see compilation fail. The latter adds at least 3,309 bytes for the report signature. The payer still signs the transaction in both models. No report signature verification runs onchain. This check only covers the account list and single instruction in src/size.mjs. Additional accounts or instructions require a new measurement. Run `node test-budget.mjs` for boundary cases.

## Reproduce the circuit comparison

Run `bash benchmark.sh` after install. Total counts include linear and nonlinear constraints. These are two optimization levels of the same Circom toolchain.

| Policy | O1 constraints | O2 constraints | O1 R1CS bytes | O2 R1CS bytes |
| --- | ---: | ---: | ---: | ---: |
| reserve | 1314 | 752 | 197908 | 384772 |
| band | 1349 | 784 | 203424 | 391056 |

O2 reduced constraint counts while increasing file size. No latency, compute unit or cross-language advantage has been measured. A useful follow-up would compare the exact same accepted and rejected cases on a local Solana validator with matched account checks, verifier and instruction layout. This compiler currently emits Circom, with no sBPF backend.

## Quorum and Boolean operations in 0.3.0

```
oracle Quorum
private readings[4]
let votes = count_at_least(readings, 100)
let enough = votes >= 3
reveal enough
```

count_at_least counts inputs at or above a literal threshold. It returns a private number. Compare numbers with ==, !=, >=, <=, < or > against integer constants. Apply not to a Boolean binding. Only a Boolean may be revealed. Each threshold is bounded to 0 through 1,000,000,000.

The three-of-four example is equivalent to the shipped median condition. Its circuit and ID are different. Matching setup artifacts are still required to prove the new source. Run `node src/cli.mjs run examples/quorum.zko 99 99 100 100` to evaluate the two-of-four example.
