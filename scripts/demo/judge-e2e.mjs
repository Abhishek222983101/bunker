// End-to-end test of /ceremony judge mode with the in-browser virtual phone, against Hedera testnet (spends about 0.7 HBAR).
// The judge code is read from the JUDGE_CODE environment variable and is never printed.
// Run (owner, from ~/bunker):  set -a; . ./.env; set +a; node scripts/demo/judge-e2e.mjs [base-url]
import { chromium } from "/home/arch-nitro/bunker/node_modules/.pnpm/playwright@1.65.2/node_modules/playwright/index.mjs";

const BASE = process.argv[2] ?? "http://localhost:3101";
const CODE = process.env.JUDGE_CODE;
if (!CODE) { console.error("JUDGE_CODE is not set in the environment"); process.exit(2); }

const step = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
page.on("pageerror", (e) => console.log("pageerror:", e.message.slice(0, 200)));
page.setDefaultTimeout(90_000);
try {
  await page.goto(`${BASE}/ceremony`, { waitUntil: "domcontentloaded" });
  step("open card C, judge");
  await page.getByTestId("path-real").click().catch(async () => { await page.locator('[data-testid^="path-"]').nth(2).click(); });
  await page.getByTestId("role-judge").click();
  await page.locator('input[type="password"]').first().fill(CODE);
  await page.getByTestId("judge-unlock").click();
  step("pick the virtual phone");
  await page.getByTestId("judge-virtual").click();
  step("create the sandbox vault");
  await page.getByTestId("judge-sandbox").click();
  await page.getByTestId("judge-request").waitFor();
  const vault = await page.locator('a[href*="hashscan.io/testnet/account"]').first().getAttribute("href").catch(() => null);
  step(`sandbox vault: ${vault}`);
  await page.getByTestId("judge-request").click();
  step("virtual phone approves");
  await page.getByTestId("judge-approve").click();
  await page.getByTestId("judge-fire").waitFor();
  const sched = await page.locator('a[href*="hashscan.io/testnet/schedule"]').first().getAttribute("href").catch(() => null);
  step(`schedule (phone signed): ${sched}`);
  await page.getByTestId("judge-fire").click();
  step("fired as a drill, waiting for execution");
  await page.waitForTimeout(15_000);
  const links = await page.$$eval('a[href*="hashscan.io"]', (as) => [...new Set(as.map((a) => `${a.textContent?.trim()} -> ${a.href}`))]);
  for (const l of links) console.log("  ", l);
  await page.screenshot({ path: "/home/arch-nitro/bunker/docs/screens/judge-e2e.png", fullPage: true });
  step("done, screenshot docs/screens/judge-e2e.png");
} catch (e) {
  await page.screenshot({ path: "/home/arch-nitro/bunker/docs/screens/judge-e2e-fail.png", fullPage: true }).catch(() => {});
  console.error("FAILED:", e.message.split("\n")[0], "(screenshot docs/screens/judge-e2e-fail.png)");
  process.exitCode = 1;
} finally {
  await browser.close();
}
