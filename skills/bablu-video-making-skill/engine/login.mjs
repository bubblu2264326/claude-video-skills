// Opens a visible Chrome window on a saved profile so the USER signs in by hand, once.
// Every later recording reuses that profile, so no password ever passes through Claude or story.json.
// Usage: node login.mjs <profile-name> <url>
// The window stays open until the user closes it. Then the script reopens the profile headless
// and reports whether the session stuck (the page should no longer show a login form).
import { chromium } from "playwright-core";
import { chromePath, profileDir, die } from "./lib.mjs";

const [name, url] = process.argv.slice(2);
if (!name || !url) die("Usage: node login.mjs <profile-name> <url>");
const dir = profileDir(name);
console.log(`Profile: ${dir}`);
console.log("A Chrome window is opening. Sign in there yourself, then CLOSE THE WINDOW to save the session.");

const ctx = await chromium.launchPersistentContext(dir, {
  executablePath: chromePath(),
  headless: false,
  viewport: null,
  args: ["--start-maximized"],
});
const page = ctx.pages()[0] || (await ctx.newPage());
await page.goto(url).catch(() => {});
await new Promise((resolve) => ctx.on("close", resolve));

// Check: reopen headless and look for a password field.
const check = await chromium.launchPersistentContext(dir, { executablePath: chromePath(), headless: true });
const p2 = check.pages()[0] || (await check.newPage());
await p2.goto(url, { waitUntil: "networkidle", timeout: 45000 }).catch(() => {});
const pw = await p2.locator('input[type="password"]').count().catch(() => 0);
console.log(`After reopen: ${p2.url()}`);
console.log(pw ? "LOGIN NOT SAVED: the page still shows a password field. Run again and sign in fully." : "LOGIN SAVED. Recordings with this profile will be signed in.");
await check.close();
