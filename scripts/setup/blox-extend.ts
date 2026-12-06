// BLX-H6: extend the official BasicAccount (contracts/BunkerAccount.sol), deploy it as a clone source,
// mint a clone through the OFFICIAL BasicFactory bytecode pointed at our implementation, set a PQ commitment,
// and check ERC-1271. Owner key is read by path (OWNER_KEY_FILE) inside this process and never printed.
//   pnpm tsx scripts/setup/blox-extend.ts --compile-only    # compile + size check, no chain
//   pnpm tsx scripts/setup/blox-extend.ts                   # deploy on Base Sepolia (idempotent via kv blox.extend)
import "../lib/env.ts";
import { createRequire } from "node:module";
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { eq } from "drizzle-orm";
import { kv } from "@bunker/db";
import { resolveBase, tx, addr, keccak256, toHex, encodeDeployData, getContract, parseAbi, generatePrivateKey, privateKeyToAccount, type Hex, type Address } from "../../packages/bloxchain/src/index.ts";
import { pubClient, readVaults, ownerWallet, db } from "../bloxchain/lib/store.ts";
import { recordArtefact, recordProof } from "../lib/proofs.ts";
import { fromB64, pqCommitment } from "../../packages/core/src/index.ts";

const root = resolve(import.meta.dirname, "../..");
const req = createRequire(import.meta.url);
const solc = req(req.resolve("solc", { paths: [join(root, "packages/bloxchain")] })) as { compile(i: string, o?: { import: (p: string) => { contents?: string; error?: string } }): string };

// ---- source resolution: @scope/pkg/... -> the pnpm store copy that @bunker/bloxchain resolved ----
const pnpm = join(root, "node_modules/.pnpm");
const pkgDir = (prefix: string, inner: string) => join(pnpm, readdirSync(pnpm).find((d) => d.startsWith(prefix))!, "node_modules", inner);
const ROOTS: Record<string, string> = {
  "@bloxchain/contracts/": pkgDir("@bloxchain+contracts@", "@bloxchain/contracts") + "/",
  "@openzeppelin/contracts-upgradeable/": pkgDir("@openzeppelin+contracts-upgradeable@", "@openzeppelin/contracts-upgradeable") + "/",
  "@openzeppelin/contracts/": pkgDir("@openzeppelin+contracts@", "@openzeppelin/contracts") + "/",
};
function findImport(p: string) {
  for (const [prefix, dir] of Object.entries(ROOTS)) if (p.startsWith(prefix)) {
    const f = dir + p.slice(prefix.length);
    return existsSync(f) ? { contents: readFileSync(f, "utf8") } : { error: `not found: ${f}` };
  }
  return { error: `unresolved import ${p}` };
}

function compile() {
  const input = {
    language: "Solidity",
    sources: { "contracts/BunkerAccount.sol": { content: readFileSync(join(root, "contracts/BunkerAccount.sol"), "utf8") } },
    // the same settings the official artifacts were built with (artifacts/BasicAccount.json "compiler")
    settings: { optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: "osaka", outputSelection: { "*": { BunkerAccount: ["abi", "evm.bytecode.object", "evm.bytecode.linkReferences", "evm.deployedBytecode.object"] } } },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImport }));
  const errs = (out.errors ?? []).filter((e: { severity: string }) => e.severity === "error");
  if (errs.length) throw new Error(errs.map((e: { formattedMessage: string }) => e.formattedMessage).join("\n"));
  return out.contracts["contracts/BunkerAccount.sol"].BunkerAccount as {
    abi: unknown[]; evm: { bytecode: { object: string; linkReferences: Record<string, Record<string, { start: number; length: number }[]>> }; deployedBytecode: { object: string } };
  };
}

/** Replaces solc's library placeholders with the official deployed library addresses. */
function link(c: ReturnType<typeof compile>, libs: Record<string, Address>): Hex {
  let code = c.evm.bytecode.object;
  for (const [file, byName] of Object.entries(c.evm.bytecode.linkReferences)) for (const [name, refs] of Object.entries(byName)) {
    const address = libs[name];
    if (!address) throw new Error(`no official address for library ${name}`);
    for (const r of refs) code = code.slice(0, r.start * 2) + address.slice(2).toLowerCase() + code.slice(r.start * 2 + 40);
    void file;
  }
  if (/__\$/.test(code)) throw new Error("unlinked placeholder left in bytecode");
  return `0x${code}`;
}

