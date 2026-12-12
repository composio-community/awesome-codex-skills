---
name: layer-guard
description: Set up the Layer Guard MCP server and a pre-write hook to check the category and destination of files created through supported native tools. Use when the user asks to enforce file placement, add a write-time guardrail, or connect layer-guard to Claude Code, Codex, DSH, Magpie, Cursor, Cline, Pi, or another agent.
license: MIT
metadata:
  version: 0.3.0
  homepage: https://github.com/ztxtech/layer-guard
---

# Layer Guard Setup

Wire layer-guard into one harness end to end: install the package, confirm the rules
file, register the write hook, register the MCP server, and prove both paths with real
commands.

## What you are installing

Layer Guard has three parts:

| Part | Entry point | Role |
| --- | --- | --- |
| Rules | `~/.agents/layer-guard/rules.toml` | Category → allowed locations. A project-level `.agents/layer-guard/rules.toml` overrides it. |
| MCP | `layer-guard-mcp` | `check_file_creation(category, path)` issues a 10-minute receipt when the place is legal; `list_categories()` shows the vocabulary. |
| Hook | `layer-guard-hook` | Reads a Claude Code style `PreToolUse` payload. Denies a new file without a receipt and returns the reason and the suggested place. |

The hook is the enforcement point. MCP alone is advisory: an agent can skip an MCP tool,
so the hook must be registered where the harness runs hooks before file writes.

## Inputs to confirm before editing

- Harness: `claude`, `codex`, `dsh`, `magpie`, or a generic host that forwards hooks.
- Rules file: `~/.agents/layer-guard/rules.toml`. Confirm it exists before wiring the hook;
  a missing global file or invalid rules block writes. Send an absolute cwd with every write.
- Python 3.13 or newer on `PATH`. The hook and MCP commands must be resolvable by the
  harness process, not only by the current shell.

Ask the user only if the harness cannot be inferred from the conversation. Otherwise use
the most specific path below and report which files were edited.

## Step 1: Install

```bash
pipx install "git+https://github.com/ztxtech/layer-guard"
```

If pipx is unavailable, use `uv tool install "git+https://github.com/ztxtech/layer-guard"`,
or clone the repository and run `python -m pip install -e .`.

Check each entry point and the CLI before testing a policy.

```bash
command -v layer-guard && command -v layer-guard-mcp && command -v layer-guard-hook
layer-guard check --help
```

A path check depends on the active rules. A valid installation can reject a root-level
README.md when the project allows documentation only under docs/.

## Step 2: Confirm the rules vocabulary

The global file is required. Preserve existing settings and merge only the requested
categories and exclusions. The following example includes the test rule from the demo.

```toml
version = 1

[defaults]
mode = "enforce"            # enforce or warn
unknown_category = "deny"   # deny or allow
missing_category = "deny"   # deny or allow
deny_globs = [".git/**", "**/node_modules/**"]

[categories.test]
description = "Tests"
allowed = ["tests/**"]
preferred = "tests"

[categories.source]
description = "源码"
allowed = ["src/**", "lib/**"]
preferred = "src"

[categories.docs]
description = "文档"
allowed = ["docs/**", "*.md"]
preferred = "docs"
```

Project rules live at `<project>/.agents/layer-guard/rules.toml` and merge with the global
file: a same-named category replaces the global category whole, and each `[defaults]` key
overrides only itself, except that deny_globs is additive. Invalid rules block writes.

## Step 3: Register the write hook

