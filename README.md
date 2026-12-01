# Silicon

Silicon is a Solana-only discovery terminal for new and trending DEX pools. It tracks pool liquidity, volume, momentum, GT Score, and holder concentration. Open a token to inspect its candlestick history, holder distribution, and top-pool activity.

## Run locally

Use Node.js 20.9 or later.

```sh
npm ci
cp env.example .env.local
npm run dev
```

Set `COINGECKO_API_KEY` in `.env.local` to a CoinGecko Pro Analyst key or higher. Open [localhost:3000](http://localhost:3000). The app displays a connection status until the live feed is available.

```sh
npm run typecheck
npm run build
npm start
```

## Data

- Next.js App Router fetches CoinGecko Onchain data on the server. The key is sent in the `x-cg-pro-api-key` header. Discovery refreshes through `/api/pools`, and chart interval changes use `/api/chart/[address]`.
- The New Pools tab uses the new-pools endpoint. Trending uses the six-hour ranking, and Hot uses the 24-hour ranking. When filters or a sort are active, Megafilter applies the supported pool constraints upstream. Silicon applies the exact GT Score threshold using separately cached token metadata. A filtered page can contain zero pools even when the next page has qualifying results.
- Token details combine market data, token metadata, top pools, top holders, and OHLCV. A seven-day change appears once the token has seven days of hourly history. The chart supports 1-minute, 5-minute, and 1-hour candles.
- All pools, holders, and token addresses come from the Solana network. Solscan, GeckoTerminal, and Jupiter links open the corresponding Solana assets. The watchlist stores snapshots in the current browser.
- Market data is credited as “Data by Coingecko API” in the site footer.

## Vercel

Import the project using the Next.js preset. Set `COINGECKO_API_KEY` as a server-side environment variable for Production and any Preview environments that need live data. Deploy with the default build command, `npm run build`.
