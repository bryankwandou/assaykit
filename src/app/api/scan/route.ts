import { NextResponse } from "next/server";
import { assay } from "@/lib/scanner";
import type { ArtifactKind } from "@/lib/scanner";

export const runtime = "nodejs";

/** Guards against someone pasting a repository into the box. */
const MAX_BYTES = 512 * 1024;

const KINDS: ArtifactKind[] = ["mcp", "skill", "rules", "manifest", "unknown"];

export async function POST(req: Request) {
  let body: { source?: unknown; filename?: unknown; kind?: unknown };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const source = body.source;
  if (typeof source !== "string" || source.trim().length === 0) {
    return NextResponse.json(
      { error: "Provide the artifact text in a `source` field." },
      { status: 400 }
    );
  }

  if (new TextEncoder().encode(source).length > MAX_BYTES) {
    return NextResponse.json(
      { error: "Artifact exceeds 512 KB. Assay one file at a time." },
      { status: 413 }
    );
  }

  const filename = typeof body.filename === "string" ? body.filename.slice(0, 200) : undefined;
  const kind =
    typeof body.kind === "string" && KINDS.includes(body.kind as ArtifactKind)
      ? (body.kind as ArtifactKind)
      : undefined;

  try {
    const report = await assay({ source, filename, kind });
    return NextResponse.json(report, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Assay failed." },
      { status: 500 }
    );
  }
}
