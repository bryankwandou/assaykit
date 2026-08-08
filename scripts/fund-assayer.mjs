/**
 * Moves a small amount of devnet SOL into the attestation authority so it can
 * pay memo transaction fees.
 *
 * The funding key never enters this repository. Supply it at run time:
 *
 *   FUNDER_SEED_HEX=<64-char hex seed> node scripts/fund-assayer.mjs
 *
 * Devnet only. Do not point this at a key that holds mainnet value.
 */
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import { readFileSync } from "node:fs";

const AMOUNT_SOL = Number(process.env.FUND_AMOUNT_SOL ?? "0.5");

function loadEnvLocal() {
  try {
    for (const line of readFileSync(".env.local", "utf8").split("\n")) {
      const eq = line.indexOf("=");
      if (eq < 1 || line.trimStart().startsWith("#")) continue;
      const k = line.slice(0, eq).trim();
      if (!process.env[k]) process.env[k] = line.slice(eq + 1).trim();
    }
  } catch {
    /* .env.local is optional */
  }
}

loadEnvLocal();

const target = process.env.NEXT_PUBLIC_ASSAYER_PUBKEY;
if (!target) {
  console.error("NEXT_PUBLIC_ASSAYER_PUBKEY is missing. Run `node scripts/keygen.mjs` first.");
  process.exit(1);
}

const seedHex = process.env.FUNDER_SEED_HEX;
const funderJson = process.env.FUNDER_SECRET_KEY;

let funder;
if (seedHex) {
  funder = Keypair.fromSeed(Buffer.from(seedHex.trim(), "hex"));
} else if (funderJson) {
  funder = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(funderJson)));
} else {
  console.error(
    "Supply a funding key via FUNDER_SEED_HEX (32-byte hex seed) or FUNDER_SECRET_KEY (JSON byte array)."
  );
  process.exit(1);
}

const conn = new Connection(
  process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
  "confirmed"
);
const to = new PublicKey(target);

console.log("Funder    :", funder.publicKey.toBase58());
console.log("Authority :", to.toBase58());

const balance = await conn.getBalance(funder.publicKey);
console.log("Funder balance:", balance / LAMPORTS_PER_SOL, "SOL");
if (balance < AMOUNT_SOL * LAMPORTS_PER_SOL) {
  console.error("Funder does not hold enough devnet SOL.");
  process.exit(1);
}

const tx = new Transaction().add(
  SystemProgram.transfer({
    fromPubkey: funder.publicKey,
    toPubkey: to,
    lamports: Math.round(AMOUNT_SOL * LAMPORTS_PER_SOL),
  })
);

const { blockhash, lastValidBlockHeight } = await conn.getLatestBlockhash();
tx.recentBlockhash = blockhash;
tx.feePayer = funder.publicKey;
tx.sign(funder);

const sig = await conn.sendRawTransaction(tx.serialize());
await conn.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, "confirmed");

console.log("Transfer confirmed:", sig);
console.log("Explorer:", `https://explorer.solana.com/tx/${sig}?cluster=devnet`);
console.log("Authority balance:", (await conn.getBalance(to)) / LAMPORTS_PER_SOL, "SOL");
