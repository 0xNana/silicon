"use client";

import { ArrowUpRight, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ageLabel, changeClass, percent, riskFlags, tokenHref, usd, type Pool } from "@/lib/market";
import { WatchButton } from "./watchlist";

export function Avatar({ pool }: { pool: Pool }) {
  const [failedImage, setFailedImage] = useState<string>();
  return <span className="avatar violet" aria-hidden="true">{pool.symbol.slice(0, 2).toUpperCase()}{pool.image && pool.image !== failedImage
    && <img src={pool.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedImage(pool.image)} />}</span>;
}
export function Score({ value }: { value: number | null }) {
  return value === null ? <span className="muted">—</span> : <span className={`score ${value >= 80 ? "high" : value >= 60 ? "medium" : "low"}`}><ShieldCheck size={13} />{Math.round(value)}</span>;
}
export function PoolTable({ pools, now }: { pools: Pool[]; now: number }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Pool market data">
    <table className="pool-table">
      <thead><tr><th scope="col">Token</th><th scope="col">Age</th><th scope="col">Price</th><th scope="col">24h change</th><th scope="col">Liquidity</th><th scope="col">24h volume</th><th scope="col" title="CoinGecko’s token score">Score</th><th scope="col">Top 10 holders</th><th scope="col">Venue</th><th scope="col"><span className="sr-only">Watchlist</span></th></tr></thead>
      <tbody>{pools.map(pool => {
        const flags = riskFlags(pool, now);
        return <tr key={pool.id}>
          <th scope="row"><Link className="token-link" href={tokenHref(pool)} prefetch={false}><Avatar pool={pool} /><span><strong>{pool.symbol}</strong><small>{pool.name}</small></span><ArrowUpRight className="row-arrow" size={14} /></Link></th>
          <td><span className={`age ${flags.includes("Pool under 1h old") ? "fresh" : ""}`} title={flags.join(", ") || undefined}>{ageLabel(pool.created, now)}</span></td>
          <td>{usd(pool.price)}</td><td className={changeClass(pool.change)}>{percent(pool.change, true)}</td>
          <td>{usd(pool.liquidity, true)}</td><td>{usd(pool.volume, true)}</td><td><Score value={pool.score} /></td>
          <td className={pool.concentration !== null && pool.concentration >= 50 ? "warning" : "muted"}>{percent(pool.concentration)}</td>
          <td><span className="dex">{pool.dex}</span></td><td><WatchButton pool={pool} /></td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}
