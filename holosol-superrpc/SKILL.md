---
name: holosol-superrpc
description: Query multi-chain Solana and 13 EVM JSON-RPC endpoints, live cross-chain bridge quotes, verifiable DeFi arena states, and x402 v2 payment quotes via the Holosol SuperRPC MCP server with zero signup or API keys.
---

# Holosol SuperRPC MCP

Use this skill when you need multi-chain Solana or EVM RPC data, live bridge quotes across Solana and EVM chains, verifiable on-chain market states, or pay-per-call x402 v2 JSON-RPC sessions without creating an account or managing API keys.

## Prerequisites

Configure the hosted Streamable HTTP MCP server (registered in the Official MCP Registry as `xyz.holosol/superrpc`):

```json
{
  "mcpServers": {
    "holosol": {
      "url": "https://holosol.xyz/mcp"
    }
  }
}
```

No signup, credit card, or API key is required. Discovery, health/chain probes, bridge quotes, pricing, and arena read tools are free; paid metered JSON-RPC calls use HTTP 402 (x402 v2 USDC) or Zero-SDK `/x402/claim` session URLs.

## Available Tools

### Multi-Chain Discovery & RPC
- **holosol_chains**: List all 14 supported Solana and EVM chains with endpoints, CAIP-2 IDs, and uncapped methods.
- **holosol_rpc_call**: Execute free probe methods (`getHealth`, `getVersion`, `eth_chainId`) directly or retrieve a live x402 v2 payment quote for any paid RPC method.
- **holosol_quote**: Compute an exact live dynamic x402 v2 quote for any Solana or EVM JSON-RPC method and parameters.
- **holosol_pricing**: Retrieve real-time dynamic break-even pricing and per-method multipliers.
- **holosol_claim_session**: Verify a confirmed deposit across supported chains and mint a universal Zero-SDK `https://holosol.xyz/s/<token>` plain RPC URL.

### Cross-Chain Data & Market State
- **holosol_bridge_quote**: Compare live Relay.link and deBridge DLN cross-chain bridge quotes across Solana and 9 EVM chains with net output details.
- **holosol_arena_games**: Fetch live verifiable on-chain game states, composable combos, and asset-pair metrics.
- **holosol_arena_allocate**: Compute a deterministic multi-product fractional-Kelly capital allocation across currently playable markets.
- **holosol_read_x402_t22**: Read on-chain Solana Token-2022 x402 v2 terms for a mint pubkey.

### Fleet Telemetry
- **holosol_fleet_stats**: Retrieve live fleet telemetry and bare-metal status.
- **holosol_funnel**: Fetch live x402 conversion funnel stages and structured drop-off diagnostics.

## Usage Patterns

- **Discover supported chains and endpoints**: Call `holosol_chains` first to confirm CAIP-2 IDs and route templates (`https://holosol.xyz/rpc` for Solana, `https://holosol.xyz/evm/{chain}` for EVM).
- **Inspect RPC pricing before calling**: Call `holosol_quote` or `holosol_pricing` to see exact micro-USDC cost before submitting a paid RPC request.
- **Compare cross-chain bridges**: Call `holosol_bridge_quote` to inspect live net output across Solana and EVM routes.

## Notes

- Official MCP Registry IDs: `xyz.holosol/superrpc` (`https://holosol.xyz/mcp`) and `xyz.holosol/ftl-composer` (`https://ftl.holosol.xyz/mcp`).
- Discovery manifest: https://holosol.xyz/.well-known/x402.json
- Full docs: https://holosol.xyz/llms.txt
