// The phone's only secret: a 32-byte seed, encrypted at rest.
// PIN (6+ digits) -> PBKDF2-SHA256 600k -> AES-GCM key. Stored in IndexedDB. No network.
import { entropyToMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

const DB_NAME = "bunker-key";
const STORE = "vault";
const REC = "seed";
export const PBKDF2_ITERATIONS = 600_000;
const AAD = new TextEncoder().encode("bunker-key/v1");

type VaultRecord = { v: 1; iter: number; salt: Uint8Array; iv: Uint8Array; ct: Uint8Array; created: number };

export const PIN_MIN = 6;
export const PIN_MAX = 32;
export const pinProblem = (pin: string): string | null =>
  !/^\d*$/.test(pin) ? "Digits only." : pin.length < PIN_MIN ? `At least ${PIN_MIN} digits.` : pin.length > PIN_MAX ? `At most ${PIN_MAX} digits.` : null;

function openDb(version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = version ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => {
      const db = req.result;
      if (db.objectStoreNames.contains(STORE)) return resolve(db);
      // A database without our store (e.g. created empty): upgrade it once.
      const next = db.version + 1;
      db.close();
      openDb(next).then(resolve, reject);
    };
    req.onerror = () => reject(req.error ?? new Error("IndexedDB unavailable"));
  });
}

async function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function pinKey(pin: string, salt: Uint8Array, iter: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function hasVault(): Promise<boolean> {
  return (await idb("readonly", (s) => s.get(REC))) != null;
}

/** New random seed, encrypted under the PIN and stored. Returns the seed (caller shows the words once). */
export async function createVault(pin: string): Promise<Uint8Array> {
  const bad = pinProblem(pin);
  if (bad) throw new Error(bad);
  const seed = crypto.getRandomValues(new Uint8Array(32));
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await pinKey(pin, salt, PBKDF2_ITERATIONS);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource, additionalData: AAD as BufferSource }, key, seed as BufferSource),
  );
  const rec: VaultRecord = { v: 1, iter: PBKDF2_ITERATIONS, salt, iv, ct, created: Date.now() };
  await idb("readwrite", (s) => s.put(rec, REC));
  return seed;
}

/** Decrypts the seed, or returns null on a wrong PIN (AES-GCM tag fails). Never throws for a wrong PIN. */
export async function unlockVault(pin: string): Promise<Uint8Array | null> {
  const rec = (await idb("readonly", (s) => s.get(REC))) as VaultRecord | undefined;
  if (!rec) return null;
  try {
    const key = await pinKey(pin, rec.salt, rec.iter);
    const pt = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: rec.iv as BufferSource, additionalData: AAD as BufferSource },
      key,
      rec.ct as BufferSource,
    );
    return new Uint8Array(pt);
  } catch {
    return null;
  }
}

/** The 24 BIP-39 words for the 32-byte seed (the paper card). */
export const seedToWords = (seed: Uint8Array): string[] => entropyToMnemonic(seed, wordlist).split(" ");
