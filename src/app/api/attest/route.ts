import { NextResponse } from "next/server";
import { publishAttestation, readAttestations, attestationAuthority } from "@/lib/solana/attest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Publishes an attestation for an already-completed assay. */
export async function POST(req: Request) {
  let body: { digest?: unknown; purity?: unknown; verdict?: unknown; kind?: unknown; rulepack?: unknown };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const { digest, purity, verdict, kind, rulepack } = body;

  if (typeof digest !== "string" || !/^[0-9a-f]{64}$/.test(digest)) {
    return NextResponse.json(
      { error: "`digest` must be a 64-character sha256 hex string." },
      { status: 400 }
    );
  }
  if (typeof purity !== "number" || purity < 0 || purity > 100) {
    return NextResponse.json({ error: "`purity` must be between 0 and 100." }, { status: 400 });
  }
  if (typeof verdict !== "string" || !["pass", "warn", "fail"].includes(verdict)) {
    return NextResponse.json({ error: "`verdict` must be pass, warn, or fail." }, { status: 400 });
  }

  try {
    const record = await publishAttestation({
      digest,
      purity: Math.round(purity),
      verdict,
      kind: typeof kind === "string" ? kind.slice(0, 16) : "unknown",
      rulepack: typeof rulepack === "string" ? rulepack.slice(0, 16) : "unknown",
    });
    return NextResponse.json(record);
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
