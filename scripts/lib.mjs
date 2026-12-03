// Outils partagés des scripts testnet (Dev A). Hedera testnet et Sepolia uniquement.
import { Client, PrivateKey } from "@hashgraph/sdk";
import { JsonRpcProvider, Wallet } from "ethers";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";
export const HASHIO = "https://testnet.hashio.io/api";
export const HASHSCAN = "https://hashscan.io/testnet/transaction/";

/** Clés et comptes générés : fichier local, ignoré par git (`state/`). Jamais affiché. */
export const STATE_FILE = resolve(ROOT, process.env.AM_STATE ?? "state/testnet.json");
/** Adresses publiques de la démo, commitées pour le vérificateur et le web. */
export const DEPLOYMENT_FILE = resolve(ROOT, "deployments/testnet.json");

export async function loadJson(file, fallback) {
  try { return JSON.parse(await readFile(file, "utf8")); } catch (e) { if (e.code === "ENOENT") return fallback; throw e; }
}
export async function saveJson(file, value) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
}

export function ecdsaKey(hex) {
  return PrivateKey.fromStringECDSA(hex.trim().replace(/^0x/, ""));
}

/** Identifiant Hedera (0.0.x) d'un compte, à partir de son alias EVM, via le mirror node. */
export async function accountId(evmAddress) {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MIRROR}/accounts/${evmAddress}`, { signal: AbortSignal.timeout(8000) });
    if (res.ok) return (await res.json()).account;
    if (res.status !== 404 && res.status !== 429 && res.status < 500) throw new Error(`mirror HTTP ${res.status}`);
    await delay(2000);
  }
  throw new Error(`compte ${evmAddress} introuvable sur le mirror`);
}

export function hederaClient(id, key) {
  return Client.forTestnet().setOperator(id, key);
}

export const provider = new JsonRpcProvider(HASHIO, undefined, { batchMaxCount: 1 });
export function evmWallet(hexKey) {
  return new Wallet("0x" + hexKey.trim().replace(/^0x/, ""), provider);
}

/** Attend une transaction EVM, affiche son lien HashScan, échoue si elle a échoué. */
export async function confirmed(label, tx) {
  console.log(`${label} ${HASHSCAN}${tx.hash}`);
  const receipt = await tx.wait(1, 120000);
  if (receipt.status !== 1) throw new Error(`${label} : transaction en échec`);
  return receipt;
}

/** Enveloppe des messages HCS (docs/interfaces.md, « Messages HCS »). */
export function envelope(type, body) {
  return JSON.stringify({ type, v: 1, ...body });
}
