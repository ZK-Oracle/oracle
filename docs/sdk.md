# SDK reference · 0.5

Use Node 24. Type declarations ship alongside the ESM entry point. The package exports the following functions.

| Function | Contract |
| --- | --- |
| parse(source) | Parses the seven ordered agent declarations and compiles the predicate. Returns a frozen policy. |
| compile(predicateSource) | Accepts the predicate alone and returns its circuit text, deterministic interpreter and digest. |
| preview(policy, request) | Checks four fields and returns unchecked-proof. No ledger access. |
| issuerKeys() | Returns a new ML-DSA-44 key pair. For demo provisioning only. |
| issue(policy, request, readings, secretKey, issued?) | Generates the proof and report. issued is Unix seconds from the issuer clock. |
| openGate(source, publicKey, dbPath, clock?) | Pins local policy, artifacts and public key. Accepts a trusted seconds clock for tests. |
| gate.authorize(request, report, blockhash?) | Returns an unsigned decision or rejects. Supply a recent blockhash for Solana. |
| gate.allowance() | Reads reserved, remaining, maxRequest and resetsAt without changing the ledger. Only authorize reserves quota. |
| gate.close() | Closes the SQLite connection after pending work finishes. |
| shutdown() | Stops the shared worker pool for a short-lived CLI after all verifiers finish. |
| simulate(base64, rpc) | Sends only simulateTransaction with signature checks disabled and blockhash replacement enabled. Use a trusted devnet RPC. |
| budget(options) | Returns a proposed typed-signer size estimate. Independent of the agent authorization path. |
| passport() | Returns a local file manifest, its fingerprint and open obligations. |
| checkPassport(expected) | Requires a matching lowercase SHA-256 pin or throws. See [Passport](passport.md). |
| evidence(required?) | Lists modeled properties and missing evidence. Never authorizes payment. |
| openFleet(config, file, clock?) | Manages named agents with independent policies and allowances. |
| gate.revoke() | Permanently blocks new reservations for this policy in this ledger. |
| scenario(policy, requests) | Replays requests locally without a proof or database. |

## Local integration

This example shows both roles in one test process. In a service, isolate the issuer and verifier from the model. Never accept issuer keys, policy text, clock or ledger location from the agent.

```js
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {parse, issuerKeys, issue, openGate, shutdown} from '@zkoracle/oracle';
const source = readFileSync('examples/compute.oracle', 'utf8');
const p = parse(source);
const intent = {network:p.network, to:p.to, amount:40000,
  nonce:randomBytes(16).toString('hex')};
const {secretKey, publicKey} = issuerKeys();
const gate = openGate(source, publicKey, 'buyer.sqlite');
try {
  const report = await issue(p, intent, [109,104,120,98], secretKey);
  const decision = await gate.authorize(intent, report, '11111111111111111111111111111111');
  console.log(decision.stage, decision.remaining);
} finally {
  secretKey.fill(0);
  gate.close();
  await shutdown();
}
```

The all-ones blockhash is a local placeholder. The ledger charges a successful preparation even if a wallet later declines it. Retries with the same nonce are rejected. A new nonce requires a new issuer approval. This is a quota on issued decisions, not a record of chain settlement. The database uses BEGIN IMMEDIATE and a unique policy/nonce pair. A policy edit starts a new quota scope. Retain and protect the database and reconcile policy changes.

## Encoding and trust

Only positive safe integers are accepted for amounts, expressed in lamports or wei. TTL ranges from 1 to 3,600 seconds. Daily quota must cover the per-request limit. Lowercase 20-byte hex addresses are required for Sepolia. Requests have exactly network, to, amount and a lowercase 32-hex-character nonce. The from address comes from the policy.

The policy SHA-256 digest covers a JSON array containing the domain oracle/agent/2, agent, network, sender, recipient, both limits, TTL and predicate digest. The ML-DSA-44 signature covers UTF-8 JSON of the ordered array [oracle/report/2, policy ID, network, sender, recipient, amount, nonce, issued, signals, proof] with the domain encoded as a string. Preserve nested object order. Cross-language canonical serialization remains open. The verifier checks the signature, affirmative signal and proof using its local verification key, then atomically checks freshness and reserves quota.

The evidence binds the application intent. A blockhash, gas quote, transaction nonce and final serialized wallet message are outside that signature. A trusted wallet must reconstruct or decode the request, match it against an authenticated decision, check expiry, and independently protect against duplicate execution. Never execute raw model output. The returned digest is a local checksum.

The agent language accepts the same four-integer predicate grammar as the original CLI. Changes to the predicate require matching artifacts. Extract the body beginning with the oracle declaration into a .zko file and run setup.sh as described in predicates.md in a disposable checkout. The shipped policy uses the original ReserveCheck artifact. A new policy envelope changes its ID even if the predicate stays identical.

## Test a batch before requesting a proof

Run `npm run scenario` or `node agents/scenario.mjs examples/compute.oracle examples/requests.json`. In an application, call `scenario(parse(source), requests)`. The function accepts a JSON array of up to 10,000 intents for one synthetic UTC day. The ledger starts empty on every call. Only eligible entries consume the simulated allowance. Reports, wallet balances and real reservations are outside the simulation.

The fixture exercises eight requests in order. Two qualify. The others hit replay, per-request amount, recipient, network or daily checks. The second successful request consumes the last 40,000 lamports.

## Reproduce the size matrix

Run `node test-scenario.mjs`. Three hypothetical limits (4, 8 and 12 KiB), three signer counts (1–3), 49 state account counts (0–48) and four payload sizes (32, 369, 515 and 516 bytes) yield 1,764 cases. Exactly 692 fit and 1,072 overflow. Each calculation is compared with a concatenation of fixed-size placeholder buffers. This checks internal size arithmetic. It says nothing about actual traffic proportions or runtime performance.

## Metered agents

Place the following optional declarations immediately after ttl. Each may appear once. Use wei on Sepolia.

```
minimum 5000 lamports
requests 2 per_day
```

The first declaration sets the smallest permitted amount. The second caps accepted preparations per UTC day. Duplicates and denied requests do not consume a slot. The database checks both rules before reserving a request. A policy without these lines keeps its prior ID and uses a one-unit minimum with no count cap. Changing the policy creates an independent ledger scope.

Call `gate.allowance()` to inspect requestsLeft (null for unlimited), remaining and maxRequest. A policy can have funds remaining and zero allowed requests. Run `node src/oracle.mjs check examples/metered.oracle` to inspect the compiled limits.
