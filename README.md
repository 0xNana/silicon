# Silicon

**Research Solana pools before following the volume.** Silicon helps traders and analysts decide which pools deserve a closer look by comparing trading volume with liquidity, buy share, and holder concentration.

[Explore the screenshots](#screenshots) · [See a real comparison](#a-real-pool-comparison) · [Run locally](#getting-started)

![Silicon demo showing the interactive 3D pool chart rotating beside the Proof Brief](docs/media/research-demo.gif)


## What you can do

| Workspace | What it provides |
| --- | --- |
| **Research** · `/app` | Explore a 3D chart where each point is a pool. Compare up to three pools and share a timestamped Proof Brief. |
| **Markets** · `/app/markets` | Browse New Pools, Trending (6h), and Hot (24h). Filter by age, liquidity, volume, GT Score, or top-ten holder concentration. Export the displayed rows as CSV. |
| **Token details** · `/app/token/[address]` | Look up a Solana token by mint address. Inspect price candles, top holders, holder distribution, and recent trades when available. |
| **Watchlist** · `/app/watchlist` | Star tokens and return to them from the same browser. |

### How to use the Proof Brief

1. Open **Research** and select a chart point or choose a pool from **Inspect pool**.
2. Select **Add to comparison** for each pool you want to evaluate. The brief compares up to three side by side.
3. Open **What to check** to see the figures and thresholds behind each flag. Missing figures appear as **Unavailable**.
4. Select **Share proof brief**. The link preserves the figures and each pool’s UTC feed-check time, so recipients see the same evidence after the feed refreshes.

### How to read the signals

| Signal | What it measures |
| --- | --- |
| **Liquidity** | The USD value available in the pool. Silicon flags pools with less than $10,000. |
| **Volume ÷ liquidity** | 24-hour USD volume divided by current pool liquidity. At 5× or above, the brief flags the ratio for a closer look at individual trades. |
| **Buy share** | Buy swaps divided by total buy and sell swaps over 24 hours. The screen looks for at least 60% buys and 25 total swaps. |
| **Top 10 holders** | The percentage of token supply held by the ten largest holders. The brief flags concentrations of 50% or higher. |

A pool can earn **Worth a closer look** with at least $10,000 in liquidity, known volume, at least 25 swaps, at least 60% buys, and top-ten holder concentration below 50%. Among pools that pass, the highest buy share leads. High turnover can still earn a separate flag. These rules help prioritize further research. In the chart, larger points represent more swaps, and color encodes holder concentration or indicates that holder data is unavailable.

## A real pool comparison

Two PumpSwap pools each traded around $1 million in 24 hours. In the snapshot captured on **2 Dec 2026 at 08:33 UTC**, mihao had **18.5× as much liquidity** as BAG.

| Metric | mihao | BAG |
| --- | ---: | ---: |
| 24h volume | $1.02M | $1.09M |
| Liquidity | $296.0K | $16.0K |
| Volume ÷ liquidity | 3.46× | 68.39× |
| Buy share | 63.6% | 55.7% |
| Top 10 holders | 23.9% | 41.5% |

mihao passed the screen. BAG’s high turnover and lower buy share gave researchers a reason to examine individual trades before reading too much into the headline volume.

![Shared Proof Brief for mihao and BAG with a UTC feed-check time, metric rows, and evidence flags](docs/media/proof-brief.webp)

## Screenshots

### Product landing page

![Silicon’s landing page introducing Solana pool research and showing a preview of the workspace](docs/media/landing.webp)

### Research workspace

![Research workspace showing the interactive pool chart, the selected BAG pool, and comparison controls](docs/media/research.webp)

<details>
<summary>See Markets and token details</summary>

### Markets

![Markets dashboard showing Solana pool filters, summary metrics, and ranked pool rows](docs/media/markets.webp)

### Token details

![Token detail page with the price chart, market figures, GT Score, and holder distribution](docs/media/token-details.webp)

</details>

## Getting started

**Requirements** include Node.js 20.9 or later, npm, and a CoinGecko Pro API key with access to the Onchain endpoints used by the app.

```sh
git clone https://github.com/0xNana/silicon.git
cd silicon
npm ci
cp .env.example .env.local
```

Set `COINGECKO_API_KEY` in `.env.local`, then run:

```sh
npm run dev
```

Open [the landing page](http://localhost:3000) or go straight to [Research](http://localhost:3000/app). The workspace reports a connection error when it cannot load the provider’s feed.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `COINGECKO_API_KEY` | Yes, for live data | Authenticates server-side requests to CoinGecko Pro. |
| `SILICON_BRIEF_SECRET` | Optional | Keeps Proof Brief links valid when the CoinGecko key changes. |

Use [`.env.example`](.env.example) as the template. Keep credentials server-side and out of Git. Silicon derives the signing key from the CoinGecko credential when no separate secret is set. Changing the effective signing key invalidates earlier Proof Brief links.

### Commands

| Command | What it does |
| --- | --- |
| `npm ci` | Installs the versions recorded in the lockfile. |
| `npm run dev` | Starts the development server. |
| `npm run typecheck` | Generates Next.js route types and checks TypeScript. |
| `npm run build` | Creates a production build. |
| `npm start` | Serves the production build. |

## Architecture and data

Silicon uses **Next.js App Router, React, TypeScript, and Tailwind CSS**. **Three.js** renders the Research chart, and **Lightweight Charts** renders token candles. Server-side requests are scoped to Solana mainnet and use the [CoinGecko Onchain API](https://docs.coingecko.com/reference/pools-megafilter).

- [`app/`](app/) holds the landing page, workspace routes, and server route handlers. `GET /api/pools` refreshes the discovery feed, and `GET /api/chart/[address]` returns candles for the `1m`, `5m`, or `1h` interval.
- [`components/`](components/) holds the app shell, discovery controls, charts, comparison view, and watchlist. The watchlist stores saved tokens locally in the browser.
- [`lib/`](lib/) holds the CoinGecko client, market data types, calculations, and signing logic. The share URL carries signed figures, which the server verifies when opening a brief. Sharing does not require a database.
- [`docs/media/`](docs/media/) holds the screenshots and demo GIF displayed here.

The pool feed and token metadata are cached on the server. The UTC timestamp in a brief records when Silicon checked the feed. Holder data can arrive on a different schedule from trading data. See the [CoinGecko token metadata reference](https://docs.coingecko.com/reference/token-info-contract-address).

## Contributing

Read the [contributing guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md). Report bugs and suggest improvements through the [GitHub issue tracker](https://github.com/0xNana/silicon/issues).
