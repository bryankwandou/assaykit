import type { Metadata } from "next";
import { readAttestations, attestationAuthority } from "@/lib/solana/attest";

export const metadata: Metadata = {
  title: "Registry",
  description:
    "Every assay verdict published to Solana devnet, read straight back off the chain.",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

const VERDICT_TONE: Record<string, string> = {
  pass: "text-patina",
  warn: "text-assay",
  fail: "text-ember",
};

export default async function RegistryPage() {
  const authority = attestationAuthority();

  let records: Awaited<ReturnType<typeof readAttestations>> = [];
  let rpcError: string | null = null;

  if (authority) {
    try {
      records = await readAttestations(25);
    } catch (err) {
      rpcError = err instanceof Error ? err.message : "Could not reach the RPC endpoint.";
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <header className="mb-8">
        <h1 className="text-[28px] font-semibold tracking-[-0.025em]">Attestation registry</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ash">
          Each row below is a memo transaction on Solana devnet. This page reads
          them back through a public RPC endpoint, so the same query works from
          anywhere without going through us.
        </p>
      </header>

      {authority ? (
        <div className="mb-6 rounded-lg border border-hairline bg-slate px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.12em] text-ash">
            Assaying authority
          </p>
          <a
            href={`https://explorer.solana.com/address/${authority.toBase58()}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 block break-all font-mono text-[12px] text-bone/80 underline-offset-2 hover:text-bone hover:underline"
          >
            {authority.toBase58()}
          </a>
        </div>
      ) : (
        <p className="rounded-lg border border-hairline px-4 py-3 text-[13.5px] text-ash">
          No attesting key is configured on this deployment, so the registry is
          empty. Generate one with <code className="font-mono">scripts/keygen.mjs</code>.
        </p>
      )}

      {rpcError && (
        <p className="mb-6 rounded-lg border border-hairline px-4 py-3 text-[13px] text-ash">
          The devnet RPC did not answer: {rpcError}
        </p>
      )}

      {authority && !rpcError && records.length === 0 && (
        <div className="rounded-xl border border-dashed border-hairline px-6 py-14 text-center">
          <p className="text-[14px] text-bone/70">Nothing attested yet</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-ash">
            Run an artifact through the console and publish the verdict. It will
            appear here once the transaction confirms.
          </p>
        </div>
      )}

      {records.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-hairline">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-hairline bg-slate text-[10px] uppercase tracking-[0.12em] text-ash">
                <th className="px-4 py-2.5 font-medium">Artifact digest</th>
                <th className="px-4 py-2.5 font-medium">Kind</th>
                <th className="px-4 py-2.5 text-right font-medium">Purity</th>
                <th className="px-4 py-2.5 text-right font-medium">Verdict</th>
                <th className="px-4 py-2.5 text-right font-medium">Tx</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.signature} className="border-b border-hairline last:border-0">
                  <td className="px-4 py-3">
                    <code className="font-mono text-[11.5px] text-bone/80">
                      {r.digest.slice(0, 10)}…{r.digest.slice(-6)}
                    </code>
                    {r.blockTime && (
                      <span className="mt-0.5 block text-[11px] text-ash/70">
                        {new Date(r.blockTime * 1000).toUTCString().slice(5, 22)} UTC
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-ash">{r.kind}</td>
                  <td className="tabular px-4 py-3 text-right font-mono text-[12.5px] text-bone/85">
                    {r.purity}
                  </td>
                  <td
                    className={`px-4 py-3 text-right text-[12.5px] font-medium ${
                      VERDICT_TONE[r.verdict] ?? "text-ash"
                    }`}
                  >
                    {r.verdict}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a
                      href={r.explorer}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[11.5px] text-ash underline-offset-2 hover:text-bone hover:underline"
                    >
                      {r.signature.slice(0, 8)}…
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-10 rounded-xl border border-hairline bg-slate p-5">
        <h2 className="text-[15px] font-medium">Checking a record yourself</h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ash">
          Hash the artifact, then look for that hash in the authority&apos;s memo
          history. If the file you hold produces a different hash than the one on
          chain, it changed after it was assayed.
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-hairline bg-graphite px-3.5 py-3 font-mono text-[11px] leading-relaxed text-bone/75">
{`sha256sum suspicious-server.json
solana transaction-history ${authority?.toBase58() ?? "<authority>"} --url devnet`}
        </pre>
      </section>
    </div>
  );
}
