# Research boundaries

Use synthetic data and isolated test accounts only. The included single-machine Groth16 setup has no production trust ceremony. No independent audit has been completed. No security, speed or interoperability claims extend beyond the tests described here.

- The proof checks a predicate over supplied values. The issuer must source truthful, timely measurements. The commitment alone provides no provenance. Repeated questions about one batch can reveal information.
- The agent name selects policy context. Authenticate callers outside this SDK. A machine running an untrusted agent must not have write access to policies, proof artifacts, clocks, ledger or signing tools.
- Keep the issuer separate. The sample keys are disposable and there is no key rotation service. ML-DSA-44 covers an offchain report. Groth16 and Solana v0 remain classical.
- The local ledger limits preparations per policy ID. Independent databases, deleted files or changed policies have independent allowances. No chain program consumes the nonce. Final wallet approval, reconciliation, fee limits and chain replay protection remain the host's responsibility.
- Treat stderr, proof receipts and ledger metadata as sensitive. The sample MCP process assumes a trusted parent. Enforce input size and request rate at the host boundary.
- Use fresh dependencies reviewed for deployment. The pinned Solana dependency tree emits deprecation warnings for rpc-websockets and uuid. CI runs functional checks, not a security audit.

Before deployment, require independent circuit and implementation review, authenticated measurement sources, a supervised setup or alternative backend, trusted wallet validation, real validator tests, artifact integrity and key lifecycle controls. Keep secrets and personal information out of issue reports.
