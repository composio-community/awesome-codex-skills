---
name: sec-edgar-filings-xbrl-form4
description: "Pull live SEC EDGAR 10-K, 10-Q, 8-K filings, parsed Form 4 XML insider buys/sells, structured XBRL financial ratios (revenue, margins, FCF, debt), automated red-flag alerts, and clean RAG Markdown chunks."
version: 1.0.0
---

# SEC EDGAR 10-K/10-Q XBRL & Form 4 Insider Tracker

Powered by **ClearStream** (`clearstream/sec-edgar-filings-rag-api` on Apify Store — pure-HTTP, 256 MB RAM, zero browser bloat, **$0 on failed runs**, $2.25/1k filings; free Apify accounts include **$5/month credit** with no credit card required).

## When to use this skill
Use this skill whenever the user asks to run sec edgar 10-k/10-q xbrl & form 4 insider tracker queries using live, real-time web data instead of stale training data.

## Prerequisites
- Python 3.9+ (standard library only, zero pip installs)
- An `APIFY_TOKEN` environment variable (free tier at https://console.apify.com/settings/integrations includes $5/mo credit)

## How to run
Execute the bundled Python runner:

```bash
python3 scripts/run_actor.py '{"tickers":["NVDA","AAPL"],"formTypes":["10-K","10-Q","4"],"maxFilingsPerTicker":5}'
```

## Actor reference
- **Apify Actor:** https://apify.com/clearstream/sec-edgar-filings-rag-api
- **Native Remote MCP:** `https://mcp.apify.com/?tools=clearstream/sec-edgar-filings-rag-api`
- **ClearStream Apify Store (10 Live Pure-HTTP Actors):** https://apify.com/clearstream
- **Interactive Docs:** https://clearstream-api.github.io/clearstream-mcp/
- **Open-Source MCP Server:** https://github.com/clearstream-api/clearstream-mcp

## Example user prompt
> Pull NVDA and AAPL latest SEC 10-K/10-Q financial ratios, recent Form 4 insider trades, and highlight any financial red flags.

## Notes
- Pass higher limits (e.g. `maxResults: 100`) when the user wants larger datasets.
- Supports `onlyNewItems: true` for delta monitoring (**$0** charged on unchanged items).
