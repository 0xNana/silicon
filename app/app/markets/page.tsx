import { Discovery } from "@/components/discovery";
import { feedOptions, getFeed } from "@/lib/coingecko";
import { feedSearchParams } from "@/lib/market-workspace";

export const metadata = { title: "Markets" };

export default async function Markets({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const options = feedOptions(feedSearchParams(await searchParams));
  return <Discovery initial={await getFeed(options)} initialOptions={options} />;
}
