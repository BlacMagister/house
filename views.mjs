import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const p = await b.newPage({ viewport: { width: 960, height: 640 } });
p.on("pageerror", (e) => console.error(e));
p.on("console", (m) => console.log(m.text().slice(0, 300)));
p.setDefaultTimeout(150000);
// Limit render requests on software GPU test machines.
await p.route("**/main.tsx*", async (r) => {
  const response = await r.fetch();
  const body = (await response.text())
    .replace("shadows: true", 'frameloop:"demand", shadows: true')
    .replace(
      "= useThree();",
      "= useThree(); window.redraw=useThree().invalidate;",
    );
  await r.fulfill({ response, body });
});
await p.goto("http://localhost:5173");
await p.waitForSelector("canvas", { state: "attached" });
async function snap(name) {
  await p.waitForTimeout(350);
  await p.evaluate(() => window.redraw());
  await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelector("canvas").toDataURL().length);
  await p.screenshot({ path: "/tmp/" + name + ".jpg" });
  console.log(name);
}
await snap("home");
async function click(sel) {
  await p.locator(sel).evaluate((e) => e.click());
}
for (const [i, name] of [
  [4, "room"],
  [8, "pink"],
  [2, "guest"],
]) {
  await click(".location");
  await click("article button:nth-child(" + i + ")");
  await snap(name);
}
await click(".location");
await click("section .row:nth-child(2) button:nth-child(2)");
await click("article button:nth-child(1)");
await snap("master");
await b.close();
