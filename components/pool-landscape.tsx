"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Crosshair, GitCompareArrows, Share2 } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { ageLabel, tokenHref, type Pool } from "@/lib/market";
import { holderColors, landscapePoints, lenses, matchesLens, type Lens } from "@/lib/pool-landscape";
import { briefAnalysis, checkedLabel, poolEvidence, type BriefEntry } from "@/lib/proof-brief";
import { ProofFlags, proofFields, ProofVerdict } from "./proof-evidence";
import { PoolComparison } from "./pool-comparison";
import { Avatar } from "./pool-table";
import { WatchButton } from "./watchlist";

const Landscape3D = dynamic(() => import("./pool-landscape-3d").then(module => module.PoolLandscape3D), {
  ssr: false, loading: () => <div className="empty landscape-loading" role="status">Loading pool chart…</div>,
});

export function PoolLandscape({ pools, now, proofs }: { pools: Pool[]; now: number; proofs?: Record<string, string> }) {
  const [lens, setLens] = useState<Lens>("all");
  const [noWebGL, setNoWebGL] = useState(false);
  const [selection, setSelection] = useState<string>();
  const [savedComparison, setSavedComparison] = useState<BriefEntry[]>([]);
  const [share, setShare] = useState<{ url: string; href: string; copied: boolean }>();
  const points = useMemo(() => landscapePoints(pools), [pools]);
  const visible = useMemo(() => points.filter(point => matchesLens(point, lens)), [points, lens]);
  const candidates = lens === "all" ? pools : visible.map(point => point.pool);
  const selected = candidates.find(pool => pool.id === selection) ?? candidates[0];
  const selectedEntry = selected ? { snapshot: poolEvidence(selected, now), proof: proofs?.[selected.id] } : undefined;
  const comparison = savedComparison.map(entry => {
    const current = pools.find(pool => pool.id === entry.snapshot.id);
    return current && proofs?.[current.id] ? { snapshot: poolEvidence(current, now), proof: proofs[current.id] } : entry;
  });
  const compared = comparison.some(entry => entry.snapshot.id === selected?.id);
  const scope = comparison.length ? comparison : selectedEntry ? [selectedEntry] : [];
  const activeLens = lenses.find(item => item.id === lens) ?? lenses[0];
  const unavailable = useCallback(() => setNoWebGL(true), []);
  const selectPool = useCallback((id: string) => {
    setSelection(id);
    setShare(undefined);
  }, []);
  const removeComparison = (id: string) => {
    setSavedComparison(current => current.filter(entry => entry.snapshot.id !== id));
    setShare(undefined);
  };

  async function shareBrief() {
    const params = new URLSearchParams();
    for (const entry of scope) if (entry.proof) params.append("pool", entry.proof);
    if (!scope.length || params.getAll("pool").length !== scope.length) return;
    const href = `/app/brief?${params}`;
    const url = new URL(href, window.location.origin).href;
    let copied = false;
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {}
    setShare({ url, href, copied });
  }

  return <section className="panel landscape app-frame" aria-labelledby="landscape-title" data-visual>
    <header className="landscape-header"><h2 id="landscape-title">Pool activity</h2></header>
    <div className="landscape-lenses" role="group" aria-label="Research filters">
      {lenses.map(item => <button type="button" key={item.id} className="button" aria-pressed={item.id === lens} onClick={() => { setLens(item.id); setShare(undefined); }}>
        {item.label}
      </button>)}
    </div>
    <p className="landscape-purpose">{activeLens.detail}</p>
    <div className="landscape-body">
      <div className="landscape-viz">
        {visible.length > 0 && !noWebGL ? <>
          <div className="landscape-meta"><span><i /> {visible.length} pools</span><span>Drag to rotate · Select a point</span></div>
          <Landscape3D points={visible} selected={selected?.id} select={selectPool} unavailable={unavailable} />
        </> : <div className="empty landscape-loading"><Crosshair size={24} /><p>{noWebGL && visible.length
          ? "The chart is unavailable on this device. You can still select and compare pools."
          : points.length ? "No pools match this filter. Try All pools or another feed." : "There’s too little trading data to plot these pools."}</p></div>}
      </div>
      <aside className="landscape-inspect proof-sidebar" aria-labelledby="proof-brief-title">
        <div className="proof-heading"><h3 id="proof-brief-title">Proof brief</h3>
          {scope.length > 1 && <span>{scope.length} pools</span>}</div>
        {scope.length > 0 && <ProofVerdict snapshots={scope.map(entry => entry.snapshot)} />}
        {selected && selectedEntry ? <>
          <label className="landscape-select">Inspect pool
            <select value={selected.id} onChange={event => selectPool(event.target.value)}>
              {candidates.map(pool => <option key={pool.id} value={pool.id}>{pool.symbol} · {pool.dex}</option>)}
            </select>
          </label>
          <div className="landscape-token"><Avatar pool={selected} /><div><h4>{selected.symbol}</h4><span>{selected.dex} · {ageLabel(selected.created, now)} pool age</span></div></div>
          <p className="proof-checked muted">Feed checked <time dateTime={new Date(now).toISOString()}>{checkedLabel(now)}</time></p>
          <dl className="key-values landscape-values">
            {proofFields.map(([label, read]) => <div key={label}><dt>{label}</dt><dd>{read(selectedEntry.snapshot)}</dd></div>)}
          </dl>
          <details className="proof-disclosure">
            <summary>What to check {briefAnalysis(selectedEntry.snapshot).missing.length > 0 && <span>· Incomplete data</span>}</summary>
            <ProofFlags snapshot={selectedEntry.snapshot} />
          </details>
          <div className="landscape-actions"><Link href={tokenHref(selected)} className="button" prefetch={false}>Open token <ArrowUpRight size={14} aria-hidden="true" /></Link><WatchButton pool={selected} />
            <button type="button" className="button compare-add" aria-pressed={compared} disabled={!compared && comparison.length >= 3}
              onClick={() => {
                if (compared) removeComparison(selected.id);
                else { setSavedComparison(current => [...current, selectedEntry]); setShare(undefined); }
              }}><GitCompareArrows size={14} aria-hidden="true" />{compared ? "Remove from comparison" : "Add to comparison"}</button>
            <button type="button" className="button primary" disabled={scope.some(entry => !entry.proof)} onClick={() => void shareBrief()}>
              <Share2 size={14} aria-hidden="true" /> Share proof brief
            </button>
          </div>
          {scope.some(entry => !entry.proof) && <p className="muted">Sharing requires a verified capture for each pool.</p>}
          {comparison.length > 0 && <a href="#compare-title" className="compare-jump">View comparison ({comparison.length}) <ArrowUpRight size={13} aria-hidden="true" /></a>}
          {share && <div className="proof-share-result" role="status">
            <span>{share.copied ? "Link copied." : "Copy this link."}</span>
            {!share.copied && <input aria-label="Proof brief URL" readOnly value={share.url} onFocus={event => event.currentTarget.select()} />}
            <Link href={share.href} prefetch={false}>Open shared brief <ArrowUpRight size={13} aria-hidden="true" /></Link>
          </div>}
        </> : <p className="muted">Choose a pool to see its evidence.</p>}
      </aside>
    </div>
    <footer className="landscape-footer">
      <div className="landscape-legend" aria-label="Holder concentration legend">
        <span><i style={{ background: holderColors.covered }} /> Top 10 below 50%</span>
        <span><i style={{ background: holderColors.concentrated }} /> Top 10 at least 50%</span>
        <span><i style={{ background: holderColors.unknown }} /> Holder data unavailable</span>
      </div>
      <span>Larger points mean more swaps. Turnover compares 24h volume with liquidity.</span>
    </footer>
    <PoolComparison snapshots={comparison.map(entry => entry.snapshot)} remove={removeComparison} clear={() => { setSavedComparison([]); setShare(undefined); }} />
  </section>;
}
