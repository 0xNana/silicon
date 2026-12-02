"use client";

import { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, createChart, HistogramSeries, type UTCTimestamp } from "lightweight-charts";
import { usd, type Candle, type Interval } from "@/lib/market";

const intervals: Interval[] = ["1m", "5m", "1h"];

export function PriceChart({ address, initial }: { address: string; initial?: Candle[] }) {
  const [interval, setInterval] = useState<Interval>("5m");
  const [data, setData] = useState<Partial<Record<Interval, Candle[]>>>({ "5m": initial });
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [hovered, setHovered] = useState<Candle>();
  const chartNode = useRef<HTMLDivElement>(null);
  const candles = data[interval];
  const current = hovered ?? candles?.at(-1);

  useEffect(() => {
    if (candles !== undefined) return;
    const controller = new AbortController();
    fetch(`/api/chart/${address}?interval=${interval}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Price history could not be loaded.");
        return response.json() as Promise<{ candles: Candle[] }>;
      })
      .then(({ candles }) => setData(previous => ({ ...previous, [interval]: candles })))
      .catch(() => { if (!controller.signal.aborted) setError("Price history could not be loaded."); });
    return () => controller.abort();
  }, [address, interval, candles, attempt]);

  useEffect(() => {
    const element = chartNode.current;
    if (!element || !candles?.length) return;
    const chart = createChart(element, {
      autoSize: true, height: 340,
      layout: { background: { type: ColorType.Solid, color: "#151210" }, textColor: "#b9aa97", attributionLogo: true },
      grid: { vertLines: { color: "#252018" }, horzLines: { color: "#2d261e" } },
      rightPriceScale: { borderColor: "#44382a", scaleMargins: { top: .12, bottom: .26 } },
      timeScale: { borderColor: "#44382a", timeVisible: true },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#b0dea0", downColor: "#fc8095", borderVisible: false, wickUpColor: "#b0dea0", wickDownColor: "#fc8095",
      priceFormat: { type: "custom", minMove: 1e-12, formatter: (value: number) => usd(value) },
    });
    const volume = chart.addSeries(HistogramSeries, { priceScaleId: "", priceFormat: { type: "volume" }, priceLineVisible: false, lastValueVisible: false });
    volume.priceScale().applyOptions({ scaleMargins: { top: .82, bottom: 0 } });
    series.setData(candles.map(([time, open, high, low, close]) => ({ time: time as UTCTimestamp, open, high, low, close })));
    volume.setData(candles.map(([time, open, , , close, value]) => ({ time: time as UTCTimestamp, value, color: close >= open ? "#688753" : "#824653" })));
    const timeToCandle = new Map(candles.map(candle => [candle[0], candle]));
    chart.subscribeCrosshairMove(({ time }) => setHovered(typeof time === "number" ? timeToCandle.get(time) : undefined));
    chart.timeScale().fitContent();
    return () => chart.remove();
  }, [candles]);

  return <section className="panel chart-panel" aria-labelledby="chart-title">
    <div className="card-heading"><div><h2 id="chart-title">Price history</h2><p>USD candlesticks and trading volume</p></div>
      <div className="tabs compact-tabs" aria-label="Chart interval" role="group">{intervals.map(value => <button type="button" key={value} className={value === interval ? "selected" : ""}
        aria-pressed={value === interval} onClick={() => { setHovered(undefined); setError(""); setInterval(value); }}>{value}</button>)}</div>
    </div>
    {current && <div className="candle-values" aria-label="Candle values">
      {[["O", current[1]], ["H", current[2]], ["L", current[3]], ["C", current[4]], ["Vol", current[5]]].map(([label, value]) => <span key={label}>{label} <strong>{usd(Number(value))}</strong></span>)}
    </div>}
    {candles?.length ? <div className="chart" ref={chartNode} role="img" aria-label={`${interval} USD candlestick and volume chart`} />
      : <div className="empty chart" role="status">{error ? <>{error}<button type="button" className="button" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</button></> : candles ? "No trades recorded for this interval." : "Loading price history…"}</div>}
  </section>;
}
