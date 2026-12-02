"use client";

import { ArrowDownUp, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Download, RefreshCw, Search, SlidersHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { emptyFilters, isAddress, tokenHref, type Feed, type Filters, type Sort, type Tab } from "@/lib/market";
import { feedQuery, marketSummary, type FeedOptions } from "@/lib/market-workspace";
import { downloadPools } from "@/lib/export-pools";
import { PoolLandscape } from "./pool-landscape";
import { TokenFinder } from "./token-finder";
import { PoolTable } from "./pool-table";
import { Button } from "./ui/button";

const tabs: { value: Tab; label: string }[] = [
  { value: "new", label: "New pools" }, { value: "trending", label: "Trending" }, { value: "hot", label: "Hot (24h)" },
];
const filterFields = [
  ["minLiquidity", "Min liquidity (USD)", "0"], ["maxLiquidity", "Max liquidity (USD)", "Any"],
  ["volume", "Min 24h volume (USD)", "0"], ["score", "Min CoinGecko score", "0"], ["holders", "Max top 10 holders (%)", "100"],
] as const;

export function Discovery({ initial, initialOptions, research = false }: { initial: Feed; initialOptions: FeedOptions; research?: boolean }) {
  const [feed, setFeed] = useState(initial);
  const [options, setOptions] = useState(initialOptions);
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState<string>();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(initialOptions.filters);
  const [filterError, setFilterError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async (next: FeedOptions, updateUrl = true) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setRequestError(undefined);
    const params = feedQuery(next);
    const requestParams = new URLSearchParams(params);
    if (research) requestParams.set("proof", "1");
    try {
      const response = await fetch(`/api/pools?${requestParams}`, { signal: controller.signal, cache: "no-store" });
      const data: Feed = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok || data.error) throw new Error(data.error ?? "The feed could not be refreshed.");
      setFeed(data);
      if (updateUrl) {
        setOptions(next);
        const query = params.toString();
        if (window.location.search !== `?${query}`) window.history.replaceState(null, "", `${window.location.pathname}?${query}`);
      }
    } catch (error) {
      if (!controller.signal.aborted) setRequestError(error instanceof Error ? error.message : "The feed could not be refreshed.");
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        request.current = null;
      }
    }
  }, [research]);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!request.current && document.visibilityState === "visible") void load(options, false);
    }, 90_000);
    return () => clearInterval(timer);
  }, [load, options]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.minLiquidity && draft.maxLiquidity && Number(draft.minLiquidity) > Number(draft.maxLiquidity)) {
      setFilterError("Maximum liquidity must be at least the minimum.");
      return;
    }
    setShowFilters(false);
    const filters = { ...draft };
    for (const key of Object.keys(filters) as (keyof Filters)[]) {
      if (filters[key] !== "") filters[key] = String(Number(Number(filters[key]).toFixed(4)));
    }
    void load({ ...options, filters, page: 1 });
  }

  const query = search.trim().toLowerCase();
  const shown = useMemo(() => feed.pools.filter(pool => [pool.name, pool.symbol, pool.address, pool.id].some(value => value.toLowerCase().includes(query))), [feed.pools, query]);
  const count = Object.values(options.filters).filter(Boolean).length;
  const error = requestError ?? feed.error;
  const summary = research ? null : marketSummary(shown);
  const timestamp = new Date(feed.updated).toISOString();

  return <div className="workspace-page">
    <header className="workspace-heading">
      <div><h1>{research ? "Research" : "Markets"}</h1>
        <p>{research ? "Compare up to three pools on liquidity, trading activity, and ownership." : "Discover and screen live Solana pools."}</p></div>
      <div className="workspace-actions">
        <TokenFinder pools={feed.pools} />
        {!research && <Button asChild className="primary"><Link href={`/app?${feedQuery(options)}`}>Compare this feed <ArrowRight size={15} /></Link></Button>}
      </div>
    </header>
    {summary && <dl className="workspace-summary" aria-label="Current page summary">
      <div><dt>Liquidity</dt><dd>{summary.liquidity}</dd></div>
      <div><dt>24h volume</dt><dd>{summary.volume}</dd></div>
      <div><dt>Pools up</dt><dd>{summary.priced ? <>{summary.gainers}<small> / {summary.priced}</small></> : "—"}</dd></div>
      <div><dt>Buy share</dt><dd>{summary.buyShare}</dd></div>
    </dl>}
    <section className="panel feed-panel" aria-label={research ? "Research feed controls" : "Solana pool feed"} aria-busy={loading}>
      <div className="toolbar workspace-toolbar">
        <div className="tabs" aria-label="Pool feed" role="group">{tabs.map(({ value, label }) =>
          <button type="button" aria-pressed={options.tab === value} className={options.tab === value ? "selected" : ""} key={value}
            onClick={() => void load({ ...options, tab: value, page: 1 })}>{label}</button>)}</div>
        <div className="tools workspace-tools">
          <label className="search"><Search size={15} /><input type="search" placeholder="Filter this page" aria-label="Filter pools on this page" value={search} onChange={event => setSearch(event.target.value)} />{search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><X size={14} /></button>}</label>
          <Button aria-expanded={showFilters} aria-controls={showFilters ? "pool-filters" : undefined} className={count ? "filter-active" : ""} onClick={() => {
            setDraft(options.filters); setFilterError(""); setShowFilters(!showFilters);
          }}><SlidersHorizontal size={15} /> Filters {count > 0 && <span className="filter-count">{count}</span>}</Button>
          <label className="sort"><ArrowDownUp size={15} /><select aria-label="Sort pools" value={options.sort} onChange={event => void load({ ...options, sort: event.target.value as Sort, page: 1 })}>
            <option value="default">Sort</option><option value="newest">Newest</option><option value="volume">Volume</option><option value="liquidity">Liquidity</option><option value="change">Price change</option>
          </select><ChevronDown size={12} /></label>
          <Button className={`icon-button ${loading ? "refreshing" : ""}`} aria-label="Refresh pools" disabled={loading} onClick={() => void load(options, false)}><RefreshCw size={15} /></Button>
        </div>
      </div>
      {showFilters && <form className="filter-form" id="pool-filters" onSubmit={applyFilters}>
        <div className="filter-grid"><label>Pool age<select autoFocus value={draft.age} onChange={event => setDraft({ ...draft, age: event.target.value })}>
          <option value="">Any age</option><option value="1">Under 1 hour</option><option value="6">Under 6 hours</option><option value="24">Under 24 hours</option><option value="168">Under 7 days</option>
        </select></label>
        {filterFields.map(([field, label, placeholder]) => <label key={field}>{label}<input type="number" min="0" step=".0001"
          max={field === "score" || field === "holders" ? 100 : 1e12} placeholder={placeholder} value={draft[field]}
          onChange={event => setDraft({ ...draft, [field]: event.target.value })} /></label>)}</div>
        <div className="filter-actions">{filterError && <span className="negative" role="alert">{filterError}</span>}
          <Button onClick={() => {
            setDraft(emptyFilters); setFilterError(""); setShowFilters(false); void load({ ...options, filters: emptyFilters, page: 1 });
          }}>Reset</Button>
          <Button type="submit" className="primary">Apply filters</Button>
        </div>
      </form>}
      {error && <div className="feed-alert" role="alert"><CircleAlert size={17} />{error}{feed.pools.length ? " Showing the last successful feed." : ""}</div>}
      {feed.limited && !research && <div className="feed-alert"><CircleAlert size={17} />Some scores or holder figures are unavailable.</div>}
      {!research && (shown.length ? <PoolTable pools={shown} now={feed.updated} /> : <div className="empty"><Search size={25} /><h2>{error ? "Feed unavailable" : "No matching pools"}</h2>
        <p>{error ? "Refresh to try again." : "Try another feed or broaden your filters."}</p>
        {isAddress(search.trim()) && <Button asChild><Link href={tokenHref({ address: search.trim() })}>Open token <ArrowRight size={14} /></Link></Button>}</div>)}
      <div className="table-footer workspace-feed-footer">
        <span role="status">{loading ? "Updating pools…" : `Page ${options.page} · ${shown.length} ${shown.length === 1 ? "pool" : "pools"}`}</span>
        {!error && <time dateTime={timestamp}>Checked {timestamp.slice(11, 16)} UTC</time>}
        <div>
          {!research && <Button disabled={!shown.length} onClick={() => downloadPools(shown, feed.updated)}><Download size={14} /> CSV</Button>}
          <Button disabled={options.page <= 1 || loading} aria-label="Previous page" onClick={() => void load({ ...options, page: options.page - 1 })}><ChevronLeft size={15} /></Button>
          <Button disabled={!feed.more || loading} aria-label="Next page" onClick={() => void load({ ...options, page: options.page + 1 })}><ChevronRight size={15} /></Button>
        </div>
      </div>
    </section>
    {research && <PoolLandscape pools={shown} now={feed.updated} proofs={feed.proofs} />}
  </div>;
}
