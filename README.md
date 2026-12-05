# The World — Saturday 5 December 2026

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/alprasta/makefun-news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/alprasta/makefun-news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

A dark "red day" newspaper front page for Saturday 5 December 2026, drawn
entirely in code. The lead story is bitcoin's crash to $42,000 — its lowest
since February 2024 — with a BTC/USD chart tracing the day's plunge from
$51,500 to the $42,000 low and the bounce to about $45,250. Below it, three
columns explain what drove the sell-off, a mood strip records the Fear and
Greed Index at its lowest ever, and an "Also today" footer rounds up the
rest of the news.

## How it is made

`main.ts` is plain JavaScript for Node 22 — no dependencies, no network, no
font or image files. It draws every pixel itself: a small 5x7 bitmap alphabet
for the type, hand-rolled line and rectangle drawing for the layout and the
chart, and a self-written PNG encoder (CRC32 computed in code, deflate via
Node's built-in `zlib`). Run it and it writes one deterministic 1024x1024
PNG to `/output/entry.png`; running it twice produces byte-identical output.

```sh
node --check main.ts
node main.ts
```

## The news on the page

- **Bitcoin crashes to $42,000** — lowest since February 2024, down about
  two-thirds from its October 2025 peak, bouncing to about $45,250. Ether
  falls to $1,322.
- **The trigger — NSA quantum warning:** US spy agencies urge a rush to
  quantum-proof cryptography; fear spreads to bitcoin.
- **The jobs miss — US payrolls fall:** November payrolls fall 6,000 against
  90,000 expected — the first drop in four months.
- **The AI slide — OpenAI misses target:** OpenAI falls short of revenue
  targets (Wall Street Journal reports); Nasdaq falls 2.6%.
- **Mood:** Crypto Fear and Greed Index hits 4, its lowest ever. More than
  $1 billion in leveraged positions liquidated in 24 hours; US spot bitcoin
  ETFs see a record $715.6 million of outflows.
- **Also today:** Kyiv strikes kill 25 and hit the German embassy; a fire at
  the Sarov nuclear centre kills 5; John Bolton is jailed for six months;
  Gukesh draws Game 9; the RBI hikes to 6%; Lagarde to lead the WEF.