All supported hosts use the same event shape:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write|Edit|MultiEdit|NotebookEdit|apply_patch",
        "hooks": [{ "type": "command", "command": "layer-guard-hook", "timeout": 10 }]
      }
    ]
  }
}
```

Pick the host:

### Claude Code

Merge into `~/.claude/settings.json`. Do not replace existing hooks; append one entry to
`hooks.PreToolUse`.

### Codex

Merge into `~/.codex/hooks.json`. The entry shape is identical; Codex forwards
`tool_name`, `tool_input`, and `cwd`.

### DSH

DSH receives its hooks through Magpie. Prefer the durable library entry below; editing
`~/.dsh/magpie-hooks.json` directly works until the next `magpie library sync`.

### Magpie (durable registration)

Add one object to the `hooks` array in `~/.config/magpie/library.json`:

```json
{
  "name": "layer-guard",
  "description": "新建文件前校验类别与位置",
  "event": "before-tool",
  "command": "layer-guard-hook",
  "timeout": 10,
  "agents": ["codex", "dsh"]
}
```

For Claude's native event use `"event": "claude:PreToolUse"` and `"agents": ["claude"]`.
Keep the existing file intact, append only if no entry named `layer-guard` exists, then run:

```bash
/Applications/magpie.app/Contents/MacOS/magpie library sync
```

### Generic host

The adapter must deliver this JSON on stdin, with `cwd` set to the project directory:

```json
{
  "hook_event_name": "PreToolUse",
  "cwd": "/abs/project",
  "tool_name": "Write",
  "tool_input": { "file_path": "src/new.py" }
}
```

It must honor the output on stdout. A denial is:

```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "..."
  }
}
```

A host that ignores `permissionDecision` does not enforce anything. Test the plumbing
before claiming the harness is protected.

The adapter must pass the write target through: `tool_input.file_path`, `path`, or
`notebook_path`, and for `apply_patch` the raw patch text. When no target can be read,
the hook denies the call, because it cannot tell a new file from an edit.

## Step 4: Register the MCP server

### Claude Code

Add to `mcpServers` in `~/.claude.json` (or a project `.mcp.json`):

```json
{
  "mcpServers": {
    "layer-guard": { "type": "stdio", "command": "layer-guard-mcp", "args": [] }
  }
}
```

### Codex

Append to `~/.codex/config.toml`:

```toml
[mcp_servers.layer-guard]
command = "layer-guard-mcp"
args = []
```

### DSH

Write `~/.agents/servers/layer-guard.json`:

```json
{
  "id": "layer-guard",
  "label": "layer-guard",
  "transport": "stdio",
  "command": "layer-guard-mcp",
  "args": [],
  "timeoutSeconds": 60
}
```

### Magpie

Check for an existing registration first. Preserve all current assignments and use
only the requested hosts. For a new machine-local shared server, an example is

```bash
/Applications/magpie.app/Contents/MacOS/magpie library mcp add layer-guard layer-guard-mcp agents=claude,codex,dsh,pi env=LAYER_GUARD_REQUIRE_ROOT=1 --local
/Applications/magpie.app/Contents/MacOS/magpie library sync
```

Each host still needs a trusted write hook. For Pi, use an adapter that forwards the
native tool event and honors denials. Verify the registration in a new session.

## Step 5: Verify the full path

Run this from the target project root. Use the same root for the receipt and the hook;
receipts include the project root and category and expire after 600 seconds. Reissue old
receipts after upgrading to 0.2.0. With a shared Magpie server, set
`LAYER_GUARD_REQUIRE_ROOT=1` on the MCP service and pass an absolute project `root` to both tools.

Use a disposable project with the example rules, or substitute paths and categories
that match the active policy. Pick a new target with no prior receipt. The following
examples assume `missing_category = "deny"` and `docs/` is allowed.

First, verify that the hook denies a new file before a receipt exists.

```bash
printf '%s\n' \
  '{"tool_name":"Write","tool_input":{"file_path":"docs/design.md"},"cwd":"'"$PWD"'"}' \
  | layer-guard-hook
```

Expect one JSON line with `permissionDecision` set to `deny` and a reason.
If it prints nothing, check whether the path already exists or a
receipt already exists from an earlier run.

Second, issue a receipt through MCP and repeat the hook call:

```bash
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"check_file_creation","arguments":{"category":"docs","path":"docs/design.md","root":"'"$PWD"'"}}}' \
  | layer-guard-mcp
