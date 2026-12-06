# Threat levels

One number from 0 to 3, scored by the watch agent, signed, and posted to HCS and ENS.

:::live threat
:::

## What each level does

| Level | Meaning | Automatic response |
|---|---|---|
| L0 calm | No credible new evidence | The CFO optimises runway and yield |
| L1 elevated | New credible evidence | Hot keys rotate in place (Hedera `AccountUpdate`, same account ID). Schedule expiries shorten |
| L2 high | Official urgency or a sharp rise in market odds | The CFO de-risks: withdraws from Bonzo, raises the USDC runway, tightens caps. Bloxchain withdrawals take the review path only |
| L3 critical | A break is likely or observed (canary) | The exit ceremony is requested. The guard fires the Bloxchain lockdown. ENS `pq.status` becomes `evacuating`. The owner is called |

## How the level is computed

- **Inputs.** Official advisories, cryptanalysis papers, Polymarket odds and a canary. Each item carries its source URL, fetch time and content hash.
- **Classification.** Items are classified by an LLM that Bunker pays for over x402 (batched, at most 5). The score itself is deterministic.
- **Terms.** A news term (decaying paper evidence), an official term (urgent language from an advisory) and a market term from the odds.
- **Hysteresis.** The level rises at once. It falls only after 24 hours below the threshold. A tripped canary forces L3.

> [!LIMIT] The level is a judgement, not a prediction. The canary is the only proof of a break, and it fires late.

## Drills

A drill raises the level for a labelled demonstration. Drill data carries `drill: true` in every record, on every screen and in every HCS message, and never merges into the real history.

## Current events

On 2 Dec 2026 the US government (ONCD, NSA, CISA) said recent advances do not present an immediate and widespread threat, and that industry should upgrade expeditiously. On 5 Dec OpenAI and Anthropic said their findings do not affect NIST's post-quantum standards and that they are moving their own migration to the first half of 2027. The watch agent classified the CISA statement as severity 2.

:proof[CISA statement](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities) :proof[OpenAI and Anthropic](https://openai.com/index/joint-statement-recent-advances-cryptography/) :proof[HCS threat topic](https://hashscan.io/testnet/topic/0.0.11757064)
