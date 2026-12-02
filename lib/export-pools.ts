import type { Pool } from "./market";

export function downloadPools(pools: Pool[], updated: number) {
  const textCell = (value: string) => `"${(/^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value).replaceAll('"', '""')}"`;
  const timestamp = new Date(updated).toISOString();
  const rows = ["checked_utc,pool,mint,symbol,venue,liquidity_usd,volume_24h_usd,price_change_24h_pct,buys_24h,sells_24h,top_10_holder_pct,source", ...pools.map(pool =>
    [timestamp, textCell(pool.id), textCell(pool.address), textCell(pool.symbol), textCell(pool.dex), pool.liquidity, pool.volume,
      pool.change, pool.buys, pool.sells, pool.concentration, "CoinGecko API"].join(","))];
  const url = URL.createObjectURL(new Blob([rows.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `silicon-solana-${timestamp.slice(0, 16).replaceAll(":", "-")}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