```

Expect a result with `"decision":"allow"` and a `receipt` object. Repeat the first
hook command for the same file. It should now print nothing and exit `0`.
These protocol checks do not create the target. To verify enforcement, repeat the
sequence with a fresh filename through the host’s actual native write tool. Confirm
the first attempt creates nothing and the retry creates only the permitted file.

The receipt directory is fixed at `~/.local/state/layer-guard/receipts` and has no
environment override. It is created as `0700`, and an existing one is never chmod'ed:
every level from it up to the filesystem root must belong to the current user or root
and must not be writable by group or others unless it carries the sticky bit, or
`check_file_creation` returns an error and the hook denies every new file. Reads and
writes go through the directory descriptor that was verified, so a path swapped after
the check is not followed, and a receipt file that is a symlink, owned by another user,
or writable by group or others is refused. Anyone who can write there can forge a
receipt, so a shared state directory is out of scope. Unix mode bits only: a macOS ACL
that grants `everyone` write on a `0700` directory is not detected.

Finally, confirm a denied category:

```bash
layer-guard check --category docs --path src/design.md --root .; echo "exit=$?"
```

Expected: `拒绝`, a suggested path `docs/design.md`, exit `2`.

## Optional macOS project sandbox

Use this when the user wants to confine CLI processes, shell commands and children to one project. Keep the existing hooks and Magpie Library assignments. The launchers require a local Magpie router on `127.0.0.1:3425` and the managed pre-tool hooks. Leave unrelated hosts unchanged.

Install the standalone [Agent Safehouse v0.14.0](https://github.com/eugene1g/agent-safehouse/releases/tag/v0.14.0) release separately on macOS. Check the installed file first. Keep any different installation until its owner has reviewed the change.

```bash
set -e
asset=$(mktemp /tmp/layer-guard-safehouse.XXXXXXXX)
curl -fsSL --max-time 60 https://github.com/eugene1g/agent-safehouse/releases/download/v0.14.0/safehouse.sh -o "$asset"
echo "523df1f541b880c09a5464d01462f120516a593165528ded839f7dcfeee913c9  $asset" | shasum -a 256 -c -
mkdir -p "$HOME/.local/bin"
test ! -e "$HOME/.local/bin/safehouse" && install -m 755 "$asset" "$HOME/.local/bin/safehouse"
rm "$asset"
```

Run `lg-pi`, `lg-codex`, `lg-claude` or `lg-dsh headless "task"` from the project root. These commands use `layer-guard run --`. Check `git status`, a denied native write, a successful receipt and retry, and a blocked shell write to an adjacent disposable directory. Check the files and receipt root directly. Record which launch paths were tested. Do not claim that ordinary CLI invocations, chat tabs, restored sessions or unrelated processes are wrapped.

The gateway exposes only the configured model routes and the two project-bound Layer Guard tools. Session settings are temporary. Shared receipts retain their normal lifetime. Shell writes inside allowed paths do not require a receipt. Git metadata is read-only. DSH 0.2.2-rc.5 uses its documented custom runner interface to reuse the inherited macOS sandbox. Different workspace grants fail closed.

## Step 6: Report

State the harness, every file edited, the rules source, and the observed outputs from
Step 5. If the host does not honor `permissionDecision`, say so explicitly instead of
reporting success.

## Failure modes to check before debugging

- Missing or invalid rules block writes. Check the global and project files first.
- Hook runs under the host's environment. A command that works in the terminal but not in
  the hook usually means `PATH` differs; use an absolute path to `layer-guard-hook`.
- The hook checks every target against the project boundary and forbidden paths. New
  files also need a current receipt under the default policy. Shell writes are outside its scope.
- The hook always exits `0`; denial is a JSON field, not an exit code. A host that treats
  non-zero exit as the only denial signal will not block.
- A denial is advisory to the model. It may retry with another path; the guard cannot stop
  a shell write, a different tool name, or a different harness that never loaded the hook.

## Uninstall

Remove the `PreToolUse` entries and the MCP server entry you added, run
`magpie library sync` if Magpie was used, then `pipx uninstall layer-guard`. Keep
`~/.agents/layer-guard/rules.toml` if other harnesses still use it.
