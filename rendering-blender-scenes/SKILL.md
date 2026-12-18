---
name: rendering-blender-scenes
description: >-
  Render a Blender .blend scene with Cycles on a remote GPU through the
  BlenderAPI MCP server: hash and upload the file, preflight the render spec,
  get a quote with a hard spend cap, submit, poll, and verify the SHA-256 of
  the output. Use when the user asks to render a .blend file, a frame range,
  or a turntable without a local GPU or Blender install. Not for modeling,
  scene editing, or driving a local Blender session.
---

# Rendering Blender Scenes (BlenderAPI MCP)

Renders `.blend` files with Cycles (or EEVEE) on cloud NVIDIA GPUs over a remote
Streamable HTTP MCP server. Every paid call is quoted first and capped, so the
agent never spends more than the cap the user approved.

## Setup

Add the server to `~/.codex/config.toml` and export an API key from
[blenderapi.com/mcp](https://blenderapi.com/mcp) as `BLENDERAPI_KEY`:

```toml
[mcp_servers.blenderapi]
url = "https://blenderapi.com/mcp"
bearer_token_env_var = "BLENDERAPI_KEY"
```

Renders draw on prepaid credit ($5 minimum). Preflight and quotes are free.

## Workflow

1. **Check the account.** Call `blenderapi_describe` for supported Blender
   versions, pricing and the deposit status. If there is no deposit, call
   `blenderapi_checkout` and give the user the URL. Never pay on their behalf.
2. **Hash and upload.** Run `shasum -a 256 scene.blend` (or `sha256sum`), then
   call `blenderapi_upload_url` with the filename and hex digest and `PUT` the
   file to the returned URL. Files over 50 MiB need the multipart upload API.
3. **Build the spec.** `input_manifest_hash` is `sha256:<hex>`. Read
   `blender_version`, `engine`, `resolution`, `samples` and the frame range from
   the scene; do not guess them. Limits: 1 to 60 frames, up to 3840x2160,
   up to 4096 samples. `mode` is `fast` (now) or `batch` (24 h, 40% off).
4. **Preflight.** Call `blenderapi_preflight` with the spec and the signed scene
   URL. Fix every reported problem before going further.
5. **Quote.** Call `blenderapi_estimate`. Show the user the quote and the cap in
   dollars and wait for a yes. Quotes expire after 15 minutes.
6. **Render.** Call `blenderapi_render` with `confirm: true`, the `quote_id`,
   `budget_cap` (`{"currency": "USD", "cents": N}`), the same spec, and a fresh
   `idempotency_key` so a retry cannot double-charge.
7. **Poll and verify.** Poll `blenderapi_render_status` until the run settles,
   then call `blenderapi_render_result`, download the PNG (one frame) or ZIP
   (a range), and compare its SHA-256 with `output_sha256` in the result.

## Final check

```bash
shasum -a 256 output.png   # must equal output_sha256 from blenderapi_render_result
```

Report the run ID, the settled charge, and the output path to the user.

## Gotchas

- **Pink or missing textures**: images are linked from paths on the user's
  machine. Run `File > External Data > Pack Resources` and save before hashing.
- **Hash mismatch on upload**: the file was saved after hashing. Hash the exact
  bytes you upload.
- **Expired quote**: more than 15 minutes passed. Estimate again; do not reuse
  an old `quote_id`.
- **Python-driven scenes render wrong**: scripts and Python drivers do not run
  on the render workers. Bake drivers and simulations before uploading.
- **Cost surprise on long ranges**: cost scales with pixels x samples x frames.
  Quote a single frame first, then the full range.
