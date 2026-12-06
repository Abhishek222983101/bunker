// P6 end-to-end in a browser: simulated phone (/key at 390 px, TEST seed injected) + laptop (/ceremony at 1440 px).
// The laptop's window capture is fed by the phone's QR canvas, so zxing-wasm + bc-ur decode the real animated code.
// Usage: pnpm tsx scripts/demo/ceremony-e2e.ts [--fire] [--shots dir]   (dev server on :3101; needs OPERATOR_TOKEN in .env; test profile only)
import "../lib/env.ts";
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.CEREMONY_BASE ?? "http://localhost:3101";
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1]! : "/tmp/claude-1000/s/169697798204/scratchpad/shots";
mkdirSync(shots, { recursive: true });
const token = process.env.OPERATOR_TOKEN!;
const PIN = "123456";
const blox = process.argv.includes("--blox") ? (process.argv[process.argv.indexOf("--blox") + 1] as "cancel" | "approve") : null;
const log = (m: string) => console.log(`[e2e ${new Date().toISOString().slice(11, 19)}] ${m}`);

const browser = await chromium.launch();
const phoneCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, bypassCSP: process.env.CEREMONY_STRICT_CSP ? false : true });
const lapCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const phone = await phoneCtx.newPage();
const lap = await lapCtx.newPage();
phone.on("pageerror", (e) => log(`phone pageerror: ${e.message}`));
lap.on("pageerror", (e) => log(`laptop pageerror: ${e.message}`));
const phoneNet: string[] = [];
phone.on("request", (r) => { if (!r.url().startsWith("data:") && !r.url().startsWith("blob:") && new URL(r.url()).origin !== BASE) phoneNet.push(r.url()); });

// Laptop: window capture is replaced by a canvas stream that we paint from the phone.
await lap.addInitScript(() => {
  const c = document.createElement("canvas"); c.width = 720; c.height = 720;
  const ctx = c.getContext("2d")!; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 720, 720);
  (window as unknown as { __cap: HTMLCanvasElement }).__cap = c;
  navigator.mediaDevices.getDisplayMedia = async () => c.captureStream(15);
});

// Phone: install the TEST seed (32 x 0x07) as an encrypted vault under PIN 123456, exactly the stored format.
await phone.goto(`${BASE}/key`);
await phone.evaluate(async (pin) => {
  const seed = new Uint8Array(32).fill(7);
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode("bunker-key/v1") }, key, seed));
  await new Promise<void>((res, rej) => {
    const open = indexedDB.deleteDatabase("bunker-key");
    open.onsuccess = () => {
      const r = indexedDB.open("bunker-key", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("vault");
      r.onsuccess = () => { const tx = r.result.transaction("vault", "readwrite"); tx.objectStore("vault").put({ v: 1, iter: 600000, salt, iv, ct, created: Date.now() }, "seed"); tx.oncomplete = () => { r.result.close(); res(); }; };
      r.onerror = () => rej(r.error);
    };
  });
}, PIN);
await phone.reload();
await phone.getByLabel("PIN").fill(PIN);
await phone.getByRole("button", { name: "Open", exact: true }).click();
await phone.getByTestId("scan-request").waitFor({ timeout: 30_000 });
await phone.screenshot({ path: `${shots}/phone-1-home.png` });
log("phone unlocked");

// Laptop: make a request with the simulated phone profile.
await lap.goto(`${BASE}/ceremony`);
await lap.locator('[data-testid^="path-"]').nth(2).click().catch(() => {});
await lap.getByTestId("role-owner").click().catch(() => {});
await lap.getByLabel("Operator token").fill(token);
await lap.locator("select").selectOption("test");
if (blox) { await lap.getByRole("button", { name: "Review a withdrawal" }).click(); await lap.getByRole("button", { name: blox === "cancel" ? "Ask to cancel" : "Ask to approve" }).click(); }
await lap.screenshot({ path: `${shots}/laptop-0-start.png`, fullPage: true });
const [reqResp] = await Promise.all([lap.waitForResponse((r) => r.url().endsWith("/api/ceremony/request"), { timeout: 120_000 }), lap.getByTestId("show-request").click()]);
const reqJson = await reqResp.json();
if (!reqJson.qr) throw new Error(`request failed: ${JSON.stringify(reqJson).slice(0, 200)}`);
await lap.getByTestId("req-qr").waitFor();
await lap.waitForTimeout(500);
await lap.screenshot({ path: `${shots}/laptop-1-request.png`, fullPage: true });
log(`request ${reqJson.id} (${reqJson.bytes} B)`);

