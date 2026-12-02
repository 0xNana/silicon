import { Suspense } from "react";
import Link from "next/link";
import { notFound, unstable_rethrow } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CircleAlert, ShieldCheck, Users } from "lucide-react";
import { getCandles, getToken } from "@/lib/coingecko";
import { ageLabel, changeClass, isAddress, percent, riskFlags, shorten, usd, type Candle } from "@/lib/market";
import { Avatar } from "@/components/pool-table";
import { PriceChart } from "@/components/price-chart";
import { RecentTrades, TradesPanel } from "@/components/recent-trades";
import { WatchButton } from "@/components/watchlist";

const groups = ["Top 10", "11–20", "21–40", "Rest"];
const colors = ["#b5ef72", "#a982ff", "#5c8df1", "#3b394e"];
const scoreLabels: Record<string, string> = { pool: "Liquidity pool", transaction: "Trading activity", creation: "Token creation", info: "Token information", holders: "Holders" };

export default async function TokenPage({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!isAddress(address)) notFound();
  let token;
  let candles: Candle[] | undefined;
  try {
    [token, candles] = await Promise.all([getToken(address), getCandles(address, "5m").catch(() => undefined)]);
  } catch (error) {
    unstable_rethrow(error);
    return <div className="subpage"><Link className="back" href="/app/markets"><ArrowLeft size={16} /> Back to markets</Link>
      <div className="panel empty"><CircleAlert size={25} /><h1>Token data unavailable</h1><p>Check the live feed connection and try again.</p></div></div>;
  }
  if (!token) notFound();
  const { pool, week, scoreParts, distribution, holders, categories } = token;
  const now = Date.now();
  const flags = riskFlags(pool, now);
  const metrics = [
    ["Price", usd(pool.price)], ["FDV", usd(pool.fdv, true)], ["Liquidity", usd(pool.liquidity, true)], ["24h volume", usd(pool.volume, true)],
  ];
  return <div className="subpage token-page">
    <Link className="back" href="/app/markets"><ArrowLeft size={16} /> Back to markets</Link>
    <section className="panel token-overview">
      <div className="token-top"><div className="identity"><Avatar pool={pool} /><div><h1>{pool.name}</h1>
        <p>{pool.symbol} <span>·</span> {shorten(address)} {categories.slice(0, 2).map(category => <span className="dex" key={category}>{category}</span>)}</p></div></div>
        <WatchButton pool={pool} detailed />
      </div>
      <div className="detail-metrics">{metrics.map(([label, value]) => <div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
      <div className="token-changes">{([["1h", pool.hour], ["24h", pool.change], ["7d", week]] as const).map(([label, value]) =>
        <span key={label}>{label} <strong className={changeClass(value)}>{percent(value, true)}</strong></span>)}</div>
      {flags.length > 0 && <div className="risk-list">{flags.map(flag => <span key={flag}><CircleAlert size={13} /> {flag}</span>)}</div>}
    </section>
    <div className="detail-main">
      <PriceChart address={address} initial={candles} />
      <aside className="detail-side">
        <section className="panel detail-card"><div className="detail-title"><ShieldCheck size={18} /><h2>GT Score</h2></div>
          <div className="score-total">{pool.score === null ? "—" : Math.round(pool.score)} <small>/ 100</small></div>
          {Object.keys(scoreParts).length ? <div className="score-parts">{Object.entries(scoreParts).filter(([, value]) => Number.isFinite(value)).map(([field, value]) =>
            <div key={field}><span>{scoreLabels[field] ?? field}</span><progress aria-label={scoreLabels[field] ?? field} value={value} max={100} /><strong>{Math.round(value)}</strong></div>)}</div>
            : <p className="muted">Score breakdown unavailable.</p>}
        </section>
        <section className="panel detail-card"><div className="detail-title"><Users size={18} /><h2>Holder distribution</h2></div>
          {distribution.every(value => value !== null) && <div className="distribution-bar" aria-hidden="true">{distribution.map((value, index) =>
            <span key={groups[index]} style={{ flex: value ?? 0, background: colors[index] }} />)}</div>}
          <dl className="key-values">{groups.map((label, index) => <div key={label}><dt><i style={{ background: colors[index] }} />{label}</dt><dd>{percent(distribution[index])}</dd></div>)}</dl>
        </section>
      </aside>
    </div>
    <div className="detail-bottom">
      <section className="panel detail-card"><h2>Top holders</h2>
        {holders.length ? <div className="holder-list" tabIndex={0} role="region" aria-label="Top holders"><table><thead><tr><th scope="col">Rank</th><th scope="col">Wallet</th><th scope="col">Supply share</th></tr></thead>
          <tbody>{holders.map(holder => <tr key={holder.rank}><td>#{holder.rank}</td><td>{isAddress(holder.address) ? <a href={`https://solscan.io/account/${holder.address}`} target="_blank" rel="noreferrer">{holder.label ?? shorten(holder.address)} <ArrowUpRight size={12} /></a> : "—"}</td><td>{percent(holder.percentage)}</td></tr>)}</tbody></table></div>
          : <p className="muted">CoinGecko has no top-holder list available for this token.</p>}
      </section>
      <section className="panel detail-card"><h2>Top pool & activity</h2>
        <dl className="key-values pool-facts">{[["DEX", pool.dex], ["Pool age", ageLabel(pool.created, now)], ["24h buys", pool.buys], ["24h sells", pool.sells]].map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
        <div className="external-links">
          <a href={`https://solscan.io/token/${address}`} target="_blank" rel="noreferrer">Solscan <ArrowUpRight size={13} /></a>
          {pool.id && <a href={`https://www.geckoterminal.com/solana/pools/${pool.id}`} target="_blank" rel="noreferrer">GeckoTerminal <ArrowUpRight size={13} /></a>}
          <a href={`https://jup.ag/swap/SOL-${address}`} target="_blank" rel="noreferrer">Jupiter <ArrowUpRight size={13} /></a>
        </div>
      </section>
    </div>
    <Suspense fallback={<TradesPanel><p className="muted" role="status">Loading recent trades…</p></TradesPanel>}>
      <RecentTrades address={address} />
    </Suspense>
  </div>;
}
