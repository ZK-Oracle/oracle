# 002 · Verifiable Agent Execution Under Post-Quantum Transaction Constraints

ZKOracle Research · Oracle 0.4.0 · Experimental technical note

## Claim and scope

An agent asks for a transfer. A local verifier can test a private condition and reserve a limited amount before a wallet decides whether to sign. We study three distinct questions. Does a rule hold on hidden inputs? What does the abstract reservation transition guarantee? Which bytes actually reach the chain?

## Evidence chain

1. An issuer signs the report transcript with ML-DSA-44. The policy fingerprint commits to the destination, network, agent and limits. The gate checks freshness and issuer identity. The issuer remains trusted for the origin and time of readings.
2. A Groth16 proof connects a Boolean result and salted commitment to four hidden integers. Only the pinned ReserveCheck circuit is distributed with proving material. A valid false result is possible and must be denied. The predicate does not prove that the issuer observed a real market price.
3. In formal/Gate.lean, a successful transition of a natural-number model increments spent by the requested amount within the cap and per-call limit. The resulting state rejects an immediate repeat nonce. Revoked states reject all requests. These are single-step properties. SQLite isolation, clocks, numerical conversions, signatures, compiler equivalence and signer behavior remain outside the theorem.
4. SQLite checks revocation in the same write transaction as nonce consumption and quota reservation. A separate host can call gate.revoke() for that policy and ledger. Existing unsigned outputs remain usable. Replacing the ledger, issuing a new policy or using a different machine can create independent allowances. The wallet must independently decode and check the final request.

## Experiments

Run npm run compare. For each of three predicates, generate Circom with the Node compiler and compile with circom2 --O2. Enumerate the fourth Cartesian power of [0,94,95,99,100,109,110,1000000000]. Compare the first output of the generated witness calculator against the interpreter. Salt 17 is a test constant only. All 12,288 pairs agreed. The recorded milliseconds include both evaluators in a single run after compilation. Shared compiler logic and finite inputs limit inference. This experiment measures neither proof throughput nor on-chain CU. See results.json for artifact hashes and counts.

Run npm run devnet with network access. The original example payer returned InvalidAccountForFee at slot 537560284. A simulation with two public funded devnet fixture addresses returned success at slot 537560743, 150 CU for a 217-byte unsigned System Program transfer. The RPC replaced the blockhash and skipped signature checks. Account state can change. No private wallet keys, broadcast, program deployment or on-chain proof verification were involved.

## Byte accounting

The separate 607-byte v0 report frame leaves 625 bytes under 1,232. A 2,420-byte ML-DSA-44 signature alone exceeds that remainder. In one hypothetical alternative, two inline signers each add 3,734 bytes including key and tags. With 209 bytes of framing and 369 of data, the total is 8,046. A hypothetical 8,192-byte limit leaves 146 bytes. Byte fit implies neither acceptance nor adequate compute. The current SDK keeps issuer verification local. Groth16 and the wallet path have no end-to-end post-quantum guarantee.

## Open obligation

An agent needs evidence tying a specific theorem to a compiled program, its deployment and its upgrade authority. oracle_evidence exposes missing obligations as a local issue draft. No automatic filing or funding occurs. A next experiment should pin a specific program binary and compare valid and rejected instructions under LiteSVM before attempting devnet deployment.

References: https://github.com/aeyakovenko/percolator-lean · https://github.com/SrMessiSOL/rootbit · https://solana.com/developers/docs/rpc/http/simulatetransaction · https://csrc.nist.gov/pubs/fips/204/final
