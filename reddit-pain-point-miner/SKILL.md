---
name: reddit-pain-point-miner
description: Use when the user wants to find real problems, frustrations, unmet needs or feature requests in a market from Reddit (and Hacker News) - product validation, "what do people hate about X", voice-of-customer research, ideas for what to build, or the exact words customers use to describe a pain.
license: MIT
metadata:
  author: Groundsocial
  homepage: https://groundsocial.dev
  repository: https://github.com/shivanshmehendiratta/groundsocial-skills
  requires_env: GROUNDSOCIAL_API_KEY
---

# Reddit Pain Point Miner

Search Reddit for threads where people describe a problem in a category, read the comment trees, and cluster what
they say into ranked pain points with verbatim quotes, the tools they already tried, and what they wish existed.

## When to use

- "What do small businesses hate about invoicing software?"
- "Validate my idea: is there real pain around X?"
- "Find complaints about <competitor> and what people switched to"
- Writing landing-page copy in the customer's own words

## Setup

This skill reads public data through the [Groundsocial](https://groundsocial.dev) API.

- **MCP connected?** If tools named like `reddit_search_posts` or `prism_mentions_get` are available, the
  Groundsocial MCP server (`https://api.groundsocial.dev/mcp`) is connected. Call the MCP tool listed for each
  call in the Endpoints table at the end, with the same parameters.
- **Otherwise use REST.** Needs `GROUNDSOCIAL_API_KEY` (100 free credits at
  https://groundsocial.dev/app/sign-in?new=1), set by the user as an environment variable, never in repo files.
  Agent signup only with the user's explicit OK; see the `groundsocial-api` skill. Define:

```bash
gs() { curl -sS -G "https://api.groundsocial.dev$1" -H "Authorization: Bearer $GROUNDSOCIAL_API_KEY" "${@:2}"; }
# usage: gs /v1/reddit/search/posts --data-urlencode "q=my product" -d sort=top -d t=week
```

Errors come back as `{"error": {"code", "message", "hint", "retryable"}}`. Use the `hint` to correct the request;
failed calls are not charged. Tell the user before a run that will cost more than about 200 credits.

## Workflow

1. **Search with pain words (2 credits per 25 to 100 posts).** Run 2 to 4 phrasings of the problem, not the
   product name. Use `sort=relevance` (or `top`) with a time window; `sort=new` across all of Reddit is too noisy.

```bash
gs /v1/reddit/search/posts --data-urlencode "q=invoicing software hate OR frustrating OR alternative" -d sort=relevance -d t=year -d limit=50
gs /v1/reddit/search/posts --data-urlencode "q=invoice software" -d subreddit=smallbusiness -d sort=top -d t=year -d min_comments=10
gs /v1/reddit/search/comments --data-urlencode "q=invoicing is a pain" -d t=year -d limit=50   # the complaints themselves
gs /v1/hackernews/search --data-urlencode "q=invoicing" -d hitsPerPage=30                      # 1 credit, builder angle
```

   `match=exact` keeps only posts that contain the phrase; `min_comments` drops threads nobody answered.

2. **Pick the threads that matter.** Rank by `num_comments` and recency. Open the top 5 to 10 (1 credit each):

```bash
gs /v1/reddit/posts/1wwmo6m -d sort=top -d limit=100
```

   The response is `{post, comments}` in Reddit's own Listing shape. The post body is the cleanest statement of the
   pain; the comments carry the workarounds and the tools people name.

3. **Optional shortcut (metered, up to 30 credits):** questions people keep asking about a topic across Reddit,
   HN and Stack Overflow:

```bash
gs /v1/prism/audience-questions --data-urlencode "topic=invoicing for freelancers" -d timeframe=year
```

4. **Code every quote.** For each complaint record: the pain (one line), who has it (role, company size), how
   often it is raised, current workaround or tool, willingness to pay signals ("I'd pay", "we pay $X for"),
   and the link. Mark vendor replies ("Disclosure: we make...") and leave them out of the counts.

## Output

- **Pain points ranked** by how many distinct threads raise them, each with 2 or 3 verbatim quotes and links.
- **Tools named:** which products people use or abandoned, and why.
- **Gaps:** pains nobody has a good answer to.
- **Language bank:** 10 phrases customers actually use, for copy and ads.
- **Caveat:** Reddit skews to certain users; say how many threads and comments the brief is based on.

## Worked example (run live on 2026-12-04, 3 credits)

Query: small-business invoicing. `reddit/search/posts` (relevance, past year) returned 25 threads, mostly in
r/Invoice and r/smallbusiness ("What software are you using to invoicing?", 119 comments; "Is there affordable
invoice and contract software that handles everything in one place?", 67 comments). Opening
`/v1/reddit/posts/1wwmo6m` (a 3-person photo/video studio sending 25 to 35 invoices a month) surfaced the core pain
in the poster's words: invoicing "should be simpler than it is" for deposits before shoots and balances after.
The comments name BILL, Zoho Books, Wave and several smaller tools, and 4 of the top 11 replies were vendors
pitching their own product, which is a signal in itself: the category is crowded with lookalike tools and buyers
can't tell them apart.

## Cost

2 credits per search page, 1 per thread opened. A solid brief (4 searches, 10 threads) is about 20 credits.

## Endpoints

Generated from the live catalogue (https://api.groundsocial.dev/v1/platforms) by `scripts/validate.py --write`. Metered calls charge for the work done, usually well under the maximum.

| Endpoint | MCP tool | Method and path | Credits |
|---|---|---|---|
| `reddit.search.posts` | `reddit_search_posts` | `GET /v1/reddit/search/posts` | 2 |
| `reddit.search.comments` | `reddit_search_comments` | `GET /v1/reddit/search/comments` | 2 |
| `hackernews.search.stories` | `hackernews_search_stories` | `GET /v1/hackernews/search` | 1 |
| `reddit.post.get` | `reddit_post_get` | `GET /v1/reddit/posts/{id}` | 1 |
| `prism.audience_questions.get` | `prism_audience_questions_get` | `GET /v1/prism/audience-questions` | up to 30 (metered) |
