import { AtSign, Hexagon, ShieldCheck, type LucideIcon } from "lucide-react";

export const SPONSOR_NAV: { href: string; label: string; hint: string; icon: LucideIcon }[] = [
  { href: "/hedera", label: "Hedera", hint: "x402 money, HCS messages, a 2-of-2 vault", icon: Hexagon },
  { href: "/ens", label: "ENS", hint: "One name per agent, with rules on who edits it", icon: AtSign },
  { href: "/bloxchain", label: "Bloxchain", hint: "Split roles and a review before anything settles", icon: ShieldCheck },
];
export const TOP_NAV = [
  { href: "/live", label: "Live" },
  { href: "/ceremony", label: "Ceremony" },
  { href: "/drill", label: "Drill" },
  { href: "/proofs", label: "Proofs" },
  { href: "/docs", label: "Docs" },
];
export const MORE_NAV = [
  { href: "/check", label: "Check", hint: "Free quantum-exposure grade" },
  { href: "/threat", label: "Threat", hint: "The public level, 0 to 3" },
  { href: "/decisions", label: "CFO decisions", hint: "Why the CFO moved money" },
  { href: "/books", label: "Books", hint: "Revenue and cost, outside vs ours" },
  { href: "/fleet", label: "Fleet", hint: "ENS names, roles, vaults" },
  { href: "/agents", label: "Agents", hint: "What each agent did last" },
  { href: "/status", label: "Status", hint: "Is it all alive right now" },
  { href: "/how", label: "How it works", hint: "Four steps and the one rule" },
];
export const TOUR_HREF = "/live?tour=1";
