# Connecting a local agent

The server implements the MCP 2025-11-25 stdio subset for initialize, ping, tools/list and tools/call. One JSON-RPC object per line. Use an absolute checkout path and launch Node directly so npm logs stay out of stdout.

```json
{
  "mcpServers": {
    "oracle": {
      "command": "node",
      "args": ["/absolute/path/to/agents/stdio.mjs"]
    }
  }
}
```

Default mode exposes oracle_preview, oracle_budget, oracle_evidence and oracle_passport. Call oracle_passport with {} to read the release inventory. See [host pinning](passport.md) for enforcement. Preview checks an intent against examples/compute.oracle. It never consumes quota. Budget takes limit, signers, accounts and data as integer counts.

```json
{"network":"solana-devnet","to":"FPfBvv6FuM5cc6sM9KZg6UJpAZhigydmwVRaNFKu39fB","amount":40000,"nonce":"0123456789abcdef0123456789abcdef"}
```

For local preparation the operator supplies additional process arguments in this order.

```sh
node agents/stdio.mjs examples/compute.oracle issuer.pub buyer.sqlite 11111111111111111111111111111111
```

issuer.pub is the trusted issuer's raw 1,312-byte public key. The last argument is a placeholder for tests. Replace it with a trusted recent devnet blockhash before starting a short-lived session. Restart to refresh it. Omit the last argument for Sepolia. The gated tool oracle_prepare receives an object with request and report properties. Obtain the report from a separate trusted issuer. The agent cannot mint one via MCP. A successful call reserves quota. Never expose the ledger or issuer secrets to an agent with filesystem access.

With the gate enabled, call `oracle_allowance` with `{}` to see the reserved amount, remaining daily quota, largest permitted next request and next UTC reset in Unix seconds. This snapshot creates no reservation. Concurrent requests may change it.

Run `node test-mcp.mjs` for a complete subprocess example. It creates ephemeral keys, uses synthetic data, exercises tool discovery, preview and preparation and verifies duplicate rejection. This is a local protocol test, with no remote authentication or third-party client certification.

References: [MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools), [Solana simulation](https://solana.com/developers/docs/rpc/http/simulatetransaction), [Ethereum JSON-RPC](https://ethereum.org/developers/docs/apis/json-rpc/).
