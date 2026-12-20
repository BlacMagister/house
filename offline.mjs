import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on("pageerror", (e) => console.error(e));
p.on("console", (m) => console.log(m.text().slice(0, 300)));
p.setDefaultTimeout(150000);
await p.route(/^https?:/, (r) => r.abort());
await p.route("http://localhost:5173/Villa-Sora.html", (r) =>
  r.fulfill({ path: "dist/Villa-Sora.html", contentType: "text/html" }),
);
await p.goto("http://localhost:5173/Villa-Sora.html");
await p.waitForSelector("canvas", { state: "attached" });
console.log("Canvas present");
await p.waitForSelector(".location", { state: "attached" });
await p.waitForTimeout(2600);
await p.evaluate(() => document.querySelector("canvas").toDataURL().length);
await p.screenshot({ path: "/tmp/mobile.jpg" });
console.log("Mobile rendered");
await b.close();
