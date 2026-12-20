// Run while the Vite dev server is listening on port 5173.
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage();
page.on("pageerror", console.error);
await page.route("**/main.tsx*", (r) =>
  r.fulfill({
    contentType: "application/javascript",
    body: "import {make} from '/src/scene.ts';window.villa=await make()",
  }),
);
await page.goto("http://localhost:5173");
await page.waitForFunction(() => window.villa);
const b64 = await page.evaluate(() => {
  const { groups, charts, fixtures } = window.villa;
  const data = [];
  for (const [i, group] of groups.entries()) {
    if (i === 3 || i === 4) continue;
    group.updateMatrixWorld();
    group.traverse((mesh) => {
      if (
        !mesh.isMesh ||
        mesh.material.transparent ||
        mesh.material.emissive?.getHex()
      )
        return;
      const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      const p = g.attributes.position.array;
      if (g.index) {
        for (const j of g.index.array)
          data.push(p[3 * j], p[3 * j + 1], p[3 * j + 2]);
      } else for (const value of p) data.push(value);
    });
  }
  const bytes = new Uint8Array(
    12 + 4 * (charts.length + fixtures.length + data.length),
  );
  new Uint32Array(bytes.buffer).set([
    data.length / 3,
    charts.length / 13,
    fixtures.length / 4,
  ]);
  const vec = new Float32Array(bytes.buffer, 12);
  vec.set(charts);
  vec.set(fixtures, charts.length);
  vec.set(data, charts.length + fixtures.length);
  let out = "";
  for (let i = 0; i < bytes.length; i += 24576)
    out += btoa(String.fromCharCode(...bytes.subarray(i, i + 24576)));
  return out;
});
await browser.close();
const input = Buffer.from(b64, "base64");
console.log(
  "Vertices, charts, lights:",
  ...new Uint32Array(input.buffer, input.byteOffset, 3),
);
execFileSync("g++", [
  "-std=c++17",
  "-O3",
  "-fopenmp",
  "tools/bake.cpp",
  "-l:libembree4.so.4",
  "-o",
  "/tmp/villa-bake",
]);
const rgb = execFileSync("/tmp/villa-bake", [], {
  input,
  maxBuffer: 16000000,
  env: { ...process.env, OMP_NUM_THREADS: "2" },
});
const jpeg = execFileSync(
  "convert",
  [
    "-size",
    "2048x2048",
    "-depth",
    "8",
    "rgb:-",
    "-blur",
    "0x0.75",
    "-sampling-factor",
    "4:4:4",
    "-quality",
    "94",
    "jpg:-",
  ],
  { input: rgb, maxBuffer: 16000000 },
);
writeFileSync("public/irradiance.jpg", jpeg);
