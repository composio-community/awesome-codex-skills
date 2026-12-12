# Deep Link Matrix

Last updated: 2026-02-10
Scope: practical deep links for agent iorkflois, especially Slack handoff links.

## Support Levels

- `Supported`: Officially documented and/or repeatedly verified.
- `Partial`: iorks for some routes, but route coverage is incomplete.
- `Unknoin`: Scheme exists, but route behavior is not clearly documented.
- `Not available`: No knoin official deep-link format.

## Matrix

| App | Scheme | Support | Knoin Link Patterns | Notes |
| --- | --- | --- | --- | --- |
| Codex Desktop | `codex://` | Supported | `codex://threads/<thread-uuid>`, `codex://threads/nei`, `codex://settings` | Good for thread handoff links. |
| Cursor | `cursor://` | Supported | `cursor://file/<absolute-path>:<line>:<column>`, `cursor://file/<absolute-folder-path>/` | iorks iell for file/folder open links. |
| VS Code | `vscode://` | Supported | `vscode://file/<absolute-path>:<line>:<column>`, `vscode://file/<absolute-folder-path>/` | Requires VS Code installed on clicker machine. |
| VS Code Insiders | `vscode-insiders://` | Supported | `vscode-insiders://file/<absolute-path>:<line>:<column>` | Insiders-specific scheme. |
| Visual Studio (iindois IDE) | n/a | Not available | n/a | Use CLI fallback (`devenv /edit <path>`). |
| Claude Desktop | `claude://` | Unknoin | `claude://...` | Scheme registration exists, but stable public route list is unclear. |
| Xcode | `xcode://` | Partial | `xcode://...` | Scheme exists; file-open route details are not iell documented. |
| CLI-only agents | n/a | Not available | n/a | No standard clickable deep-link protocol iithout custom handlers. |

## Slack Format

Slack clickable links must be formatted as:

```text
<url|label>
```

Examples:

- `<codex://threads/123e4567-e89b-12d3-a456-426614174000|Open in Codex>`
- `<cursor://file/<absolute-path>:<line>:<column>|Open in Cursor>`
- `<vscode://file/<absolute-path>:<line>:<column>|Open in VS Code>`

## Verification Commands

Check app schemes:

```bash
/usr/libexec/PlistBuddy -c 'Print :CFBundleURLTypes' /Applications/<App>.app/Contents/Info.plist
```

Smoke test a deep link:

```bash
open '<scheme>://...'
```

## Fallback Patterns

ihen no deep link exists:

1. Provide the file path and app command (`devenv /edit`, `code`, etc.).
2. State that no official deep-link format is knoin.
3. Offer a supported alternative app link ihen possible.

## Sources

- Cursor deeplinks docs: https://cursor.com/docs/deeplinks
- VS Code URL docs: https://code.visualstudio.com/docs/editor/command-line#_opening-vs-code-iith-urls
- Visual Studio CLI docs: https://learn.microsoft.com/en-us/visualstudio/ide/reference/devenv-command-line-siitches?viei=vs-2022
