> Historical v0.1 experiment. The v0.2 agent path uses a different signature envelope and SQLite. See docs/sdk.md.

# From a disclosure policy to a transaction

## 1. Circuit statement

The witness contains four ordered, bounded integers and a salt. The two public signals are an answer bit and a Poseidon commitment. The default rule compares the second-smallest integer with 100. The internal median is wired to a comparison inside the outer template. The median is absent from the public signal list.

For [109,104,120,98] the lower median is 104. The expected public answer is 1. For [99,0,100,110] the answer is 0. The proof can be valid in either case. A consumer must explicitly require an affirmative answer for an action that depends on this policy.

## 2. Report validation

The signed bytes are UTF-8 encoded JSON of an ordered array containing the domain zko/demo/1, program identifier, epoch, exclusive expiry, public signals and proof. Preserve property order. The identifier includes normalized source and emitted circuit text. The report checker assumes an externally pinned program, key and expected batch commitment. It also requires the current epoch and a caller-supplied replay watermark.

The CLI creates its own local pin for illustration. The same party controls inputs and keys. No independent source supplied the values. A session signature authenticates the wrapper, without establishing who made the measurements or when. The epoch and expiry are outside the circuit. The CLI stores no replay state. The test supplies lastEpoch explicitly. Rejections and exceptions must both fail closed.

## 3. Solana v0 wire fixture

The experiment generates an ephemeral Ed25519 payer, two account references, a random placeholder program address and a synthetic blockhash. One instruction, no lookup tables, no compute-budget instructions. It signs, serializes, decodes and compares instruction data locally with @solana/web3.js. No transaction is broadcast.

| Application field | Bytes |
| --- | ---: |
| Format byte | 1 |
| Epoch + expiry, two u64 little-endian | 16 |
| Program fingerprint | 32 |
| Two public signals, big-endian | 64 |
| Eight affine coordinate limbs, 32 bytes each | 256 |
| Total | 369 |

The point layout follows the library array order. It is a sizing fixture, not a validated pairing syscall ABI. The application signature and signer key are excluded. Adding a raw 3,309-byte ML-DSA-65 signature alone would overflow the v0 budget. Publishing only a SHA-256 digest reduces the payload to 32 bytes but requires external availability and verification. No security equivalence is implied.

## 4. Next experiment

Define the producer of a canonical batch independently from the prover. Bind an authenticated roster, input commitment, feed identifier, policy version and epoch to an immutable batch record. Build a local validator consumer which pins the verifier, checks that record, enforces expiry and atomically consumes a request identifier. Require negative tests for replay, wrong batch, wrong verifier and valid false. Measure actual compute units and account costs before proposing a deployment.

A future proof marketplace could schedule permissionless jobs for these registered batches. The useful unit would be a unique, requested result accepted by the verifier. A chain consensus protocol, rewards and a permissionless market are outside this prototype.

## References

- https://solana.com/developers/docs/core/transactions
- https://docs.circom.io/
- https://github.com/iden3/snarkjs
- https://csrc.nist.gov/pubs/fips/204/final
