# How much room remains for a proof after two post-quantum signatures?

**ZKOracle Research · Technical note 001 · 27 December 2026 · Draft for public review**

## Abstract

A transaction-size increase can change which application workflows fit into one atomic operation. We model the proposed Solana typed-signer format with a concrete 369-byte oracle instruction. At an 8,192-byte cap, a separate fee payer and application authority using ML-DSA-44 leave 146 bytes after the example instruction and account list. Four additional distinct instruction accounts fit. A fifth exceeds the cap by 19 bytes. We propose reporting this boundary alongside proof size when evaluating migration options.

## Workload

An aggregator computes whether the lower median of four private integers reaches a public threshold. The local ZKOracle prototype discloses a bit and a salted commitment. Its instruction packs eight 32-byte Groth16 coordinates, two 32-byte public signals, a 32-byte policy identifier and 17 bytes for a tag and two timestamps. Total D = 369 bytes. This is one uncompressed encoding. No independent publisher authentication is implied. The separate local ML-DSA-65 report signature stays offchain and is excluded from every row.

In the two-signer case a sponsor pays fees and a distinct authority authorizes the operation. The instruction references the authority and two example state accounts. In the one-signer case the payer alone signs and only the two state accounts are referenced. These configurations have different authorization semantics. Removing a signer is not a free optimization.

## Method

We use the message fields in [SIMD-0385](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0385-transaction-v1.md) and the proposed typed signers in [SIMD-0759](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0759-typed-transaction-signers.md), listed as Idea at review. We apply hypothetical caps to the same v2 layout. The [Solana roadmap](https://solana.com/news/solana-accelerates-post-quantum-roadmap-to-february-including-consensus) and [SIMD-0742](https://github.com/solana-foundation/solana-improvement-documents/blob/main/proposals/0742-increase-txv1-size-limit.md) motivate the scenarios. Activation and final layouts may change.

Each typed ML-DSA-44 record uses 1 scheme byte, 1 bump byte, 1,312 public-key bytes and 2,420 signature bytes. With S such signers including the fee payer, A distinct nonsigner state accounts and one program, there are S + A + 1 addresses. The program and payer are omitted from instruction account indexes. Every other address appears once. We assume one instruction and zero optional configuration values.

    bytes = 42 + 32(S + A + 1) + 4 + (S + A - 1) + D + 3734S

The first 42 bytes cover version, header, config mask, lifetime and counts. The instruction header adds four bytes. Adding one unique state account costs 33 bytes. Adding a distinct signing authority costs 3,767 bytes. Reusing an existing address as another instruction index instead costs one byte.

## Results

| Cap | S | A | Modeled bytes | Remaining |
|---:|---:|---:|---:|---:|
| 4,096 | 1 | 2 | 4,279 | −183 |
| 8,192 | 1 | 2 | 4,279 | 3,913 |
| 8,192 | 2 | 2 | 8,046 | 146 |
| 8,192 | 2 | 6 | 8,178 | 14 |
| 8,192 | 2 | 7 | 8,211 | −19 |
| 12,288 | 3 | 2 | 11,813 | 475 |

Two signers and two state accounts leave at most 515 bytes for instruction data under 8 KiB. The seventh state account brings this down to 350. A 19-byte saving would bring the example to exactly the cap, with no room for configuration values. For comparison, replacing the proof with a digest would change what can be verified from the transaction alone.

## Reproduction

Run Node 20 or newer with the accompanying dependency-free module.

    node oracle-budget.mjs
    node oracle-budget.mjs 8192 2 6 369
    node oracle-budget.mjs 8192 2 7 369

The first command runs assertions and prints the table. The last command returns exit code 1 for the expected overflow. The module exports budget() for build checks.

## Validation plan and limits

These are calculated wire lengths. The accompanying tests check arithmetic and boundary behavior. They do not independently validate a client implementation. No v2 transaction has been submitted. The Groth16 proof system is classical. A post-quantum transaction signature alone cannot give this workflow end-to-end post-quantum security.

For independent validation, pin a compatible client revision, serialize the same layouts using synthetic keys and compare every byte count. Record client revision, enabled features, transaction acceptance, fees and compute units separately. Include a sponsor-paid transfer, an oracle update and a vault withdrawal. Publish discrepancies and failed cases. A single unexplained length discrepancy should block a compatibility claim for that profile.

**Question for implementers** — Which transaction layouts must remain atomic when the fee payer and authority migrate independently, and which should become shared regression fixtures?
