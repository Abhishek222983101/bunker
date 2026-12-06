# Security pass (P10.1)

Run 6 Dec 2026, about 16:15 IST, on the live site and the repo. Labels: `[OBSERVED]` means seen in a command output.

## What ran
| Check | Tool | Result |
|---|---|---|
| Static analysis | Semgrep 1.183.0, rulesets `p/typescript`, `p/security-audit`, `p/secrets`, severity ERROR and WARNING, `node_modules`, `.next` and `docs` excluded. Run directly, because the `static-analysis:semgrep-scan` workflow runner was not available in this session | 1 finding (below) |
| Insecure defaults | Manual sweep with `rg` (fallback secrets, default credentials, fail-open auth, `NEXT_PUBLIC_` leaks, `eval`, `dangerouslySetInnerHTML`). The `insecure-defaults:audit` skill was not run as a skill | No fallback secret or credential found |
| Tracked secrets | `git ls-files` filtered for `.env`, `.pem`, `.key`, `secret` | Only `.env.example` (names, no values) and `scripts/setup/gen-secrets.ts` (a generator, no values) |
| Secret patterns | `rg` over tracked files: `sk-`, `AKIA`, `ghp_`, PEM headers, Twilio `AC...` SIDs, `+91` numbers, emails | None. Every `0x` + 64 hex string is a transaction hash in a proof link |
| Supply chain and `security-review` | Not run in this lane (time) | Open, see "Not done" |

## Live checks `[OBSERVED]`
| Route | Request | Result |
|---|---|---|
| `/api/drill/lockdown`, `/api/drill/exit` (`[step]`) | POST, no bearer | 401 |
| `/api/drill/level` | POST, no bearer | 401 |
| `/api/ceremony/request`, `/submit`, `/fire`, `/pair` | POST, no bearer | 401 |
| `/api/ceremony/<id>` | GET, no bearer | 401 |
| `/api/agent/tick` | POST, no bearer | 401 |
| `/api/x402/check?target=...` | GET, no payment | 402 with a `payment-required` header |
| `/key` | HEAD | CSP present: `default-src 'self'; connect-src 'none'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`, plus `permissions-policy` and `referrer-policy` |
| `/` | HEAD | HSTS (2 years, preload) and `x-content-type-options: nosniff` |
| Worker `/healthz` | GET | 200, counters only (no secrets); `/` returns 404 |

Code check: every write route calls `bearer()` (`apps/web/lib/server/auth.ts`), which compares SHA-256 digests with `timingSafeEqual` and fails closed when the env secret is missing. The only open POST routes are x402 (payment is the gate), MCP, and `/api/alert/judge`.

## Findings
| # | Severity | Finding | Action |
|---|---|---|---|
| 1 | Low (Semgrep rated ERROR, `gcm-no-tag-length`) | `packages/hedera/src/keys/crypto.ts`: AES-256-GCM did not pin the tag length. Not exploitable: the code slices exactly 16 bytes for the tag and rejects short input | Fixed: `{ authTagLength: 16 }` on both `createCipheriv` and `createDecipheriv`. Format unchanged, so existing sealed keys still decrypt. Hedera package tests pass; redeploy to ship it |
| 2 | Low | `rate-limit` salt falls back to the literal `"bunker"` if `CRON_SECRET` is unset. It only hashes IPs for the limiter | Accepted. `CRON_SECRET` is set in production |
| 3 | Info | `/api/alert/judge` is open to the internet, gated by a judge code, a per-IP limit (8 per hour), one call per number, 5 in total and the global call cap. It only queues; it never calls Twilio | Accepted, by design |

No high-severity finding.

## Accepted risks
- Testnets only. Keys are testnet keys, encrypted at rest (AES-256-GCM, `KEY_ENCRYPTION_KEY`).
- Two helper sessions printed secrets into their own transcripts during the build (see the BUILD-LOG entry for 6 Dec 13:30). Not in any file or commit. **Rotate** the Alchemy RPC key, the Neon password and `KEY_ENCRYPTION_KEY` after the hackathon. Rotating `KEY_ENCRYPTION_KEY` needs a re-encrypt of `agent_keys`.
- The operator token is a bearer secret (no cookie login). It was rotated once after it was pasted in chat.
- `x-forwarded-for` is trusted for rate limiting, which is correct on Vercel (the platform sets it).
- The alert call is capped at 10 in total and dials the owner only; judge calls need the owner's laptop service.

## Not done
- `supply-chain-risk-auditor` and `security-review` skills (run them on the final commit if time allows).
- Full `pnpm test`. After fix 1, `pnpm --filter @bunker/hedera exec vitest run` passed (19 tests).
