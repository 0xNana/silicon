import { Discovery } from "@/components/discovery";
import { feedOptions, getFeed } from "@/lib/coingecko";
import { feedSearchParams } from "@/lib/market-workspace";

export const metadata = { title: "Research" };

export default async function Research({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = feedSearchParams(await searchParams);
  if (!params.has("tab")) params.set("tab", "trending");
  const options = feedOptions(params);
  return <Discovery research initial={await getFeed(options, true)} initialOptions={options} />;
}