const c = compile();
const runtimeSize = c.evm.deployedBytecode.object.length / 2;
console.log(`compiled BunkerAccount: runtime ${runtimeSize} bytes (EIP-170 limit 24576), libraries: ${Object.keys(c.evm.bytecode.linkReferences).map((f) => Object.keys(c.evm.bytecode.linkReferences[f]!)).flat().join(", ")}`);
if (runtimeSize > 24576) throw new Error("runtime bytecode exceeds EIP-170");
mkdirSync(join(root, "contracts/out"), { recursive: true });
writeFileSync(join(root, "contracts/out/BunkerAccount.abi.json"), JSON.stringify(c.abi, null, 2) + "\n");
if (process.argv.includes("--compile-only")) process.exit(0);

// ---------------- deploy ----------------
const base = resolveBase();
const libs: Record<string, Address> = { EngineBlox: base.engineBlox, GuardControllerDefinitions: base.definitions.guard, RuntimeRBACDefinitions: base.definitions.rbac, SecureOwnableDefinitions: base.definitions.secureOwnable };
const pub = pubClient();
const owner = ownerWallet();
const vaults = await readVaults();
if (!vaults) throw new Error("no kv blox.vaults record: run the P5 setup first (broadcaster + recovery come from it)");
const store = db;
type Saved = { implementation?: Address; factory?: Address; account?: Address; txs: Record<string, string>; commitment?: Hex };
const row = (await store.select().from(kv).where(eq(kv.key, "blox.extend")).limit(1))[0];
const saved: Saved = (row?.value as Saved | undefined) ?? { txs: {} };
const persist = async () => { await store.insert(kv).values({ key: "blox.extend", value: saved }).onConflictDoUpdate({ target: kv.key, set: { value: saved } }); };
const send = async (label: string, p: Promise<Hex>) => { const h = await p; await pub.waitForTransactionReceipt({ hash: h }); saved.txs[label] = h; await persist(); console.log(`${label.padEnd(16)} ${tx(h)}`); return h; };

const abi = c.abi as never;
if (!saved.implementation) {
  const h = await send("deploy-impl", owner.wallet.sendTransaction({ account: owner.wallet.account!, chain: pub.chain, data: linkedData(), gas: 8_000_000n }));
  saved.implementation = (await pub.getTransactionReceipt({ hash: h })).contractAddress as Address; await persist();
}
function linkedData(): Hex { return link(c, libs); }
console.log("implementation  ", addr(saved.implementation!));

if (!saved.factory) {
  // The official BasicFactory artifact, unmodified: its constructor pins one implementation, ours.
  const art = JSON.parse(readFileSync(join(ROOTS["@bloxchain/contracts/"]!, "artifacts/BasicFactory.json"), "utf8")) as { abi: never; bytecode: Hex };
  const data = encodeDeployData({ abi: art.abi, bytecode: art.bytecode, args: [saved.implementation!] });
  const h = await send("deploy-factory", owner.wallet.sendTransaction({ account: owner.wallet.account!, chain: pub.chain, data, gas: 2_000_000n }));
  saved.factory = (await pub.getTransactionReceipt({ hash: h })).contractAddress as Address; await persist();
}
console.log("factory         ", addr(saved.factory!));

const factoryAbi = parseAbi(["function cloneBlox(address,address,address,uint256) returns (address)", "event BloxCloned(address indexed original, address indexed clone, address indexed initialOwner)"]);
if (!saved.account) {
  const sim = await pub.simulateContract({ account: owner.wallet.account, address: saved.factory!, abi: factoryAbi, functionName: "cloneBlox", args: [owner.address, vaults.broadcaster, vaults.recovery, 86_400n], gas: base.mintGasLimit });
  saved.account = sim.result;
  await send("clone", owner.wallet.writeContract({ ...sim.request, chain: pub.chain }));
  await persist();
}
const account = saved.account!;
console.log("BunkerAccount   ", addr(account));

