import { type Filters, type Pool, type Sort, type Tab, percent, usd } from "./market";

export interface FeedOptions {
  tab: Tab;
  sort: Sort;
  page: number;
  filters: Filters;
}

export function feedQuery(options: FeedOptions) {
  const params = new URLSearchParams({ tab: options.tab, page: String(options.page) });
  if (options.sort !== "default") params.set("sort", options.sort);
  for (const [field, value] of Object.entries(options.filters)) if (value) params.set(field, value);
  return params;
}

export function feedSearchParams(search: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(search)) if (typeof value === "string") params.set(name, value);
  return params;
}

export function marketSummary(pools: Pool[]) {
  const known = pools.filter(pool => pool.change !== null);
  const total = (key: "liquidity" | "volume") => {
    const values = pools.map(pool => pool[key]).filter(value => value !== null);
    return usd(values.length ? values.reduce((sum, value) => sum + value, 0) : null, true);
  };
  let buys = 0;
  let sells = 0;
  for (const pool of pools) {
    if (pool.buys === null || pool.sells === null) continue;
    buys += pool.buys;
    sells += pool.sells;
  }
  return { liquidity: total("liquidity"), volume: total("volume"), gainers: known.filter(pool => (pool.change ?? 0) > 0).length,
    priced: known.length, buyShare: percent(buys + sells > 0 ? buys / (buys + sells) * 100 : null) };
}
