import "server-only";
import { poolEvidence } from "./proof-brief";
import { signProof } from "./proof-signing";
import type { FeedOptions } from "./market-workspace";
import { emptyFilters, isAddress, selectPools, type Candle, type Feed, type Filters, type Holder, type Interval, type Pool, type Sort, type Tab, type Token } from "./market";

type Numeric = string | number | null;
type TokenInfo = {
  address?: string; name?: string; symbol?: string; image_url?: string; description?: string; categories?: string[];
  gt_score?: Numeric; gt_score_details?: Record<string, number>;
  holders?: { distribution_percentage?: Record<string, Numeric> };
};
type Resource<A> = { id: string; type: string; attributes: A; relationships?: Record<string, { data?: { id: string } }> };
type PoolInfo = {
  address: string; name: string; pool_created_at?: string; base_token_price_usd?: Numeric; token_price_usd?: Numeric;
  fdv_usd?: Numeric; reserve_in_usd?: Numeric; price_change_percentage?: Record<string, Numeric>;
  volume_usd?: Record<string, Numeric>; transactions?: Record<string, { buys: number; sells: number }>;
};
type TokenMarket = TokenInfo & { price_usd?: Numeric; fdv_usd?: Numeric; total_reserve_in_usd?: Numeric; volume_usd?: Record<string, Numeric> };
type ResponseData<T> = { data: T; included?: Resource<TokenInfo>[] };
type PoolData = ResponseData<Resource<PoolInfo>[]>;
type TokenData = ResponseData<Resource<TokenInfo>>;

const network = "/networks/solana";
const include = "base_token,quote_token,dex";
const key = () => process.env.COINGECKO_API_KEY?.trim();
const number = (value?: Numeric) => value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);
class GeckoError extends Error {
  constructor(readonly status: number) { super(`CoinGecko returned HTTP ${status}`); }
}
async function gecko<T>(path: string, params: Record<string, string> = {}, revalidate = 60): Promise<T> {
  const response = await fetch(`https://pro-api.coingecko.com/api/v3/onchain${path}?${new URLSearchParams(params)}`, {
    headers: { "x-cg-pro-api-key": key() ?? "", accept: "application/json" },
    next: { revalidate }, signal: AbortSignal.timeout(6500), redirect: "error",
  });
  if (!response.ok) throw new GeckoError(response.status);
  return response.json() as Promise<T>;
}
function normalizePools(response: PoolData, target?: string): Pool[] {
  const related = new Map(response.included?.map(row => [row.id, row.attributes]));
  return response.data.flatMap(row => {
    const a = row.attributes;
    const base = row.relationships?.base_token?.data?.id ?? "";
    const quote = row.relationships?.quote_token?.data?.id ?? "";
    const id = target && quote === `solana_${target}` ? quote : base;
    const token = related.get(id);
    const address = target ?? token?.address ?? id.replace(/^solana_/, "");
    if (!isAddress(address) || !isAddress(a.address)) return [];
    const symbol = token?.symbol ?? a.name.split(" / ")[id === quote ? 1 : 0] ?? shortenAddress(address);
    const dexId = row.relationships?.dex?.data?.id ?? "";
    const created = a.pool_created_at ? Date.parse(a.pool_created_at) : NaN;
    return [{
      id: a.address, address, name: token?.name ?? symbol, symbol, image: imageURL(token?.image_url),
      dex: related.get(dexId)?.name ?? (dexId.replaceAll("_", " ") || "—"),
      created: Number.isFinite(created) ? created : null,
      price: number(a.token_price_usd ?? a.base_token_price_usd), change: number(a.price_change_percentage?.h24),
      hour: number(a.price_change_percentage?.h1), liquidity: number(a.reserve_in_usd), volume: number(a.volume_usd?.h24),
      fdv: number(a.fdv_usd), score: number(token?.gt_score), concentration: number(token?.holders?.distribution_percentage?.top_10),
      buys: number(a.transactions?.h24?.buys), sells: number(a.transactions?.h24?.sells),
    }];
  });
}
function imageURL(url?: string) {
  try {
    const parsed = new URL(url ?? "");
    if (parsed.protocol === "https:" && ["coin-images.coingecko.com", "assets.geckoterminal.com", "www.geckoterminal.com"].includes(parsed.hostname)) return parsed.href;
  } catch {}
  return undefined;
}
const shortenAddress = (address: string) => address.slice(0, 6);
const fields: Partial<Record<keyof Filters, string>> = {
  age: "pool_created_hour_max", minLiquidity: "reserve_in_usd_min", maxLiquidity: "reserve_in_usd_max",
  volume: "h24_volume_usd_min", holders: "top_10_holders_percentage_max",
};
const sorting = { newest: "pool_created_at_desc", volume: "h24_volume_usd_desc", liquidity: "reserve_in_usd_desc", change: "h24_price_change_percentage_desc" };

