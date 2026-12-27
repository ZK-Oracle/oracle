#!/usr/bin/env bash
set -eu
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
for policy in reserve band; do
  node src/cli.mjs compile examples/$policy.zko > "$d/$policy.circom"
  for level in 1 2; do
    echo "$policy O$level"
    node_modules/.bin/circom2 "$d/$policy.circom" -l node_modules --r1cs --O$level -o "$d"
    wc -c < "$d/$policy.r1cs"
  done
done
