import { connection } from "next/server";
import { Discovery } from "@/components/discovery";
import { feedOptions, getFeed } from "@/lib/coingecko";

export default async function Home() {
  await connection();
  const feed = await getFeed(feedOptions(new URLSearchParams()));
  return <Discovery initial={feed} />;
}
