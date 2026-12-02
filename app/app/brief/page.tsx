import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { PoolComparison } from "@/components/pool-comparison";
import { ProofVerdict } from "@/components/proof-evidence";
import { checkedLabel, type BriefSnapshot } from "@/lib/proof-brief";
import { verifyProof } from "@/lib/proof-signing";

export const metadata = { title: "Proof brief", robots: { index: false, follow: false } };

export default async function BriefPage({ searchParams }: { searchParams: Promise<{ pool?: string | string[] }> }) {
  const { pool } = await searchParams;
  const proofs = typeof pool === "string" ? [pool] : pool ?? [];
  const snapshots = proofs.length <= 3 ? proofs.map(verifyProof) : [];
  const valid = snapshots.length > 0 && snapshots.every((entry): entry is BriefSnapshot => entry !== null)
    && new Set(snapshots.map(entry => entry?.id)).size === snapshots.length;
  return <div className="workspace-page shared-brief">
    <Link href="/app" className="back"><ArrowLeft size={16} aria-hidden="true" /> Back to Research</Link>
    <header className="workspace-heading"><div><h1>Proof brief</h1>
      {valid && <p><ShieldCheck size={15} aria-hidden="true" /> Verified Solana feed snapshot · Latest check {checkedLabel(Math.max(...snapshots.map(entry => entry.checkedAt)))}</p>}
    </div></header>
    {valid ? <div className="panel">
      <ProofVerdict snapshots={snapshots} />
      <PoolComparison snapshots={snapshots} />
    </div> : <div className="panel empty" role="status"><h2>This brief could not be verified</h2><p>Open the original share link or create a new brief in Research.</p></div>}
  </div>;
}
