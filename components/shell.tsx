"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowDownRight, LayoutGrid, ScanLine, Star } from "lucide-react";
import { Brand } from "./brand";
import { useWatchlist } from "./watchlist";

const destination = [
  { href: "/app", label: "Research", icon: ScanLine },
  { href: "/app/markets", label: "Markets", icon: LayoutGrid },
  { href: "/app/watchlist", label: "Watchlist", icon: Star },
] as const;

export function AppSidebar() {
  const path = usePathname();
  const count = useWatchlist().length;
  return <header className="app-sidebar">
    <Brand />
    <nav aria-label="Main navigation">
      {destination.map(({ href, label, icon: Icon }) => {
        const exact = path === href;
        const active = exact || (href === "/app" && path === "/app/brief")
          || (href === "/app/markets" && path.startsWith("/app/token/"));
        return <Link href={href} key={href} aria-current={exact ? "page" : undefined} className={active ? "active" : ""}>
          <Icon size={18} aria-hidden="true" /><span>{label}</span>{href === "/app/watchlist" && count > 0 && <small aria-label={`${count} saved`}>{count}</small>}
        </Link>;
      })}
    </nav>
    <a className="sidebar-source" href="#data-source">Data source <ArrowDownRight size={14} aria-hidden="true" /></a>
  </header>;
}
