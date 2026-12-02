import { CircleAlert, Crosshair } from "lucide-react";
import { percent, usd } from "@/lib/market";
import { briefAnalysis, briefRules, closestLook, type BriefSnapshot } from "@/lib/proof-brief";

const integer = new Intl.NumberFormat("en-US");
export const unavailable = "Unavailable";

export function ProofVerdict({ snapshots }: { snapshots: BriefSnapshot[] }) {
  const lead = closestLook(snapshots);
  return <div className={`proof-verdict ${lead ? "has-lead" : ""}`}>
    <Crosshair size={17} aria-hidden="true" />
    <div><strong>{lead ? `${lead.snapshot.symbol} is worth a closer look` : "No pool passes the full screen"}</strong>
      {lead ? <p>{usd(lead.snapshot.liquidity, true)} liquidity · {percent((lead.analysis.share ?? 0) * 100)} buys · {percent(lead.snapshot.concentration)} held by top ten.</p>
        : <p>Review the flags and missing figures before drawing a conclusion.</p>}</div>
  </div>;
}

export function ProofFlags({ snapshot }: { snapshot: BriefSnapshot }) {
  const { flags, missing } = briefAnalysis(snapshot);
  return <div className="proof-flags">
    {flags.length > 0 && <ul>{flags.map(flag => <li key={flag.title}>
      <CircleAlert size={14} aria-hidden="true" /><div><strong>{flag.title}</strong><p>{flag.detail}</p></div>
    </li>)}</ul>}
    {missing.length > 0 && <p className="proof-missing">Missing data: {missing.join(", ")}.</p>}
    {!flags.length && !missing.length && <p className="muted">No flags from this screen.</p>}
  </div>;
}

export function ProofMethod() {
  return <p className="proof-method">The screen requires {usd(briefRules.liquidity, true)} liquidity, {briefRules.swaps} swaps, {percent(briefRules.buyShare * 100)} buys, known volume, and top-ten ownership below {briefRules.topHolders}%. If multiple pools pass, the highest buy share leads. Turnover is 24h volume ÷ liquidity.</p>;
}

export const proofFields = [
  ["Liquidity", (pool: BriefSnapshot) => pool.liquidity === null ? unavailable : usd(pool.liquidity)],
  ["24h volume", (pool: BriefSnapshot) => pool.volume === null ? unavailable : usd(pool.volume)],
  ["Volume ÷ liquidity", (pool: BriefSnapshot) => {
    const { turnover } = briefAnalysis(pool);
    return turnover === null ? unavailable : `${turnover.toFixed(2)}×`;
  }],
  ["Buy share (24h)", (pool: BriefSnapshot) => {
    const { share, swaps } = briefAnalysis(pool);
    if (share === null) return swaps === 0 ? "No swaps" : unavailable;
    return `${percent(share * 100)} (${integer.format(pool.buys ?? 0)} buys / ${integer.format(swaps ?? 0)} swaps)`;
  }],
  ["Top 10 holders", (pool: BriefSnapshot) => pool.concentration === null ? unavailable : percent(pool.concentration)],
] as const;
