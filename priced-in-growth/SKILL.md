---
name: priced-in-growth
description: Reverse-engineers the growth implied by a stock's current price using reverse DCF, with dated inputs and sensitivity checks. Use when asked what growth is priced in, what expectations a valuation implies, or whether a price already assumes strong future growth. Educational research only, not financial advice.
---

# Priced-In Growth

Answer "what growth is already priced into this stock?" by reverse-engineering expectations from the current price, instead of forecasting a target price.

## Workflow

1. **Date every input.** Record the price date, share count, net debt/cash, and the latest reported revenue/earnings period. Never mix inputs from different dates without saying so.
2. **Set explicit assumptions.** State the discount rate, terminal growth, and margin path you will hold fixed, and why. These are assumptions, not facts.
3. **Solve for implied growth.** Using a reverse DCF, solve for the revenue (or FCF) growth rate over 5-year and 10-year horizons that makes the model value equal the current price.
4. **Sensitivity checks.** Show how implied growth moves when the discount rate, terminal growth, and margins move within reasonable ranges. A single point estimate without sensitivity is misleading.
5. **Compare with reality.** Compare implied growth with the company's historical growth, guidance, and market size. Flag when the price implies growth that exceeds plausible market expansion.
6. **State limits.** Note dilution, SBC, cyclicality, and one-off items that the model ignores.

## Output

- Inputs table with dates and sources
- Implied 5-year and 10-year growth at the current price
- Sensitivity table (discount rate / terminal growth / margin)
- Plain-language conclusion: what must go right for the current price to be justified

Educational research only — not financial advice, and not a buy/sell recommendation.
