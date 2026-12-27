# Oracle Passport · 0.5

A release passport identifies a fixed set of local files. The verifier accepts a fingerprint chosen by the operator. A match says those files agree with the reference, subject to trusting the running checker and host. It says nothing about who produced the release.

## Reproduce the manifest

Use Node 24 and a clean checkout with LF line endings. Run these commands from the project root.

```sh
npm ci --ignore-scripts
node src/passport-cli.mjs
node src/passport-cli.mjs "$ORACLE_RELEASE_PIN"
```

Supply the expected lowercase SHA-256 fingerprint through an independently trusted channel. A missing argument prints an inventory. A supplied empty, malformed or mismatching argument fails with exit code 1. Do not derive a trust decision by asking an untrusted installation for its own expected value.

## Integrate with agents

```js
import { checkPassport } from '@zkoracle/oracle'
const report = checkPassport(process.env.ORACLE_RELEASE_PIN)
if (report.evidence.action === 'hold') {
  console.log(report.evidence.issue)
}
```

Set ORACLE_RELEASE_PIN on the host running agents/stdio.mjs to enforce a check at startup and before oracle_prepare. An unset variable preserves the local development workflow. The host chooses the pin. The agent can read the manifest with oracle_passport and empty arguments. The evidence inventory is advisory. Applications requiring deployment evidence must stop on hold before preparing a request.

## Encoding and coverage

The fingerprint is SHA-256 of UTF-8 JSON.stringify(manifest) in the property order emitted by src/passport.mjs. Each listed file is hashed as raw bytes in fixed path order. The compiler also regenerates ReserveCheck and compares the program ID and circuit text. See [the release snapshot](passport.json) for the complete file list. A new setup produces different keys and requires a new review.

This inventory excludes dependencies, the host OS, the active agent configuration, runtime memory, wallet, RPC and chain state. It does not re-run Lean, audit the circuit, authenticate provenance or bind the model to an executable on Solana. Never accept the inventory itself as permission to pay.
