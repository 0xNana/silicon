import { feedOptions, getFeed } from "@/lib/coingecko";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const feed = await getFeed(feedOptions(params), params.get("proof") === "1");
  return Response.json(feed, { status: feed.error ? 503 : 200 });
}
