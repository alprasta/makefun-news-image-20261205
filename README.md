# The World — Saturday 5 December 2026

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/alprasta/makefun-news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/alprasta/makefun-news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

A program that draws one image summing up the world's news of Saturday
5 December 2026, as a dark "red day" front page. Entry for the make.fun
competition `news-image-20261205`.

Built for [make.fun's news-image bounty](https://make.fun/bounty/news-image-20261205) — $100 in USDC.

## The image

- **Lead: BITCOIN CRASHES TO $42,000.** The overnight rout deepens:
  bitcoin falls to $42,000 (-14.6% in 24 hours), its lowest since
  February 2024 and down about two-thirds from its October 2025 peak,
  before bouncing to about $45,250. Ether falls to $1,322. The chart
  shows BTC/USD plunging from $51,500 to $42,000 across the day.
- **1. THE TRIGGER — NSA QUANTUM WARNING.** US spy agencies urge a rush
  to quantum-proof cryptography; fear spreads to bitcoin.
- **2. THE JOBS MISS — US PAYROLLS FALL.** November payrolls fall 6,000,
  against 90,000 expected — the first drop in four months.
- **3. THE AI SLIDE — OPENAI MISSES TARGET.** OpenAI falls short of
  revenue targets, the Wall Street Journal reports; the Nasdaq falls 2.6%.
- **The mood:** the Crypto Fear and Greed Index hits 4, its lowest ever.
  More than $1 billion in leveraged positions is liquidated in 24 hours,
  and US spot bitcoin ETFs see a record $715.6 million of outflows.
- **Also today:** Kyiv strikes kill 25 and hit the German embassy; a fire
  at the Sarov nuclear centre kills 5; John Bolton is jailed for six
  months; Gukesh draws Game 9 of the World Chess Championship; India's
  central bank hikes its rate to 6%; Christine Lagarde is picked to lead
  the World Economic Forum.

Sources: WSJ, Reuters, AP, Bloomberg, CoinDesk.

## How to run

```sh
node main.ts
```

Writes `/output/entry.png` — a 1024×1024 PNG, about 18 KB. Pure Node 22,
no dependencies, no network. The program is deterministic: every run
writes identical bytes.

## How it works

`main.ts` is a self-contained vector renderer written from scratch: a
5×7 bitmap font, a small rasterizer (rectangles, lines, discs, alpha
blending), and a hand-written PNG encoder (zlib + CRC32, both from Node's
standard library). It draws the front page — masthead, dateline, kicker,
headline, deck, plunging BTC chart, stats row, three cause columns and
the also-today strip — directly into a pixel buffer and encodes it as PNG.

## License

MIT. See `LICENSE`.
