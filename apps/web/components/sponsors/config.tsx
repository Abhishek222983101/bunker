import type { FEdge, FNode } from "./FlowDiagram";

export type SponsorCfg = {
  slug: "hedera" | "ens" | "bloxchain"; name: string; eyebrow: string; headline: string; lead: string;
  tracks: { title: string; prefix: string; blurb: string }[];
  nodes: FNode[]; edges: FEdge[]; diagramLabel: string; diagramH?: number; liveTitle: string; verify: string; next: { href: string; label: string };
};
const B = "https://bunker-delta-two.vercel.app";

export const CFG: Record<string, SponsorCfg> = {
  hedera: {
    slug: "hedera", name: "Hedera", eyebrow: "Sponsor · Hedera testnet", headline: "Why Hedera is the backbone of Bunker",
    lead: "Every coin, every decision and the reserve vault live on Hedera: x402 payments in, HCS messages out, and a vault that needs two keys.",
    tracks: [
      { title: "Track 1: Most Profitable Agent", prefix: "MPA", blurb: "Bunker earns from other teams' agents over x402 and pays its own inference and data. Outside and our own money are never mixed." },
      { title: "Track 2: Smartest DeFi Agent", prefix: "SDA", blurb: "The CFO agent decides on live threat data, explains what it rejected, swaps on SaucerSwap, and posts the decision to HCS first." },
    ],
    diagramLabel: "hedera integration", diagramH: 320,
    nodes: [
      { id: "buyer", x: 80, y: 70, label: "Outside agent", sub: "pays 402", tone: "outside" },
      { id: "desk", x: 290, y: 70, label: "desk", sub: "x402 seller", tone: "ours" },
      { id: "rhizo", x: 520, y: 30, label: "Rhizo", sub: "inference", tone: "supplier" },
      { id: "scout", x: 520, y: 110, label: "Scoutbook", sub: "data feed", tone: "supplier" },
      { id: "hcs", x: 780, y: 70, label: "HCS topics", sub: "books, decisions", tone: "chain" },
      { id: "cfo", x: 290, y: 200, label: "cfo", sub: "decides", tone: "ours" },
      { id: "sauce", x: 520, y: 200, label: "SaucerSwap", sub: "swap", tone: "chain" },
      { id: "guard", x: 290, y: 290, label: "guard + phone", sub: "2 of 2", tone: "ours" },
      { id: "vault", x: 520, y: 290, label: "Vault", sub: "KeyList 2/2", tone: "chain" },
      { id: "exit", x: 780, y: 290, label: "Sealed exits", sub: "never signed", tone: "chain" },
    ],
    edges: [
      { from: "buyer", to: "desk", label: "USDC", tone: "good" }, { from: "desk", to: "rhizo", label: "pays" }, { from: "desk", to: "scout", label: "pays" },
      { from: "desk", to: "hcs", label: "books" }, { from: "cfo", to: "sauce", label: "swap" }, { from: "cfo", to: "hcs", label: "decision" },
      { from: "guard", to: "vault", label: "schedule" }, { from: "vault", to: "exit", label: "fixed exit", tone: "good" },
    ],
    liveTitle: "See it live",
    verify: `# every ledger line from the mirror node, outside vs ours apart
curl -s ${B}/api/data/books | head -c 1200
# the CFO's decisions with HCS pointers
curl -s ${B}/api/data/decisions | head -c 1200
# an x402 route answers 402 with the price
curl -si ${B}/api/x402/threat | head -8
# the vault: KeyList, threshold 2
open https://hashscan.io/testnet/account/0.0.11758134`,
    next: { href: "/ens", label: "ENS" },
  },
  ens: {
    slug: "ens", name: "ENS", eyebrow: "Sponsor · ENS Sepolia (ENSv2)", headline: "Why ENS is the backbone of Bunker",
    lead: "A name is the only thing a stranger needs. From check.bunkerdesk.eth an agent finds where to call, how to pay and which keys sign.",
    tracks: [{ title: "ENS criteria", prefix: "ENS", blurb: "Names registered on Sepolia, records read live with nothing hard-coded, record rights delegated to agents, and a fleet that grows and is pruned." }],
    diagramLabel: "ens: the cold agent", diagramH: 300,
    nodes: [
      { id: "cold", x: 80, y: 150, label: "Cold agent", sub: "knows only a name", tone: "outside" },
      { id: "name", x: 300, y: 150, label: "check.bunkerdesk.eth", sub: "resolver + records", tone: "ours" },
      { id: "ep", x: 560, y: 40, label: "Endpoint", sub: "ENSIP-26", tone: "chain" },
      { id: "pay", x: 560, y: 120, label: "Payment pref", sub: "ENSIP-31", tone: "chain" },
      { id: "reg", x: 560, y: 200, label: "ERC-8004 link", sub: "ENSIP-25", tone: "chain" },
      { id: "next", x: 560, y: 270, label: "pq.next", sub: "owner-only commit", tone: "chain" },
      { id: "call", x: 800, y: 120, label: "x402 call", sub: "pays the desk", tone: "ours" },
    ],
    edges: [
      { from: "cold", to: "name", label: "resolve" }, { from: "name", to: "ep" }, { from: "name", to: "pay" }, { from: "name", to: "reg" }, { from: "name", to: "next" },
      { from: "ep", to: "call", tone: "good" }, { from: "pay", to: "call", label: "USDC", tone: "good" },
    ],
    liveTitle: "See it live",
    verify: `# live ENS state read from Sepolia (names, resolvers, who may write what)
curl -s ${B}/api/data/ens | head -c 1500
# the full profile a cold agent sees
curl -s "${B}/api/data/ens?name=check.bunkerdesk.eth" | head -c 1500
# the name in the ENS app
open https://sepolia.app.ens.domains/check.bunkerdesk.eth`,
    next: { href: "/bloxchain", label: "Bloxchain" },
  },
  bloxchain: {
    slug: "bloxchain", name: "Bloxchain", eyebrow: "Sponsor · Base Sepolia", headline: "Why Bloxchain is the backbone of Bunker",
    lead: "No single key can both sign and execute. The contract refuses what the roles do not allow, and an attacker's request reverts on-chain.",
    tracks: [{ title: "Bloxchain criteria", prefix: "BLX", blurb: "Official factory and addresses, separate roles, rules enforced on-chain, review before settle, and a lockdown." }],
    diagramLabel: "bloxchain: roles and review", diagramH: 300,
    nodes: [
      { id: "agent", x: 80, y: 70, label: "Agent", sub: "AGENT_REQUESTER", tone: "ours" },
      { id: "vault", x: 330, y: 150, label: "Bunker Vault", sub: "BasicAccount", tone: "chain" },
      { id: "phone", x: 590, y: 70, label: "Phone", sub: "REVIEWER", tone: "ours" },
      { id: "settle", x: 810, y: 70, label: "Settles", sub: "after approval", tone: "outside" },
      { id: "guard", x: 80, y: 230, label: "Guard", sub: "lockdown at L3", tone: "ours" },
      { id: "bad", x: 590, y: 250, label: "Attacker", sub: "no role", tone: "bad" },
    ],
    edges: [
      { from: "agent", to: "vault", label: "request" }, { from: "vault", to: "phone", label: "review" }, { from: "phone", to: "settle", label: "approve", tone: "good" },
      { from: "guard", to: "vault", label: "tighten" }, { from: "bad", to: "vault", label: "NoPermission", tone: "bad" },
    ],
    liveTitle: "See it live",
    verify: `# vault events incl. the on-chain rejections
curl -s ${B}/api/data/blox | head -c 1500
# the rejected call (NoPermission) on BaseScan
open https://sepolia.basescan.org/tx/0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76
# the vault
open https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6`,
    next: { href: "/proofs", label: "Proofs" },
  },
};
