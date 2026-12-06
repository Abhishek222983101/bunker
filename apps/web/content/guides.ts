// "How this page works" copy for every page. Read by components/guide/PageGuide.tsx (keyed by pathname).
// Rule: say what the page proves, give 3-6 click -> see steps, name the sponsor criteria it covers, link the proof.
export type Guide = {
  title: string;
  proves: string;
  steps: { click: string; see: string }[];
  criteria: string[];
  proofs: { label: string; href: string }[];
};

const HS = "https://hashscan.io/testnet/";

export const GUIDES: Record<string, Guide> = {
  "/": {
    title: "Bunker",
    proves: "AI agents can sound the alarm and earn money, but a human decides where the money goes.",
    steps: [
      { click: "Press 'Start the judge tour' in the top bar", see: "An 8-stop guided path, with a Next button at the bottom of every page." },
      { click: "Open Live", see: "Agents paying each other over x402, drawn as coins moving on a map." },
      { click: "Open Check, then run a free check", see: "A signed grade A to F for any Hedera account or token." },
      { click: "Open Proofs", see: "Every claim, with the transaction that backs it." },
    ],
    criteria: ["All three sponsors: Hedera, ENS, Bloxchain"],
    proofs: [{ label: "Proof wall", href: "/proofs" }, { label: "Docs", href: "/docs" }],
  },
  "/live": {
    title: "Live agent economy",
    proves: "Outside agents really pay Bunker over x402, and Bunker really pays its own suppliers. Every coin is a Hedera transaction.",
    steps: [
      { click: "Watch the map for ten seconds", see: "Coins move along the lines. Blue coins are payments in, grey are payments out." },
      { click: "Look at the node colours", see: "Green nodes are outside agents. Blue nodes are ours. Grey nodes are suppliers." },
      { click: "Click a row in the log on the right", see: "The same payment on HashScan, on the real ledger." },
      { click: "Copy the curl in 'Pay it yourself'", see: "A 402 Payment Required answer with the price and where to pay." },
    ],
    criteria: ["Hedera, Most Profitable Agent: earns from outside counterparties, pays for its own inference and data", "Hedera: x402 payments, ledger with HashScan links"],
    proofs: [{ label: "Books API", href: "/api/data/books" }, { label: "Desk account", href: HS + "account/0.0.11757048" }],
  },
  "/hedera": {
    title: "Hedera",
    proves: "Hedera carries Bunker's money, its messages and its vault.",
    steps: [
      { click: "Read the two track sections", see: "Most Profitable Agent (earning) and Smartest DeFi Agent (deciding)." },
      { click: "Scan the criteria checklist", see: "Every sponsor criterion, with a proof chip that opens the transaction." },
      { click: "Open 'See it live'", see: "Live books, the latest CFO decisions and the HCS topics." },
      { click: "Run a command under 'Verify in 60 seconds'", see: "The same facts from the public mirror node." },
    ],
    criteria: ["Most Profitable Agent: MPA-Q1 to MPA-X5", "Smartest DeFi Agent: SDA-Q1 to SDA-X6"],
    proofs: [{ label: "Hedera proofs doc", href: "https://github.com/Abhishek222983101/bunker/blob/main/docs/05-sponsors/hedera/PROOFS.md" }],
  },
  "/ens": {
    title: "ENS",
    proves: "Every agent has an ENS name, and the name alone is enough for a stranger to find, verify and pay it.",
    steps: [
      { click: "Press 'Play the cold agent'", see: "An agent that knows only a name resolves endpoint, payment and keys." },
      { click: "Open a name in 'See it live'", see: "The record values read from Sepolia right now, with a link to the ENS app." },
      { click: "Find the reverted edits in the checklist", see: "A forbidden record write that failed on-chain." },
    ],
    criteria: ["ENS: ENS-Q1 to ENS-Q4", "ENS: fleet subtree, EAC delegation, ERC-8004 link, signed consent"],
    proofs: [{ label: "bunkerdesk.eth", href: "https://sepolia.app.ens.domains/bunkerdesk.eth" }],
  },
  "/bloxchain": {
    title: "Bloxchain",
    proves: "On Base, no single key can move money. Rules are enforced by the contract, not by our code.",
    steps: [
      { click: "Watch the diagram", see: "A request, the phone's review and the settle, in order." },
      { click: "Open 'See it live'", see: "Real vault events, including the two that were rejected on-chain." },
      { click: "Open a NoPermission row", see: "The reverted transaction on BaseScan." },
    ],
    criteria: ["Bloxchain: BLX-Q1 to BLX-Q4", "Rules on-chain, multi-actor, review before settle, lockdown"],
    proofs: [{ label: "Bunker Vault", href: "https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6" }],
  },
  "/check": {
    title: "Check",
    proves: "Bunker grades how exposed an account's public key is to a quantum attacker, for free, and signs the result.",
    steps: [
      { click: "Paste a Hedera account or token id", see: "A grade from A to F." },
      { click: "Press Run free check", see: "Findings with evidence links." },
      { click: "Open the signed report", see: "A report with post-quantum signatures." },
    ],
    criteria: ["Hedera: x402 service agent, post-quantum signed report"],
    proofs: [{ label: "Free check API", href: "/api/free/check?target=0.0.429274" }],
  },
  "/threat": {
    title: "Threat level",
    proves: "The watch agent reads real security sources and sets a public level from 0 to 3.",
    steps: [
      { click: "Read the gauge", see: "The current level and why." },
      { click: "Open the evidence list", see: "The sources behind the score." },
      { click: "Check the history", see: "Past levels; drill levels are marked DRILL." },
    ],
    criteria: ["Hedera: reacts to live data, HCS audit trail"],
    proofs: [{ label: "Threat topic", href: HS + "topic/0.0.11757064" }],
  },
  "/decisions": {
    title: "CFO decisions",
    proves: "The CFO agent decides, explains what it rejected, and posts the decision to Hedera before it acts.",
    steps: [
      { click: "Pick a decision in the list", see: "What it did and the alternatives it turned down." },
      { click: "Read the policy checks", see: "Which guardrails passed." },
      { click: "Open the HCS link", see: "The same decision as a public message." },
    ],
    criteria: ["Smartest DeFi Agent: decides and executes, guardrails, audit trail"],
    proofs: [{ label: "Decisions topic", href: HS + "topic/0.0.11757070" }],
  },
  "/books": {
    title: "Books",
    proves: "Revenue and cost, line by line, with outside buyers kept apart from our own money.",
    steps: [
      { click: "Read the top numbers", see: "Outside revenue, costs and profit." },
      { click: "Filter the ledger to 'outside'", see: "Only payments from other teams' agents." },
      { click: "Open a line", see: "The transaction on HashScan." },
    ],
    criteria: ["Most Profitable Agent: ledger, outside counterparties"],
    proofs: [{ label: "Books API", href: "/api/data/books" }],
  },
  "/fleet": {
    title: "Fleet",
    proves: "Every agent has a name, a role and a vault, and each is limited by what it may write.",
    steps: [
      { click: "Find an agent card", see: "Its ENS name and live records." },
      { click: "Read the permissions table", see: "Who may write which record, with revert proofs." },
      { click: "Open a vault", see: "Its roles on BaseScan." },
    ],
    criteria: ["ENS: EAC permissions", "Bloxchain: coordinated account fleet"],
    proofs: [{ label: "ENS data", href: "/api/data/ens" }],
  },
  "/agents": {
    title: "Agents",
    proves: "Four agents work together, and one policy gate refuses what they may not do.",
    steps: [
      { click: "Open an agent", see: "What it did last." },
      { click: "Find the refusals", see: "Actions blocked by the policy gate." },
      { click: "Read the purchases", see: "What the agents bought, and from whom." },
    ],
    criteria: ["Hedera: multiple agents coordinating, pays for its own data"],
    proofs: [{ label: "Agents API", href: "/api/data/agents" }],
  },
  "/status": {
    title: "Status",
    proves: "The whole system is running right now, and you can see the proof of each part.",
    steps: [
      { click: "Read the rows", see: "Worker, mirror node and facilitator, each probed live." },
      { click: "Look at the heartbeat age", see: "How long since the worker last ran." },
    ],
    criteria: ["Hedera: runs without top-ups after the seed"],
    proofs: [{ label: "Health", href: "/api/health" }],
  },
  "/proofs": {
    title: "Proofs",
    proves: "Each claim in this project is backed by a transaction or a file you can open.",
    steps: [
      { click: "Filter by sponsor", see: "Only that sponsor's criteria." },
      { click: "Open a proof chip", see: "HashScan, BaseScan, Etherscan or the ENS app." },
      { click: "Look for 'planned'", see: "Honest gaps, such as the demo video." },
    ],
    criteria: ["All sponsors"],
    proofs: [{ label: "Proof file", href: "/proofs" }],
  },
  "/docs": {
    title: "Docs",
    proves: "Everything can be read by a person or by an agent: each page is also plain markdown.",
    steps: [
      { click: "Start at Overview", see: "What Bunker is in one page." },
      { click: "Add .md to any docs URL", see: "The same page as plain text for agents." },
      { click: "Open API", see: "The paid routes, prices and the OpenAPI file." },
    ],
    criteria: ["Repo setup and architecture documentation"],
    proofs: [{ label: "llms.txt", href: "/llms.txt" }],
  },
  "/ceremony": {
    title: "Ceremony",
    proves: "Money moves only after a human approves on an offline phone. The laptop only relays.",
    steps: [
      { click: "Open the page on a laptop", see: "A pairing QR code." },
      { click: "Scan it with the Bunker Key phone", see: "A request the phone can read and sign." },
      { click: "Approve on the phone", see: "A signed answer returns by QR, and the exit is scheduled." },
    ],
    criteria: ["Hedera: human approval, 2 of 2 vault", "Bloxchain: reviewer role"],
    proofs: [{ label: "Exit schedule", href: HS + "schedule/0.0.11759370" }],
  },
  "/drill": {
    title: "Q-Day drill",
    proves: "A full emergency, rehearsed on test accounts: alarm, lockdown and exit. Everything here is labelled DRILL.",
    steps: [
      { click: "Read the current level", see: "Where the drill stands." },
      { click: "Step through the console", see: "Each stage and the transaction it produced." },
      { click: "Look for rejected actions", see: "An attacker's request blocked on-chain." },
    ],
    criteria: ["Hedera: guardrails and human approval", "Bloxchain: lockdown and rejected actions"],
    proofs: [{ label: "Drill API", href: "/api/data/drill" }],
  },
  "/how": {
    title: "How it works",
    proves: "Watch, sell, move, approve: the system in four steps and one rule.",
    steps: [
      { click: "Scroll the four steps", see: "A live example beside each one." },
      { click: "Read 'the one rule'", see: "Agents may raise the alarm, never choose the exit." },
      { click: "Open a sponsor page", see: "How Hedera, ENS or Bloxchain fits in." },
    ],
    criteria: ["All sponsors"],
    proofs: [{ label: "Hedera", href: "/hedera" }, { label: "ENS", href: "/ens" }, { label: "Bloxchain", href: "/bloxchain" }],
  },
};

export function guideFor(pathname: string): Guide | null {
  if (GUIDES[pathname]) return GUIDES[pathname];
  const seg = "/" + pathname.split("/")[1];
  return GUIDES[seg] ?? null;
}
