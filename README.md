![Oracle by ZKOracle — an astronaut overlooking a mint eclipse](oracle-eclipse.png)

[Quickstart](#run-the-example) · [SDK reference](docs/sdk.md) · [Agent setup](docs/agents.md) · [Passport](docs/passport.md) · [Research](docs/ZKOracle-002.md) · [Support our work](#support-our-work) · [CI](https://github.com/ZK-Oracle/oracle/actions)

**Give an agent permission to request a payment while keeping the wallet key outside the agent.**

Oracle is a small policy language, compiler and Node SDK. A policy combines ordinary transaction limits with one private predicate. The compiler emits Circom for the predicate. A local verifier checks the proof, an issuer signature and a persistent spending allowance before building a request for a separate wallet.

**0.5.0 · Research preview · Synthetic inputs · No signing of payments or broadcasting**

## Release 0.5.0

Oracle Passport records the exact bytes of 15 selected release files. Run `npm run passport` after installation. The MCP host can enforce an operator-supplied fingerprint before preparing any request. [Read the verification procedure](docs/passport.md) · [SDK](docs/sdk.md) · [Agent setup](docs/agents.md).

- Run `npm ci --ignore-scripts`, then `npm test`. Use Node 24. Read [Research note 002](docs/ZKOracle-002.md) for threat boundaries.
- `npm run compare` rebuilds three circuits and checks 12,288 interpreter/witness pairs. Compare counts and artifact hashes against [recorded results](docs/results.json). Times vary.
- `npm run lean` checks [three single-step theorems](formal/Gate.lean) with Lean 4.14.0. The JS implementation and deployment remain outside the proof. The MCP tool `oracle_evidence` returns a release inventory and missing-evidence issue text. It is advisory, performs no online discovery and does not block oracle_prepare. Hosts must hold requests with missing obligations.
- `npm run devnet` performs an unsigned simulation on the public Solana devnet RPC. Use `node devnet.mjs --curl` for a curl transport. The fixture addresses are public examples of funded accounts. No ownership implied. Results depend on current state.
- `openFleet([{source, publicKey}, ...], "agents.sqlite")` opens independent policies by agent name. Call `status()`, `authorize(name,request,report,blockhash)`, `revoke(name)` or `close()`. No shared wallet-wide cap. Revocation persists per policy ID within this ledger. Already prepared bytes cannot be recalled.
- Run `python3 python/oracle_sdk.py` for the Python evaluation bridge. Copy editor/ into ~/.vscode/extensions/zkoracle.oracle-syntax-0.5.0 for local syntax highlighting.
- Run `node studio/build.mjs public/studio`, then `python3 -m http.server 8080 --directory public`. Visit http://localhost:8080/studio/ for the browser workbench. The parent homepage and release ZIP links assume the hosted site. Only ReserveCheck has bundled proving keys. Never use sensitive inputs with research builds.

| Component | What runs locally |
| --- | --- |
| Language | Parse .oracle, evaluate a predicate, generate a circuit and inspect a policy fingerprint |
| Solana first | Build an unsigned v0 System Program transfer for devnet and decode its fields |
| Ethereum | Prepare a Sepolia native-value wallet request. No gas estimation or execution |
| Agents | Node/TypeScript SDK and local MCP tools over stdio |
| Evidence | Groth16 proof, salted commitment and ML-DSA-44 report signature |
| Replay and quotas | SQLite transaction per accepted request, UTC daily limits |
| Research | A separate model for proposed SIMD-0759 byte budgets |

## Run the example

From the repository root with Node 24 and npm, run

```sh
npm ci --ignore-scripts
npm run check
npm run scenario
npm run demo
npm test
```

The demo uses synthetic accounts and a placeholder blockhash. It generates two real proofs and prints unsigned requests followed by a duplicate rejection on each path. No RPC URL, wallet or private credential is needed. Keys and the in-memory demo database disappear when the process exits. The test suite also exercises a file-backed ledger across reopening.

## Read the policy

```
agent ComputeBuyer
network solana-devnet
from 5osvdNVEFy1kVQaeRZCZWYQtoiFsb35QTyUSDPsBdJ5B
to FPfBvv6FuM5cc6sM9KZg6UJpAZhigydmwVRaNFKu39fB
limit 50000 lamports
daily 80000 lamports
ttl 120
oracle ReserveCheck
private readings[4]
let midpoint = lower_median(readings)
let enough = midpoint >= 100
reveal enough
```

A compute buyer may request at most 50,000 lamports per operation and 80,000 per UTC day. An issuer reports four private capacity readings. With a lower median at least 100, at least three readings reach that threshold. The issuer must sign the exact request and proof. The verifier sees the result and commitment. It relies on the issuer for the readings' origin and freshness.

```sh
node src/oracle.mjs run examples/compute.oracle 109 104 120 98
node src/oracle.mjs emit examples/compute.oracle > compute.circom
node agents/example.mts
node src/oracle-budget.mjs 8192 2 2 369
```

The first command returns true. The last returns 146 remaining bytes for a hypothetical proof-carrying layout. The actual unsigned transfer in the demo is 217 bytes. It contains no proof and requires a separate signer. Solana v0 does not encode a cluster name. The wallet must independently pin the intended cluster and blockhash.

## Integrate

- [SDK reference and trust model](docs/sdk.md)
- [Agent tools and MCP configuration](docs/agents.md)
- [Predicate syntax, new circuits and setup](docs/predicates.md)
- [Earlier v0.1 proof and wire experiments](DESIGN.md)
- [Research note 001 and reproducible byte model](docs/ZKOracle-001.md)
- [What to test before deployment](SECURITY.md)

Run `npm pack` to build an installable SDK. In another Node project, install the resulting archive using `npm install --ignore-scripts ./zkoracle-oracle-0.5.0.tgz`. The package is private to prevent accidental registry publication. Run `node build.mjs` from a source checkout to build the offline predicate playground. Its older four-reading demo does not run the agent gate.

![An astronaut approaching the lunar radio observatory](oracle-observatory.png)

## Support our work

ZKOracle is an independent research project, and Oracle is free and open source. Fees from the community-launched token help fund ongoing research and development.

**Solana token contract address**

`7bRtEPhED4Xn5MpDxeJyYgoxKoE7kpJLzhXknhwopump`

## Status

This is an independent implementation. Oracle has no Blood compiler dependency and no native sBPF backend. The checked-in proving material is for experiments. The current proof system is classical. No production security claims, onchain enforcement or chain endorsements are implied.

Original code is MIT licensed. Third-party licenses apply separately. See [third-party notes](NOTICE.md).

## Release 0.3.0

Check a daily quota with `gate.allowance()` or the gated MCP tool `oracle_allowance`. Run `npm run scenario` to try eight requests offline. See the [test matrix](docs/sdk.md#reproduce-the-size-matrix) for the full sizing experiment. The [Blood interoperability experiment](experiments/blood/README.md) is optional and uncompiled.

The language now supports count_at_least, equality, inequality, Boolean negation, minimum transfer amounts and daily request caps. Try [metered policies](docs/sdk.md#metered-agents) and the [migration guide](docs/migration.md). Generate a synthetic, signed test vector with `node agents/fixture.mjs`.
