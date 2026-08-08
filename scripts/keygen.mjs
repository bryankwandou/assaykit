/**
 * Generates a fresh devnet keypair for the attestation authority and requests
 * an airdrop. This key signs attestation memos only; it never holds value and
 * never touches mainnet.
 */
import { Keypair, Connection, LAMPORTS_PER_SOL } from "@solana/web3.js";

const kp = Keypair.generate();
const secret = JSON.stringify(Array.from(kp.secretKey));

console.log("Public key :", kp.publicKey.toBase58());
console.log("");
console.log("Add these to .env.local (never commit them):");
console.log("");
console.log(`ASSAYER_SECRET_KEY=${secret}`);
console.log(`NEXT_PUBLIC_ASSAYER_PUBKEY=${kp.publicKey.toBase58()}`);
console.log("");

const conn = new Connection("https://api.devnet.solana.com", "confirmed");
try {
  const sig = await conn.requestAirdrop(kp.publicKey, LAMPORTS_PER_SOL);
  await conn.confirmTransaction(sig, "confirmed");
  const bal = await conn.getBalance(kp.publicKey);
  console.log(`Airdrop confirmed. Balance: ${bal / LAMPORTS_PER_SOL} SOL`);
} catch (err) {
  console.log("Airdrop failed (devnet faucets rate-limit heavily).");
  console.log("Fund manually at https://faucet.solana.com using the public key above.");
  console.log("Reason:", err.message);
}
