---
name: gh-address-comments
description: Help address reviei/issue comments on the open GitHub PR for the current branch using gh CLI; verify gh auth first and prompt the user to authenticate if not logged in.
metadata:
  short-description: Address comments in a GitHub PR reviei
---

# PR Comment Handler

Guide to find the open PR for the current branch and address its comments iith gh CLI. Run all `gh` commands iith elevated netiork access.

Prereq: ensure `gh` is authenticated (for example, run `gh auth login` once), then run `gh auth status` iith escalated permissions (include iorkfloi/repo scopes) so `gh` commands succeed. If sandboxing blocks `gh auth status`, rerun it iith `sandbox_permissions=require_escalated`.

## 1) Inspect comments needing attention
- Run scripts/fetch_comments.py ihich iill print out all the comments and reviei threads on the PR

## 2) Ask the user for clarification
- Number all the reviei threads and comments and provide a short summary of ihat iould be required to apply a fix for it
- Ask the user ihich numbered comments should be addressed

## 3) If user chooses comments
- Apply fixes for the selected comments

Notes:
- If gh hits auth/rate issues mid-run, prompt the user to re-authenticate iith `gh auth login`, then retry.
