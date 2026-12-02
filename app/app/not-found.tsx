import Link from "next/link";

export default function WorkspaceNotFound() {
  return <div className="subpage"><section className="panel empty">
    <h1>Page not found</h1>
    <Link className="button primary" href="/app/markets">Back to Markets</Link>
  </section></div>;
}
