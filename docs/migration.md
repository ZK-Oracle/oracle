# What does a post-quantum signature verify?

An agent asks to spend 40,000 lamports. Its issuer signs a report that includes a proof of sufficient capacity. Two independent checks answer different questions.

## 01 / Who signed the request?

The issuer signs the exact report with ML-DSA-44, a digital signature algorithm standardized in [NIST FIPS 204](https://csrc.nist.gov/pubs/fips/204/final). Verification takes the public key, signed bytes and signature. A verifier that already trusts that key can check the issuer approved those bytes. Change the amount to 41,000 and verification fails. A post-quantum signature can run on ordinary hardware.

The SDK binds the policy ID, chain, sender, recipient, amount, nonce, time, public signals and proof. A verifier still needs a trusted key registry and a reliable data source. A signature alone says nothing about whether a provider measured its capacity honestly.

## 02 / Did the readings satisfy the rule?

The issuer generates a Groth16 proof from four readings and a random salt. The verifier sees a Boolean and a commitment that binds the batch. The proof checks consistency with the chosen circuit without publishing the measurements. A valid false answer must still block an action. The payment amount is outside this circuit.

| Change to the signed fixture | ML-DSA-44 | Groth16 |
| --- | --- | --- |
| None | Pass | Pass |
| Increase the amount | Fail | Pass |
| Flip the policy answer | Fail | Fail |

The website performs both checks locally using a fixed expired report. Its public key is bundled for demonstration. There is no live wallet, independent issuer authentication or freshness check in that exercise. Reproduce a fresh test vector with new random keys and a fixed historical clock using `node agents/fixture.mjs > verification.json` from the repository root.

## 03 / What does Solana's migration change?

The [December 17, 2026 roadmap](https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus) targets February 2027 for asset security and consensus safety. That target does not establish that a particular feature is active on your cluster. [SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md) describes a proposed typed signature format. Oracle uses it only for modeling sizes.

Today Oracle prepares unsigned v0 transfers. The wallet signs separately. Once support is active, an adapter would need to confirm the network feature set, obtain the wallet's supported signer format, reconstruct the intended message and test it against compatible validators. Unsupported profiles should stop with an explicit error. Never silently substitute a different signing scheme.

## 04 / What stays classical?

The current Groth16 proof remains classical even with a post-quantum wallet and report signature. A future proof backend would need separate security review, circuit compatibility tests, fresh verification keys and measured proving and verification costs. No automatic upgrade or end-to-end post-quantum guarantee is implied.