export function feedOptions(params: URLSearchParams): FeedOptions {
  const requestedTab = params.get("tab");
  const tab: Tab = requestedTab === "hot" || requestedTab === "trending" ? requestedTab : "new";
  const requestedSort = params.get("sort");
  const sort: Sort = requestedSort && Object.hasOwn(sorting, requestedSort) ? requestedSort as Sort : "default";
  const page = Math.min(10, Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1));
  const filters = { ...emptyFilters };
  for (const name of Object.keys(filters) as (keyof Filters)[]) {
    const value = params.get(name) ?? "";
    const maximum = name === "score" || name === "holders" ? 100 : name === "age" ? 168 : 1e12;
    if (/^\d{1,13}(\.\d{1,4})?$/.test(value) && Number(value) <= maximum) filters[name] = String(Number(value));
  }
  return { tab, sort, page, filters };
}

export async function getFeed({ tab, sort, page, filters }: FeedOptions, includeProofs = false): Promise<Feed> {
  const updated = Date.now();
  if (!key()) return { pools: [], more: false, updated, error: "Set COINGECKO_API_KEY to connect the live feed." };
  try {
    const query: Record<string, string> = { include, page: String(page) };
    const advanced = Object.values(filters).some(Boolean) || sort !== "default";
    let path = `${network}/${tab === "new" ? "new_pools" : "trending_pools"}`;
    if (advanced) {
      path = "/pools/megafilter";
      query.networks = "solana";
      query.sort = sort === "default" ? tab === "new" ? sorting.newest : tab === "hot" ? "h24_trending" : "h6_trending" : sorting[sort];
      for (const [name, field] of Object.entries(fields)) if (filters[name as keyof Filters]) query[field] = filters[name as keyof Filters];
      if (tab === "new" && !filters.age) query.pool_created_hour_max = "24";
    } else if (tab !== "new") {
      query.duration = tab === "hot" ? "24h" : "6h";
    }
    const response = await gecko<PoolData>(path, query);
    const pools = normalizePools(response);
    const addresses = [...new Set(pools.filter(pool => pool.score === null || pool.concentration === null).map(pool => pool.address))];
    const results = await Promise.allSettled(addresses.map(address => gecko<TokenData>(`${network}/tokens/${address}/info`, {}, 600)));
    const metadata = new Map(addresses.map((address, i) => [address, results[i].status === "fulfilled" ? results[i].value.data.attributes : null]));
    for (const pool of pools) {
      const info = metadata.get(pool.address);
      pool.score ??= number(info?.gt_score);
      pool.concentration ??= number(info?.holders?.distribution_percentage?.top_10);
    }
    const checkedAt = Date.now();
    const selected = selectPools(pools, filters, sort, tab, checkedAt);
    const proofs = includeProofs ? Object.fromEntries(selected.flatMap(pool => {
      const proof = signProof(poolEvidence(pool, checkedAt));
      return proof ? [[pool.id, proof]] : [];
    })) : undefined;
    return { pools: selected, more: response.data.length >= 20 && page < 10, updated: checkedAt, proofs,
      limited: results.some(result => result.status === "rejected") };
  } catch (error) {
    const status = error instanceof GeckoError ? error.status : null;
    const message = status === 429 ? "CoinGecko’s rate limit was reached. Try again shortly."
      : status === 401 || status === 403 ? "CoinGecko rejected the key or plan. Check the server configuration."
      : "CoinGecko data could not be loaded. Try again shortly.";
    return { pools: [], more: false, updated, error: message };
  }
}

