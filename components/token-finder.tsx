"use client";

import { ArrowUpRight, CornerDownLeft, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { isAddress, tokenHref, usd, type Pool } from "@/lib/market";
import { Avatar } from "./pool-table";

export function TokenFinder({ pools }: { pools: Pool[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const value = query.trim();
  const needle = value.toLowerCase();
  const matches = pools.filter(pool => [pool.symbol, pool.name, pool.address].some(text => text.toLowerCase().includes(needle))).slice(0, 7);
  const mint = isAddress(value) ? value : null;
  const links = matches.map(pool => tokenHref(pool));
  if (mint && !matches.some(pool => pool.address === mint)) links.push(tokenHref({ address: mint }));

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k" || event.defaultPrevented) return;
      event.preventDefault();
      if (dialog.current?.open) {
        input.current?.focus();
      } else {
        dialog.current?.showModal();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  }, []);

  function openResult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const href = links[active] ?? links[0];
    if (!href) return;
    dialog.current?.close();
    router.push(href);
  }

  return <>
    <button type="button" ref={button} className="button finder-trigger" aria-keyshortcuts="Control+K Meta+K" onClick={() => { dialog.current?.showModal(); input.current?.focus(); }}>
      <Search size={16} /> Find token <kbd>⌘ / Ctrl K</kbd>
    </button>
    <dialog className="token-finder" ref={dialog} aria-labelledby="finder-title" onClose={() => { setQuery(""); setActive(0); button.current?.focus(); }}>
      <form onSubmit={openResult}>
        <header><h2 id="finder-title">Find a Solana token</h2><button type="button" className="button icon-button" aria-label="Close token finder" onClick={() => dialog.current?.close()}><X size={17} /></button></header>
        <div className="finder-field"><Search size={17} /><input ref={input} type="search" aria-label="Token name, ticker, or mint address" placeholder="Ticker, token name, or mint address"
          value={query} onChange={event => { setQuery(event.target.value); setActive(0); }} onKeyDown={event => {
            if ((event.key !== "ArrowDown" && event.key !== "ArrowUp") || !links.length) return;
            event.preventDefault();
            const next = (active + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
            setActive(next);
            dialog.current?.querySelectorAll(".finder-results a")[next]?.scrollIntoView({ block: "nearest" });
          }} /></div>
        <div className="finder-results">
          {matches.map((pool, index) => <Link key={pool.id} prefetch={false} href={tokenHref(pool)} data-current={active === index || undefined} onClick={() => dialog.current?.close()}>
            <Avatar pool={pool} /><span><strong>{pool.symbol}</strong><small>{pool.name} · {pool.dex}</small></span>
            <span className="finder-value">{usd(pool.liquidity, true)} <ArrowUpRight size={14} /></span>
          </Link>)}
          {links.length > matches.length && <Link href={links.at(-1)!} prefetch={false} data-current={active === matches.length || undefined} onClick={() => dialog.current?.close()}>
            <span><strong>Open mint address</strong><small>{mint}</small></span><ArrowUpRight size={14} />
          </Link>}
          {!links.length && <p className="muted">No results in this feed. Paste a Solana mint address to open it directly.</p>}
        </div>
        <footer><span>Current feed pools</span><span><CornerDownLeft size={13} /> Open selected result</span></footer>
      </form>
    </dialog>
  </>;
}