const A = getContract({ address: account, abi, client: { public: pub, wallet: owner.wallet } }) as unknown as {
  read: { owner(): Promise<Address>; pqCommitment(): Promise<Hex>; isValidSignature(a: [Hex, Hex]): Promise<Hex> };
  write: { setPqCommitment(a: [Hex], o: object): Promise<Hex> };
};
const onchainOwner = await A.read.owner();
if (onchainOwner.toLowerCase() !== owner.address.toLowerCase()) throw new Error(`clone owner ${onchainOwner} is not the owner wallet`);

// PQ commitment = sha256(pk_ml_dsa_65 || pk_slh_dsa_128s) of the live desk agent, from the public key endpoint.
const origin = process.env.BUNKER_ORIGIN ?? "https://bunker-delta-two.vercel.app";
const keys = (await (await fetch(`${origin}/api/r/keys/desk`)).json()) as { keys: { generation: number; ml_dsa_65: string; slh_dsa_sha2_128s: string }[] };
const k = keys.keys.sort((a, b) => b.generation - a.generation)[0]!;
const commitment = `0x${pqCommitment(fromB64(k.ml_dsa_65), fromB64(k.slh_dsa_sha2_128s))}` as Hex;
if ((await A.read.pqCommitment()).toLowerCase() !== commitment.toLowerCase()) {
  await send("set-pq", A.write.setPqCommitment([commitment], { account: owner.wallet.account, chain: pub.chain }));
}
saved.commitment = commitment; await persist();
console.log("pqCommitment    ", await A.read.pqCommitment());

// ERC-1271: owner signs a raw digest -> magic value; another key -> 0xffffffff.
const hash = keccak256(toHex("bunker erc-1271 check"));
const ownerSig = await owner.wallet.account!.sign!({ hash });
const stranger = privateKeyToAccount(generatePrivateKey());
const wrongSig = await stranger.sign({ hash });
const good = await A.read.isValidSignature([hash, ownerSig]);
const bad = await A.read.isValidSignature([hash, wrongSig]);
const badHash = await A.read.isValidSignature([keccak256(toHex("another message")), ownerSig]);
console.log(`isValidSignature owner     -> ${good} (expect 0x1626ba7e)`);
console.log(`isValidSignature stranger  -> ${bad} (expect 0xffffffff)`);
console.log(`isValidSignature other msg -> ${badHash} (expect 0xffffffff)`);
if (good !== "0x1626ba7e" || bad !== "0xffffffff" || badHash !== "0xffffffff") throw new Error("ERC-1271 check failed");

await recordArtefact({ name: "blox.extend.implementation", kind: "contract", chain: "base-sepolia", url: addr(saved.implementation!), id: saved.implementation, note: "BunkerAccount: BasicAccount + ERC-1271 + pqCommitment (clone source)" });
await recordArtefact({ name: "blox.extend.factory", kind: "contract", chain: "base-sepolia", url: addr(saved.factory!), id: saved.factory, note: "official BasicFactory bytecode, pinned to the BunkerAccount implementation" });
await recordArtefact({ name: "blox.extend.account", kind: "contract", chain: "base-sepolia", url: addr(account), id: account, note: "BunkerAccount clone; owner = owner wallet; isValidSignature(owner) = 0x1626ba7e" });
if (saved.txs["set-pq"]) await recordArtefact({ name: "blox.extend.set-pq", kind: "tx", chain: "base-sepolia", url: tx(saved.txs["set-pq"]), id: saved.txs["set-pq"], note: "setPqCommitment(sha256 of desk ML-DSA-65 + SLH-DSA-128s public keys)" });
await recordProof("BLX-H6", { url: addr(account), chain: "base-sepolia", note: `BunkerAccount extends BasicAccount: ERC-1271 owner signature -> 0x1626ba7e, stranger -> 0xffffffff, pqCommitment set (tx ${saved.txs["set-pq"] ? tx(saved.txs["set-pq"]) : "earlier run"})` });
console.log("recorded BLX-H6");
