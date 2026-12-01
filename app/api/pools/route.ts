import { feedOptions, getFeed } from "@/lib/coingecko";

export async function GET(request: Request) {
  const feed = await getFeed(feedOptions(new URL(request.url).searchParams));
  return Response.json(feed, { status: feed.error ? 503 : 200 });
}
