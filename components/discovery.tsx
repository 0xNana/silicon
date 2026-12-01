"use client";

import { Activity, ArrowDownUp, ArrowRight, ChevronDown, ChevronLeft, ChevronRight, CircleAlert, Droplets, Flame, Radio, RefreshCw, Search, SlidersHorizontal, Sparkles, TrendingUp, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { emptyFilters, isAddress, usd, type Feed, type Filters, type Sort, type Tab } from "@/lib/market";
import { PoolTable } from "./pool-table";
import { Button } from "./ui/button";

const tabs = [
  { value: "new", label: "New Pools", icon: Sparkles },
  { value: "trending", label: "Trending", icon: TrendingUp },
  { value: "hot", label: "Hot (24h)", icon: Flame },
] as const;
const filterFields = [
  ["minLiquidity", "Min liquidity (USD)", "0"], ["maxLiquidity", "Max liquidity (USD)", "Any"],
  ["volume", "Min 24h volume (USD)", "0"], ["score", "Min GT Score", "0"], ["holders", "Max Top 10 (%)", "100"],
] as const;
const defaults = { tab: "new" as Tab, sort: "default" as Sort, page: 1, filters: emptyFilters };

export function Discovery({ initial }: { initial: Feed }) {
  const [feed, setFeed] = useState(initial);
  const [options, setOptions] = useState(defaults);
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState<string>();
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(emptyFilters);
  const [filterError, setFilterError] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const request = useRef<AbortController | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);

  const load = useCallback(async (next: typeof defaults) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setRequestError(undefined);
    const params = new URLSearchParams({ tab: next.tab, sort: next.sort, page: String(next.page) });
    for (const [field, value] of Object.entries(next.filters)) if (value) params.set(field, value);
    try {
      const response = await fetch(`/api/pools?${params}`, { signal: controller.signal, cache: "no-store" });
      const data: Feed = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok || data.error) throw new Error(data.error ?? "The feed could not be refreshed.");
      setOptions(next);
      setFeed(data);
    } catch (error) {
      if (!controller.signal.aborted) setRequestError(error instanceof Error ? error.message : "The feed could not be refreshed.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("keydown", shortcut);
      request.current?.abort();
    };
  }, []);
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") void load(options); }, 90_000);
    return () => clearInterval(timer);
  }, [load, options]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.minLiquidity && draft.maxLiquidity && Number(draft.minLiquidity) > Number(draft.maxLiquidity)) {
      setFilterError("Maximum liquidity must be at least the minimum.");
      return;
    }
    setShowFilters(false);
    void load({ ...options, filters: draft, page: 1 });
  }

  const query = search.trim().toLowerCase();
  const shown = feed.pools.filter(pool => [pool.name, pool.symbol, pool.address, pool.id].some(value => value.toLowerCase().includes(query)));
  const count = Object.values(options.filters).filter(Boolean).length;
  const total = (field: "volume" | "liquidity") => {
    const values = feed.pools.flatMap(pool => pool[field] === null ? [] : [pool[field]]);
    return values.length ? usd(values.reduce((sum, value) => sum + value, 0), true) : "—";
  };
  const latest = feed.pools.filter(pool => pool.created !== null && feed.updated - pool.created < 3_600_000).length;
  const error = requestError ?? feed.error;

  return <>
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-art" aria-hidden="true" />
      <div className="hero-content">
        <div className="eyebrow"><Radio size={15} /> SOLANA MARKET INTELLIGENCE</div>
        <h1 id="hero-title">Discover the<br /><em>long tail.</em></h1>
        <p>Find fresh launches and trending pools across Solana. Read the liquidity, momentum, and holder signals before you dive in.</p>
      </div>
      <span className="hero-status" data-error={error ? true : undefined}><i /> {error ? "FEED UNAVAILABLE" : "LIVE FEED"}</span>
    </section>
    <section className="overview" aria-label="Current feed overview">
      {([
        [Activity, "Pools in view", feed.pools.length || (error ? "—" : "0"), "violet"],
        [Droplets, "Pool liquidity", total("liquidity"), "blue"],
        [TrendingUp, "24h pool volume", total("volume"), "green"],
        [Sparkles, "Launched in last hour", error && !feed.pools.length ? "—" : latest, "amber"],
      ] as const).map(([Icon, label, value, color]) => <div className="stat panel" key={label}>
        <span className={`stat-icon ${color}`}><Icon size={17} /></span><div><span>{label}</span><strong>{value}</strong></div>
      </div>)}
    </section>
    <section className="discovery" aria-labelledby="pools-title">
      <div className="section-heading"><div><h2 id="pools-title">Pool Discovery</h2><p>Explore the latest activity across Solana DEXs.</p></div>
        <div className="feed-status" data-error={error ? true : undefined}><i />{error ? "Connection issue" : "Updates every 90s"}
          <Button className={`icon-button ${loading ? "refreshing" : ""}`} aria-label="Refresh pools" disabled={loading} onClick={() => void load(options)}><RefreshCw size={15} /></Button>
        </div>
      </div>
      <div className="panel feed-panel" aria-busy={loading}>
        <div className="toolbar">
          <div className="tabs" aria-label="Discovery feed" role="group">{tabs.map(({ value, label, icon: Icon }) =>
            <button type="button" aria-pressed={options.tab === value} className={options.tab === value ? "selected" : ""} key={value}
              onClick={() => void load({ ...options, tab: value, page: 1 })}><Icon size={15} />{label}</button>)}</div>
          <div className="tools">
            <label className="search"><Search size={15} /><input ref={searchInput} type="search" placeholder="Find a token…" aria-label="Find a token on this page" value={search} onChange={event => setSearch(event.target.value)} />{search ? <button aria-label="Clear search" onClick={() => setSearch("")}><X size={14} /></button> : <kbd>⌘ K</kbd>}</label>
            <Button aria-expanded={showFilters} aria-controls="pool-filters" className={count ? "filter-active" : ""} onClick={() => {
              setDraft(options.filters); setFilterError(""); setShowFilters(!showFilters);
            }}><SlidersHorizontal size={15} /> Filters {count > 0 && <span className="filter-count">{count}</span>}</Button>
            <label className="sort"><ArrowDownUp size={15} /><select aria-label="Sort pools" value={options.sort} onChange={event => void load({ ...options, sort: event.target.value as Sort, page: 1 })}>
              <option value="default">Sort</option><option value="newest">Newest</option><option value="volume">Volume</option><option value="liquidity">Liquidity</option><option value="change">Price change</option>
            </select><ChevronDown size={12} /></label>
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
            <Button onClick={() => { setDraft(emptyFilters); setFilterError(""); setShowFilters(false); void load({ ...options, filters: emptyFilters, page: 1 }); }}>Reset</Button>
            <Button type="submit" className="primary">Apply filters</Button>
          </div>
        </form>}
        {error && <div className="feed-alert" role="alert"><CircleAlert size={17} />{error}</div>}
        {feed.limited && <div className="feed-alert"><CircleAlert size={17} />Some token scores or holder figures are temporarily unavailable.</div>}
        {shown.length ? <PoolTable pools={shown} now={feed.updated} /> : <div className="empty"><Search size={25} /><h3>{error ? "Feed unavailable" : "No matching pools"}</h3><p>{error ? "Refresh to try again." : query ? "Search matches tokens on the current page." : "Try a different feed or broaden your filters."}</p>
          {isAddress(search.trim()) && <Button asChild><Link href={`/token/${search.trim()}`}>Open token <ArrowRight size={14} /></Link></Button>}</div>}
        <div className="table-footer"><span>{loading ? "Updating pools…" : `${shown.length} ${shown.length === 1 ? "pool" : "pools"} · Page ${options.page}`}</span>
          <div><Button disabled={options.page <= 1 || loading} aria-label="Previous page" onClick={() => void load({ ...options, page: options.page - 1 })}><ChevronLeft size={15} /></Button>
          <Button disabled={!feed.more || loading} aria-label="Next page" onClick={() => void load({ ...options, page: options.page + 1 })}><ChevronRight size={15} /></Button></div>
        </div>
      </div>
    </section>
  </>;
}
