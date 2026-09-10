import { NextResponse } from "next/server";
import { publishAttestation, readAttestations, attestationAuthority } from "@/lib/solana/attest";
import { assay } from "@/lib/scanner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SOURCE_BYTES = 400_000;

/**
 * Publishes an attestation over bytes this server assayed itself.
 *
 * The caller sends the artifact, not a verdict. An earlier version accepted a
 * digest and a verdict from the client and signed them, which meant the
 * authority endorsed claims it had never checked — anyone could have had a
 * malicious artifact recorded as "pass 100" under our own key. A signature over
 * an unverified claim is worth less than no signature, because it carries the
 * appearance of having been checked.
 *
 * So the verdict is computed here and only the computed values are published.
 * Anything verdict-shaped in the request body is ignored rather than trusted.
 */
export async function POST(req: Request) {
  let body: { source?: unknown; filename?: unknown };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const { source, filename } = body;

  if (typeof source !== "string" || source.trim().length === 0) {
    return NextResponse.json(
      {
        error:
          "`source` is required: attestation covers bytes this server assayed. Sending a digest or a verdict alone is no longer accepted, because the authority cannot sign a result it did not compute.",
      },
      { status: 400 }
    );
  }
  if (source.length > MAX_SOURCE_BYTES) {
    return NextResponse.json(
      { error: `Artifact is larger than ${MAX_SOURCE_BYTES} bytes.` },
      { status: 413 }
    );
  }

  try {
    const report = await assay({
      source,
      filename: typeof filename === "string" ? filename.slice(0, 120) : undefined,
    });

    const record = await publishAttestation({
      digest: report.digest,
      purity: report.purity,
      verdict: report.verdict,
      kind: report.kind,
      rulepack: report.rulepack,
    });
    return NextResponse.json({ ...record, findings: report.findings.length });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Attestation failed.";
    // A funding shortfall is the common case and deserves a usable message.
    const funded = !/insufficient|Attempt to debit/i.test(message);
    return NextResponse.json(
      {
        error: funded
          ? message
          : "The attestation authority holds no devnet SOL. Fund it, then retry.",
        authority: attestationAuthority()?.toBase58() ?? null,
      },
      { status: 503 }
    );
  }
}

/** The public registry: attestations read straight back off devnet. */
export async function GET() {
  const authority = attestationAuthority();
  if (!authority) {
    return NextResponse.json({ authority: null, records: [] });
  }

  try {
    const records = await readAttestations(25);
    return NextResponse.json({ authority: authority.toBase58(), records });
  } catch (err) {
    return NextResponse.json(
      {
        authority: authority.toBase58(),
        records: [],
        error: err instanceof Error ? err.message : "Could not reach the RPC endpoint.",
      },
      { status: 200 }
    );
  }
}
