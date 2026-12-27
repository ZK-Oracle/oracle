#!/usr/bin/env bash
set -eu
export PATH="$PWD/node_modules/.bin:$PATH"
d=$(mktemp -d .build.XXXXXXXX)
trap 'rm -rf "$d"' EXIT
node --input-type=module - "$1" "$d" <<'JS'
import {compile} from './src/compiler.mjs';
import fs from 'node:fs';
const p=compile(fs.readFileSync(process.argv[2],'utf8'));
fs.writeFileSync(process.argv[3]+'/policy.circom',p.circuit);
fs.writeFileSync(process.argv[3]+'/program.id',p.digest);
JS
circom2 "$d/policy.circom" -l node_modules --r1cs --wasm --O2 -o "$d"
snarkjs powersoftau new bn128 11 "$d/a"
snarkjs powersoftau contribute "$d/a" "$d/b" -e="$(openssl rand -hex 48)"
snarkjs powersoftau prepare phase2 "$d/b" "$d/c"
snarkjs groth16 setup "$d/policy.r1cs" "$d/c" "$d/k"
snarkjs zkey contribute "$d/k" "$d/final.zkey" -e="$(openssl rand -hex 48)"
snarkjs zkey export verificationkey "$d/final.zkey" "$d/vk.json"
mkdir -p artifacts
cp "$d/policy_js/policy.wasm" "$d/final.zkey" "$d/vk.json" "$d/policy.circom" "$d/program.id" artifacts/
