import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

/** SPL Memo v2. Attestations are memo instructions signed by the assayer key. */
export const MEMO_PROGRAM_ID = new PublicKey(
  "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
);

export const DEVNET_RPC =
  process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com";

export const ATTESTATION_PREFIX = "assaykit:v1";

export interface Attestation {
  digest: string;
  purity: number;
  verdict: string;
  kind: string;
  rulepack: string;
}

export interface AttestationRecord extends Attestation {
  signature: string;
  slot: number;
  blockTime: number | null;
  explorer: string;
}

/**
 * Attestations are stored as a single pipe-delimited memo so that anyone can
 * verify one with a plain RPC call and no knowledge of this codebase. Keeping
 * the encoding boring is the point: a trust record nobody can read
 * independently is not a trust record.
 */
export function encodeAttestation(a: Attestation): string {
  return [
    ATTESTATION_PREFIX,
    a.digest,
    String(a.purity),
    a.verdict,
    a.kind,
    a.rulepack,
  ].join("|");
}

export function decodeAttestation(memo: string): Attestation | null {
  const parts = memo.trim().split("|");
  if (parts.length < 6 || parts[0] !== ATTESTATION_PREFIX) return null;
  const purity = Number(parts[2]);
  if (!/^[0-9a-f]{64}$/.test(parts[1]) || Number.isNaN(purity)) return null;
  return {
    digest: parts[1],
    purity,
    verdict: parts[3],
    kind: parts[4],
    rulepack: parts[5],
  };
}

export function explorerUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function assayerKeypair(): Keypair {
  const raw = process.env.ASSAYER_SECRET_KEY;
  if (!raw) {
    throw new Error(
      "ASSAYER_SECRET_KEY is not set. Generate a devnet keypair with `npm run keygen` and add it to the environment."
    );
  }
  const secret = Uint8Array.from(JSON.parse(raw) as number[]);
  return Keypair.fromSecretKey(secret);
}

export function connection(): Connection {
  return new Connection(DEVNET_RPC, "confirmed");
}

/** Publishes one attestation to devnet and returns the confirmed signature. */
export async function publishAttestation(
  a: Attestation
): Promise<AttestationRecord> {
  const conn = connection();
  const payer = assayerKeypair();

  const ix = new TransactionInstruction({
    keys: [{ pubkey: payer.publicKey, isSigner: true, isWritable: true }],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(encodeAttestation(a), "utf8"),
  });

  const tx = new Transaction().add(ix);
  const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer.publicKey;
  tx.sign(payer);

  const signature = await conn.sendRawTransaction(tx.serialize(), {
    skipPreflight: false,
    maxRetries: 3,
  });
  await conn.confirmTransaction(
    { signature, blockhash, lastValidBlockHeight },
    "confirmed"
  );

  const parsed = await conn.getTransaction(signature, {
    maxSupportedTransactionVersion: 0,
  });

  return {
    ...a,
    signature,
    slot: parsed?.slot ?? 0,
    blockTime: parsed?.blockTime ?? null,
    explorer: explorerUrl(signature),
  };
}

/**
 * Reads attestations back off the chain by walking the assayer's signature
 * history. Anyone can run this against a public RPC without trusting us.
 */
export async function readAttestations(limit = 25): Promise<AttestationRecord[]> {
  const conn = connection();
  const authority = attestationAuthority();
  if (!authority) return [];

  const sigs = await conn.getSignaturesForAddress(authority, { limit });
  const out: AttestationRecord[] = [];

  for (const s of sigs) {
    if (s.err) continue;
    const tx = await conn.getTransaction(s.signature, {
      maxSupportedTransactionVersion: 0,
    });
    if (!tx) continue;

    const logs = tx.meta?.logMessages ?? [];
    const memoLog = logs.find((l) => l.includes(ATTESTATION_PREFIX));
    if (!memoLog) continue;

    const start = memoLog.indexOf(ATTESTATION_PREFIX);
    const raw = memoLog.slice(start).replace(/"\]?$/, "");
    const decoded = decodeAttestation(raw);
    if (!decoded) continue;

    out.push({
      ...decoded,
      signature: s.signature,
      slot: tx.slot,
      blockTime: tx.blockTime ?? null,
      explorer: explorerUrl(s.signature),
    });
  }

  return out;
}

/** The public key whose memo history is the registry. Safe to expose. */
export function attestationAuthority(): PublicKey | null {
  const pk = process.env.NEXT_PUBLIC_ASSAYER_PUBKEY;
  if (pk) {
    try {
      return new PublicKey(pk);
    } catch {
      return null;
    }
  }
  try {
    return assayerKeypair().publicKey;
  } catch {
    return null;
  }
}