// Phone: scan (paste path in headless), read in plain words.
await phone.getByTestId("scan-request").click();
await phone.getByRole("button", { name: "Paste the text instead" }).click();
await phone.screenshot({ path: `${shots}/phone-2-scan.png` });
await phone.getByLabel("Request text").fill(reqJson.qr);
await phone.getByRole("button", { name: "Read request" }).click();
await phone.getByTestId("amount").waitFor();
if (blox === "approve") await phone.getByTestId("confirm-input").fill(reqJson.request_hash ? (await phone.getByTestId("digest-tail").innerText()).slice(-4) : "");
await phone.screenshot({ path: `${shots}/phone-3-review${blox ? "-blox-" + blox : ""}.png`, fullPage: true });
log(`phone says: ${await phone.getByTestId("amount").innerText()} ${blox ? await phone.getByTestId("blox-title").innerText() : await phone.getByTestId("dest-words").innerText()}`);

// Hold to approve.
const btn = phone.getByTestId("hold-approve");
await btn.scrollIntoViewIfNeeded();
const box = (await btn.boundingBox())!;
await phone.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
await phone.mouse.down();
await phone.waitForTimeout(450);
await phone.screenshot({ path: `${shots}/phone-4-holding.png` });
await phone.waitForTimeout(600);
await phone.mouse.up();
await phone.waitForTimeout(1500);
await phone.screenshot({ path: `${shots}/phone-5-signing.png` });
await phone.getByTestId("signed").waitFor({ timeout: 120_000 });
await phone.waitForTimeout(600);
await phone.screenshot({ path: `${shots}/phone-6-qr.png`, fullPage: true });
log("phone signed, animated QR showing");

// Laptop: capture, feeding frames from the phone canvas.
await lap.getByTestId("scan-window").click();
let stop = false;
const pump = (async () => {
  while (!stop) {
    const url = await phone.getByTestId("qr-canvas").evaluate((c) => (c as HTMLCanvasElement).toDataURL("image/png")).catch(() => null);
    if (url) await lap.evaluate(async (u) => {
      const img = new Image(); img.src = u; await img.decode();
      const cap = (window as unknown as { __cap: HTMLCanvasElement }).__cap; const x = cap.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, 720, 720); x.drawImage(img, 0, 0, 720, 720);
    }, url);
    await lap.waitForTimeout(60);
  }
})();
await lap.waitForTimeout(2500);
await lap.screenshot({ path: `${shots}/laptop-2-scanning.png`, fullPage: true });
await lap.getByTestId("result").or(lap.getByTestId("result-error")).waitFor({ timeout: 120_000 });
stop = true; await pump;
await lap.waitForTimeout(600);
await lap.screenshot({ path: `${shots}/laptop-3-result${blox ? "-blox" : ""}.png`, fullPage: true });
const failed = await lap.getByTestId("result-error").count();
log(failed ? `RESULT ERROR: ${await lap.getByTestId("result-error").innerText()}` : "laptop: verified and submitted");
if (!failed && blox) log(`laptop result: ${(await lap.getByTestId("result").innerText()).split("\n")[0]}`);
if (!failed && !blox && process.argv.includes("--fire")) {
  await lap.getByTestId("fire").click();
  await lap.getByText("Executed: the funds moved to sealed-1").waitFor({ timeout: 90_000 });
  await lap.waitForTimeout(500);
  await lap.screenshot({ path: `${shots}/laptop-4-executed.png`, fullPage: true });
  log("guard fired: executed");
}
log(`phone off-origin requests: ${phoneNet.length ? phoneNet.join(", ") : "none"}`);
await browser.close();
process.exit(failed ? 1 : 0);
