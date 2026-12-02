import Link from "next/link";
export default function NotFound() {
  return <main id="main" className="landing-wrap subpage" tabIndex={-1}><div className="panel empty"><h1>Page not found</h1><Link className="button primary" href="/app/markets">Back to Markets</Link></div></main>;
}
