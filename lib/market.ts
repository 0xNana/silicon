export type Tab = "new" | "trending" | "hot";
export type Sort = "default" | "newest" | "volume" | "liquidity" | "change";
export type Interval = "1m" | "5m" | "1h";
export type Candle = [number, number, number, number, number, number];

export interface Pool {
  id: string;
  address: string;
  name: string;
  symbol: string;
  image?: string;
  dex: string;
  created: number | null;
  price: number | null;
  change: number | null;
  hour: number | null;
  liquidity: number | null;
  volume: number | null;
  fdv: number | null;
  score: number | null;
  concentration: number | null;
  buys: number | null;
  sells: number | null;
}
export interface Filters { age: string; minLiquidity: string; maxLiquidity: string; volume: string; score: string; holders: string }
export const emptyFilters: Filters = { age: "", minLiquidity: "", maxLiquidity: "", volume: "", score: "", holders: "" };
export interface Feed { pools: Pool[]; more: boolean; updated: number; limited?: boolean; error?: string; proofs?: Record<string, string> }
export interface Holder { rank: number; address: string; label: string | null; percentage: number | null }
export interface Token { pool: Pool; week: number | null; scoreParts: Record<string, number>; distribution: (number | null)[]; holders: Holder[]; categories: string[]; description?: string }

export function usd(value: number | null, compact = false) {
  if (value === null) return "—";
  if (compact) {
    const units = [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]] as const;
    const unit = units.find(([divisor]) => Math.abs(value) >= divisor);
    if (unit) return `${value < 0 ? "-" : ""}$${(Math.abs(value) / unit[0]).toFixed(1).replace(/\.0$/, "")}${unit[1]}`;
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", maximumFractionDigits: value > 0 && value < 0.01 ? 10 : 2,
  }).format(value);
}
export const percent = (value: number | null, signed = false) => value === null ? "—" : `${signed && value > 0 ? "+" : ""}${value.toFixed(signed ? 2 : 1)}%`;
export const changeClass = (value: number | null) => value === null || value === 0 ? "" : value > 0 ? "positive" : "negative";
export const ageLabel = (created: number | null, now: number) => {
  if (created === null) return "—";
  const minutes = Math.max(0, Math.floor((now - created) / 60_000));
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${Math.floor(minutes / 1440)}d`;
};
export const tokenHref = (pool: Pick<Pool, "address">) => `/app/token/${pool.address}`;
export const shorten = (s: string) => `${s.slice(0, 5)}…${s.slice(-4)}`;
export const isAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);
export function riskFlags(pool: Pool, now: number) {
  return [
    pool.concentration !== null && pool.concentration >= 50 ? "High holder concentration" : "",
    pool.liquidity !== null && pool.liquidity < 10_000 ? "Low liquidity" : "",
    pool.created !== null && now - pool.created < 3_600_000 ? "Pool under 1h old" : "",
  ].filter(Boolean);
}
export function selectPools(pools: Pool[], filters: Filters, sort: Sort, tab: Tab, now: number) {
  const passes = (key: keyof Filters, value: number | null, max = false) =>
    filters[key] === "" || (value !== null && (max ? value <= Number(filters[key]) : value >= Number(filters[key])));
  const selected = pools.filter(pool => passes("age", pool.created === null ? null : (now - pool.created) / 3_600_000, true)
    && passes("minLiquidity", pool.liquidity) && passes("maxLiquidity", pool.liquidity, true)
    && passes("volume", pool.volume) && passes("score", pool.score) && passes("holders", pool.concentration, true));
  const field = { newest: "created", volume: "volume", liquidity: "liquidity", change: "change" } as const;
  const key = sort === "default" ? tab === "new" ? "created" : null : field[sort];
  return key ? selected.sort((a, b) => (b[key] ?? -Infinity) - (a[key] ?? -Infinity)) : selected;
}
