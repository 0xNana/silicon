import { percent, usd, type Pool } from "./market";

export const briefRules = { liquidity: 10_000, swaps: 25, buyShare: .6, topHolders: 50, turnover: 5 } as const;

type Metrics = Pick<Pool, "id" | "address" | "symbol" | "dex" | "liquidity" | "volume" | "buys" | "sells" | "concentration">;
export interface BriefSnapshot extends Metrics { version: 1; checkedAt: number }
export interface BriefEntry { snapshot: BriefSnapshot; proof?: string }

const number = new Intl.NumberFormat("en-US");
const money = (value: number) => usd(value, true);

export function poolEvidence(pool: Metrics, checkedAt: number): BriefSnapshot {
  const { id, address, symbol, dex, liquidity, volume, buys, sells, concentration } = pool;
  const valid = (value: number | null) => value !== null && Number.isFinite(value) && value >= 0 ? value : null;
  const holders = valid(concentration);
  return { version: 1, checkedAt, id, address, symbol: symbol.slice(0, 42), dex: dex.slice(0, 50),
    liquidity: valid(liquidity), volume: valid(volume),
    buys: Number.isSafeInteger(buys) ? valid(buys) : null, sells: Number.isSafeInteger(sells) ? valid(sells) : null,
    concentration: holders !== null && holders <= 100 ? holders : null };
}

export function briefAnalysis(pool: BriefSnapshot) {
  const { liquidity, volume, buys, sells, concentration } = pool;
  const swaps = buys === null || sells === null ? null : buys + sells;
  const share = buys !== null && swaps !== null && swaps > 0 ? buys / swaps : null;
  const turnover = volume !== null && liquidity !== null && liquidity > 0 ? volume / liquidity : null;
  const missing = [
    liquidity === null ? "liquidity" : "",
    volume === null ? "24h volume" : "",
    swaps === null ? "buy/sell counts" : "",
    concentration === null ? "top-holder concentration" : "",
  ].filter(Boolean);

  const flags = [
    liquidity !== null && liquidity < briefRules.liquidity ? {
      title: "Low liquidity", detail: `${money(liquidity)} available, below the ${money(briefRules.liquidity)} screen. A modest trade can have a larger price impact.`,
    } : null,
    turnover !== null && turnover >= briefRules.turnover && liquidity !== null && volume !== null ? {
      title: "High volume relative to liquidity", detail: `${money(volume)} volume on ${money(liquidity)} liquidity (${turnover.toFixed(2)}×, at or above the ${briefRules.turnover}× flag level). Check recent trades for repeated activity.`,
    } : null,
    swaps !== null && swaps < briefRules.swaps ? {
      title: "Small swap sample", detail: `${number.format(swaps)} swaps against a ${briefRules.swaps}-swap minimum. A few trades can skew buy share.`,
    } : null,
    share !== null && swaps !== null && swaps >= briefRules.swaps && share < briefRules.buyShare ? {
      title: "Buys below the screen", detail: `${percent(share * 100)} of ${number.format(swaps)} swaps were buys. The screen looks for at least 60%; volume alone doesn’t show buy pressure.`,
    } : null,
    concentration !== null && concentration >= briefRules.topHolders ? {
      title: "Concentrated ownership", detail: `Top ten holders own ${percent(concentration)}, at or above the ${briefRules.topHolders}% flag level. Check which addresses hold the supply.`,
    } : null,
  ].filter(flag => flag !== null);

  const interesting = liquidity !== null && liquidity >= briefRules.liquidity && turnover !== null && swaps !== null && swaps >= briefRules.swaps
    && share !== null && share >= briefRules.buyShare && concentration !== null && concentration < briefRules.topHolders;
  return { swaps, share, turnover, missing, flags, interesting };
}

export function closestLook(snapshots: BriefSnapshot[]) {
  return snapshots.map(snapshot => ({ snapshot, analysis: briefAnalysis(snapshot) }))
    .filter(entry => entry.analysis.interesting)
    .sort((a, b) => (b.analysis.share ?? 0) - (a.analysis.share ?? 0) || (b.snapshot.liquidity ?? 0) - (a.snapshot.liquidity ?? 0))[0];
}

export const checkedLabel = (at: number) => `${new Date(at).toISOString().replace("T", " ").slice(0, 19)} UTC`;
