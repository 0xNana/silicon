import { ArrowUpRight } from "lucide-react";
import { getRecentTrades } from "@/lib/coingecko";
import { changeClass, shorten, usd } from "@/lib/market";

const timestamp = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function TradesPanel({ children }: { children: React.ReactNode }) {
  return <section className="panel detail-card trade-panel" aria-labelledby="recent-trades-title">
    <h2 id="recent-trades-title">Recent trades</h2>
    {children}
  </section>;
}

export async function RecentTrades({ address }: { address: string }) {
  const trades = await getRecentTrades(address).catch(() => null);
  const wallets = new Set(trades?.flatMap(trade => trade.wallet ? [trade.wallet] : []));
  const priced = trades?.filter(trade => trade.usd !== null) ?? [];
  const buy = priced.reduce((sum, trade) => sum + (trade.side === "Buy" ? trade.usd ?? 0 : 0), 0);
  const sell = priced.reduce((sum, trade) => sum + (trade.side === "Sell" ? trade.usd ?? 0 : 0), 0);
  return <TradesPanel>
    {trades?.length ? <>
      <p className="muted trade-sample">Latest {trades.length} trades across indexed Solana pools · {priced.length} with USD volume</p>
      <dl className="trade-flow">
        <div><dt>Buy volume</dt><dd>{usd(priced.length ? buy : null, true)}</dd></div>
        <div><dt>Sell volume</dt><dd>{usd(priced.length ? sell : null, true)}</dd></div>
        <div><dt>Net buy volume</dt><dd className={changeClass(priced.length ? buy - sell : null)}>{usd(priced.length ? buy - sell : null, true)}</dd></div>
        <div><dt>Distinct transaction addresses</dt><dd>{wallets.size || "—"}</dd></div>
      </dl>
       <div className="holder-list" tabIndex={0} role="region" aria-label="Recent trades">
      <table>
        <thead><tr><th scope="col">Time (UTC)</th><th scope="col">Side</th><th scope="col">Volume</th><th scope="col">Venue</th><th scope="col">Wallet</th></tr></thead>
        <tbody>{trades.map(trade => <tr key={trade.id}>
          <td><time dateTime={new Date(trade.time).toISOString()}>{timestamp.format(trade.time)}</time></td>
          <td className={trade.side === "Buy" ? "positive" : "negative"}>{trade.side}</td>
          <td>{usd(trade.usd)}</td><td>{trade.venue}</td>
          <td>{trade.wallet ? <a href={`https://solscan.io/account/${trade.wallet}`} target="_blank" rel="noreferrer">{shorten(trade.wallet)} <ArrowUpRight size={12} /></a> : "—"}</td>
        </tr>)}</tbody>
      </table>
    </div></> : <p className="muted">{trades ? "No recent trades reported for this token." : "Recent trades are temporarily unavailable."}</p>}
  </TradesPanel>;
}
