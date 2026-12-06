// Copy for /how/{hedera,ens,bloxchain}. Every item carries proof links taken from docs/06-proofs/proofs.json.
export type Item = { title: string; text: string; proofs: { label: string; url: string }[] };
export type Sponsor = { slug: string; name: string; chain: string; title: string; lead: string; diagram: { src: string; alt: string }; live: { href: string; label: string }; items: Item[]; limits: string[]; feedback: string; next: string };

const HS = (p: string) => `https://hashscan.io/testnet/${p}`;
const ES = "https://sepolia.etherscan.io/tx/";
const BS = "https://sepolia.basescan.org/tx/";

export const SPONSORS: Sponsor[] = [
  {
    slug: "hedera", name: "Hedera", chain: "Hedera testnet", title: "Money, messages and a vault that needs two keys.",
    lead: "Hedera is where Bunker earns, spends, records and keeps its reserve. Buyers pay over x402, every decision is an HCS message, and the vault moves only through a schedule the phone co-signs.",
    diagram: { src: "/diagrams/05-money-flow.svg", alt: "Money flow: buyers pay the desk over x402, the desk pays for inference and data, the books are posted to HCS." },
    live: { href: "/books", label: "See the books" },
    items: [
      { title: "x402 payments, no wallet for the buyer", text: "The desk is payTo for every paid route. The Blocky402 facilitator pays the network fee, so a buyer needs USDC and nothing else. The route is listed in the Blocky402 bazaar.", proofs: [{ label: "first paid Check on production", url: HS("transaction/0.0.7162784%401796535681.266251122") }, { label: "bazaar listing", url: "https://api.testnet.blocky402.com/discovery/resources" }] },
      { title: "It pays for its own inference and data", text: "The desk pays Rhizo 0.003 USDC for each report summary. The watch agent bought another team's feed under an allow-list and a budget.", proofs: [{ label: "desk pays Rhizo", url: HS("transaction/0.0.7162784%401796535681.032066301") }, { label: "bought a data feed", url: HS("transaction/0.0.7162784%401796540475.198775770") }] },
      { title: "Five HCS topics", text: "threat, reports, decisions, books and ceremony. Each message is posted by one agent, and reports and levels carry two post-quantum signatures.", proofs: [{ label: "threat", url: HS("topic/0.0.11757064") }, { label: "reports", url: HS("topic/0.0.11757068") }, { label: "decisions", url: HS("topic/0.0.11757070") }, { label: "books", url: HS("topic/0.0.11757073") }, { label: "ceremony", url: HS("topic/0.0.11757074") }] },
      { title: "A vault that needs 2 of 2", text: "The vault key is a KeyList: the guard and the phone, threshold two. It holds the reserve and moves only through a schedule whose destination is fixed at creation.", proofs: [{ label: "vault", url: HS("account/0.0.11758134") }, { label: "the exit schedule", url: HS("schedule/0.0.11759370") }, { label: "guard ScheduleSign, executed", url: HS("transaction/0.0.11757057%401796540481.125409714") }] },
      { title: "Sealed accounts that never signed", text: "The evacuation destinations are hollow accounts created at an alias whose key exists only on the phone. Their public key has never been revealed, and Shor's algorithm needs a public key.", proofs: [{ label: "sealed-1", url: HS("account/0.0.11758135") }, { label: "sealed-2", url: HS("account/0.0.11758139") }] },
      { title: "On-chain identity", text: "ERC-8004 registration on the Hedera testnet, and an HCS-11 profile with an HCS-14 UAID that the desk account's memo points to.", proofs: [{ label: "ERC-8004 agent 501", url: HS("transaction/0xc537850512fae2b9bae482ecbfea0d36c21f1e18004977c35e65bef158429d61") }, { label: "HCS-11 profile", url: HS("topic/0.0.11758424") }] },
    ],
    limits: ["Hedera does not yet have post-quantum account keys, so on-chain enforcement is classical ECDSA.", "The Check grades keys that are public. It cannot see a key that has never signed."],
    feedback: "https://github.com/Abhishek222983101/bunker/blob/main/docs/05-sponsors/hedera/FEEDBACK.md", next: "ens",
  },
  {
    slug: "ens", name: "ENS", chain: "ENS Sepolia (ENSv2)", title: "One name per agent, and rules for who may edit it.",
    lead: "Every agent has an ENS name with its own resolver. The name carries where to call it, how to pay it, which keys sign for it and which key comes next. Enhanced Access Control decides which agent may write which record.",
    diagram: { src: "/diagrams/02-pre-committed-exits.svg", alt: "Pre-committed exits: on each chain a human commits the exit while calm; under threat the agent may only fire it." },
    live: { href: "/fleet", label: "See the live records" },
    items: [
      { title: "A parent name and six agents", text: "bunkerdesk.eth is registered on Sepolia ENSv2. check, notary, watch, guard, cfo and key resolve through the Universal Resolver.", proofs: [{ label: "bunkerdesk.eth", url: "https://sepolia.app.ens.domains/bunkerdesk.eth" }, { label: "registration tx", url: ES + "0x2cd872d7ea181fc5b891f81bdd8752357492481273432e63ffd0a516b05a3b0b" }] },
      { title: "A cold agent resolves everything from the name", text: "Endpoints (ENSIP-26), the ERC-8004 link (ENSIP-25), operated accounts with signed consent (ENSIP-28) and payment preference (ENSIP-31). Nothing is hard-coded.", proofs: [{ label: "check.bunkerdesk.eth", url: "https://sepolia.app.ens.domains/check.bunkerdesk.eth" }, { label: "records written", url: ES + "0xbbd9c7be453d83451bdb367cad0ad462757346ee29aef780e432b7d875277066" }] },
      { title: "A forbidden edit reverts on-chain", text: "watch may set threat.level and nothing else. When its key tried pq.next and addr(60), both reverted with EACUnauthorizedAccountRoles.", proofs: [{ label: "allowed: threat.level", url: ES + "0x94043776cfac99ee9c5c76fb75be1373f39c60b1a560ef066df1cba3a2775b5c" }, { label: "reverted: pq.next", url: ES + "0xa498fd0f376af503de15610fb4e6a91dd9f6a6bab5b104e8d29bb90f66130947" }, { label: "reverted: addr(60)", url: ES + "0x95427c407143cc3ed2111d2b1f644e9ced5c3b31d9d5dffc5f95bff1770bdd83" }] },
      { title: "Rights can be shared between agents", text: "The owner granted a backup watcher the threat.level setter, and it wrote with its own key.", proofs: [{ label: "backup watcher writes", url: ES + "0x4a22b5256a8cf5db7a22f9065869e81f6c0cf658ab52b89a4518ca5d93191f3f" }] },
      { title: "A fleet that grows and is pruned", text: "An orchestrator spawns a watch subname for a customer, prunes it on expiry and regrows a name from the committed pq.next. The test customer is labelled.", proofs: [{ label: "spawn", url: ES + "0x870c7dcecf6c891c51d27b43217ae0397db72c5098e7ddb33cb38720ff9510ae" }, { label: "prune", url: ES + "0x316b396c6f7b2ffc7d123774bed43a459da4019870a4e9611d98916c3cc1f12b" }, { label: "regrow", url: ES + "0xe77347a6d578f40b968a548b64dd03be407681fe1795a01e4b9df1c85acb36de" }] },
      { title: "The next key is committed, not chosen", text: "pq.next holds a hash of the next key set. Only the owner can set it. A revealed key counts only if it hashes to the previous commitment.", proofs: [{ label: "guard on ENS", url: "https://sepolia.app.ens.domains/guard.bunkerdesk.eth" }] },
    ],
    limits: ["ENS records are not an enforcement layer for money. They name and permission identity.", "pq.* are our own records, drafted as an ENSIP proposal, not a standard."],
    feedback: "https://github.com/Abhishek222983101/bunker/blob/main/docs/05-sponsors/ens/FEEDBACK.md", next: "bloxchain",
  },
  {
    slug: "bloxchain", name: "Bloxchain", chain: "Base Sepolia", title: "Split roles, and a review before anything settles.",
    lead: "Two Bloxchain vaults on Base Sepolia. No single key can both sign and execute. Routine payments run at once, withdrawals wait for the phone, and at L3 the guard locks the fleet.",
    diagram: { src: "/diagrams/01-system.svg", alt: "System overview: agents, the phone, and the three chains." },
    live: { href: "/fleet", label: "See the vaults" },
    items: [
      { title: "Official factory, official addresses", text: "Both vaults are BasicAccount clones from the official BasicFactory, with addresses resolved in code from @bloxchain/contracts.", proofs: [{ label: "BasicFactory", url: "https://sepolia.basescan.org/address/0xd0B7fb73518a6F02A06213c909EcB9F410C48Da8" }, { label: "Bunker Vault", url: "https://sepolia.basescan.org/address/0xf7E6b20e2260fD9F3Da39D13b43b3702b22a9be6" }, { label: "Client Vault (demo)", url: "https://sepolia.basescan.org/address/0x215F0ae1CBb73a769CE19538a466C62Ece94dc6f" }] },
      { title: "Roles that cannot collude alone", text: "OWNER, BROADCASTER, RECOVERY, AGENT_REQUESTER and REVIEWER are separate keys. The reviewer is the Bunker Key phone.", proofs: [{ label: "reviewer role", url: BS + "0x83ee25d518759d2ee0470049de66865b7097780272fd132904e7c0856cebc77d" }, { label: "requester role", url: BS + "0x55a7948b0578833efe7e1f6e602f17104031a4af829d0ae4575aa5e902245b66" }] },
      { title: "One allowed, two rejected, all on-chain", text: "A whitelisted transfer runs. A call to a non-whitelisted target and an agent approving its own withdrawal both revert, with the revert mined on-chain.", proofs: [{ label: "allowed", url: BS + "0x5f56f5da2277102cf8669200ebc32836aacabfa598f12b432f80b00bde9b87d2" }, { label: "TargetNotWhitelisted", url: BS + "0x22deabd582cdb24d01dcd7b85ce2224972d27d15d6caf7a27d52dd84c3a36cb7" }, { label: "NoPermission", url: BS + "0x5b0c735eaee2b4425f0b328baff1df8a1645f4c90dd27beaf3ac483953baaa76" }] },
      { title: "Review before settle", text: "A pending withdrawal is cancelled or approved by the phone's meta-transaction. The relayer cannot approve on its own.", proofs: [{ label: "phone cancels", url: BS + "0xcea2b390a29ef6482248e77879c330cf0f44b0416f48164cb69d990c6d958801" }, { label: "phone approves", url: BS + "0x5170642b5f3001531252264d125d87f2638db19bb0503c4977d0c9e6683a5da5" }] },
      { title: "Lockdown at L3", text: "A lockdown the owner pre-signed removes the routine targets and the requester grant. A routine request after it reverts.", proofs: [{ label: "lockdown", url: BS + "0xb361677b6d4f78516b82b51e6ed6b84503bc370863f42283798ff047a4714633" }, { label: "request after lockdown reverts", url: BS + "0xfb60a3fe5b833582645aa2ca45823bbbb55aacf9e356b631ff5522fd5c71b2e3" }] },
    ],
    limits: ["Bloxchain gates by target and selector, not by amount or recipient. So the Base vault holds only a small float, and the reserve sits on Hedera.", "A pre-signed lockdown goes stale after the next vault transaction, because the meta-transaction is bound to a counter. We re-sign it before the drill and ask for a nonce-independent tighten-only action in our feedback."],
    feedback: "https://github.com/Abhishek222983101/bunker/blob/main/FEEDBACK.md", next: "hedera",
  },
];