export async function getToken(address: string): Promise<Token | null> {
  if (!key()) throw new Error("CoinGecko is not configured");
  if (!isAddress(address)) return null;
  const path = `${network}/tokens/${address}`;
  const [market, metadata, pools, top, history] = await Promise.allSettled([
    gecko<ResponseData<Resource<TokenMarket>>>(path),
    gecko<TokenData>(`${path}/info`, {}, 600),
    gecko<PoolData>(`${path}/pools`, { include }),
    gecko<ResponseData<Resource<{ holders: { rank: number; address: string; label: string | null; percentage: Numeric }[] }>>>(`${path}/top_holders`, { holders: "40" }, 600),
    getCandles(address, "1h", 169),
  ]);
  if (market.status === "rejected" && metadata.status === "rejected" && pools.status === "rejected") {
    if ([market, metadata, pools].some(result => result.reason instanceof GeckoError && result.reason.status === 404)) return null;
    throw market.reason;
  }
  const a = market.status === "fulfilled" ? market.value.data.attributes : undefined;
  const info = metadata.status === "fulfilled" ? metadata.value.data.attributes : undefined;
  const topPool = pools.status === "fulfilled" ? normalizePools(pools.value, address)[0] : undefined;
  if (!a && !info && !topPool) {
    if (market.status === "rejected" && market.reason instanceof GeckoError && market.reason.status === 404) return null;
    throw new Error("Token data is temporarily unavailable");
  }
  const distribution = info?.holders?.distribution_percentage;
  const holders: Holder[] = top.status === "fulfilled" ? top.value.data.attributes.holders.map(holder => ({ ...holder, percentage: number(holder.percentage) })) : [];
  const series = history.status === "fulfilled" ? history.value : [];
  const last = series.at(-1);
  function changeOver(hours: number) {
    const first = series.at(-(hours + 1));
    return first && last && last[0] - first[0] === hours * 3600 && first[4] > 0 ? (last[4] / first[4] - 1) * 100 : null;
  }
  const pool: Pool = {
    id: topPool?.id ?? "", address, name: info?.name ?? a?.name ?? topPool?.name ?? address, symbol: info?.symbol ?? a?.symbol ?? topPool?.symbol ?? shortenAddress(address),
    image: imageURL(info?.image_url ?? a?.image_url) ?? topPool?.image, dex: topPool?.dex ?? "—", created: topPool?.created ?? null,
    price: number(a?.price_usd) ?? topPool?.price ?? null, change: changeOver(24) ?? topPool?.change ?? null, hour: changeOver(1) ?? topPool?.hour ?? null,
    liquidity: number(a?.total_reserve_in_usd) ?? topPool?.liquidity ?? null, volume: number(a?.volume_usd?.h24) ?? topPool?.volume ?? null,
    fdv: number(a?.fdv_usd) ?? topPool?.fdv ?? null, score: number(info?.gt_score),
    concentration: number(distribution?.top_10), buys: topPool?.buys ?? null, sells: topPool?.sells ?? null,
  };
  return { pool, week: changeOver(168), scoreParts: info?.gt_score_details ?? {}, holders, categories: info?.categories ?? [],
    description: info?.description, distribution: ["top_10", "11_20", "21_40", "rest"].map(name => number(distribution?.[name])) };
}

export async function getCandles(address: string, interval: Interval, limit = 96): Promise<Candle[]> {
  if (!key()) throw new Error("CoinGecko is not configured");
  if (!isAddress(address)) return [];
  const frame = interval === "1h" ? "hour" : "minute";
  const response = await gecko<ResponseData<Resource<{ ohlcv_list: Candle[] }>>>(
    `${network}/tokens/${address}/ohlcv/${frame}`, { aggregate: interval === "5m" ? "5" : "1", limit: String(limit), include_empty_intervals: "true", currency: "usd" });
  return response.data.attributes.ohlcv_list.filter(row => row.length === 6 && row.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
}

type TradeAttributes = {
  tx_from_address?: string;
  block_timestamp?: string;
  pool_dex?: string;
  from_token_address?: string;
  to_token_address?: string;
  volume_in_usd?: Numeric;
  is_anomalous?: boolean;
};

export async function getRecentTrades(address: string) {
  if (!key()) throw new Error("CoinGecko is not configured");
  if (!isAddress(address)) return [];
  const response = await gecko<ResponseData<Resource<TradeAttributes>[]>>(`${network}/tokens/${address}/trades`, {}, 30);
  return response.data.flatMap(({ id, attributes: trade }) => {
    const time = Date.parse(trade.block_timestamp ?? "");
    if (!Number.isFinite(time) || trade.is_anomalous) return [];
    const side = trade.to_token_address === address ? "Buy" : trade.from_token_address === address ? "Sell" : null;
    if (!side) return [];
    return [{
      id, time, side,
      wallet: trade.tx_from_address && isAddress(trade.tx_from_address) ? trade.tx_from_address : null,
      venue: trade.pool_dex?.replaceAll("_", " ") || "—",
      usd: number(trade.volume_in_usd),
    }];
  }).sort((a, b) => b.time - a.time).slice(0, 10);
}
