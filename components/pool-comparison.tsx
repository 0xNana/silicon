"use client";

import Link from "next/link";
import { ArrowUpRight, GitCompareArrows, X } from "lucide-react";
import { tokenHref } from "@/lib/market";
import { checkedLabel, type BriefSnapshot } from "@/lib/proof-brief";
import { ProofFlags, proofFields, ProofMethod } from "./proof-evidence";

export function PoolComparison({ snapshots, remove, clear }: { snapshots: BriefSnapshot[]; remove?: (id: string) => void; clear?: () => void }) {
  if (!snapshots.length) return null;
  return <section className="compare-desk" aria-labelledby="compare-title">
    <div className="compare-header"><div><GitCompareArrows size={17} aria-hidden="true" /><h3 id="compare-title">Pool comparison</h3>
      {remove && <span>{snapshots.length}/3</span>}</div>
      {clear && <button type="button" className="button" onClick={clear}>Clear comparison</button>}</div>
    <div className="table-scroll" role="region" tabIndex={0} aria-label="Side-by-side pool metrics">
      <table><thead><tr><th scope="col">Evidence</th>{snapshots.map(pool => <th scope="col" key={pool.id}>
        <div><Link prefetch={false} href={tokenHref(pool)}>{pool.symbol} <ArrowUpRight size={13} aria-hidden="true" /></Link>
          {remove && <button type="button" aria-label={`Remove ${pool.symbol} from comparison`} className="button icon-button" onClick={() => remove(pool.id)}><X size={13} aria-hidden="true" /></button>}</div>
        <small>{pool.dex}</small>
      </th>)}</tr></thead><tbody>{proofFields.map(([name, read]) => <tr key={name}><th scope="row">{name}</th>
        {snapshots.map(pool => <td key={pool.id}>{read(pool)}</td>)}</tr>)}
        <tr><th scope="row">Feed checked</th>{snapshots.map(pool => <td key={pool.id}>
          <time dateTime={new Date(pool.checkedAt).toISOString()}>{checkedLabel(pool.checkedAt)}</time>
        </td>)}</tr>
        <tr className="proof-table-flags"><th scope="row">What to check</th>{snapshots.map(pool => <td key={pool.id}><ProofFlags snapshot={pool} /></td>)}</tr>
      </tbody></table>
    </div>
    {remove && snapshots.length === 1 && <p className="muted">Select another pool to compare its metrics.</p>}
    <ProofMethod />
  </section>;
}
