import { getCandles } from "@/lib/coingecko";
import { isAddress } from "@/lib/market";

export async function GET(request: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const interval = new URL(request.url).searchParams.get("interval") ?? "5m";
  if (!isAddress(address) || (interval !== "1m" && interval !== "5m" && interval !== "1h")) {
    return Response.json({ error: "Invalid address or interval" }, { status: 400 });
  }
  try {
    return Response.json({ candles: await getCandles(address, interval) });
  } catch {
    return Response.json({ error: "Price history is temporarily unavailable" }, { status: 503 });
  }
}
