import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const p = await b.newPage({ viewport: { width: 1100, height: 730 } });
p.on("pageerror", (e) => console.error(e));
p.on("console", (m) => console.log(m.text().slice(0, 300)));
await p.route("**/main.tsx*", (route) =>
  route.fulfill({
    contentType: "application/javascript",
    body: "import {make,rooms} from '/src/scene.ts';import {advance} from '/src/move.ts';window.data=[await make(),rooms,advance]",
  }),
);
await p.goto("http://localhost:5173");
await p.waitForFunction(() => window.data);
const errors = await p.evaluate(() => {
  const [v, rooms, advance] = window.data;
  const player = { x: 4.42, z: 23.46, floor: 0 };
  const walk = (x, z, n) => {
    for (let i = 0; i < n; i++) advance(player, x, z, v.free);
  };
  walk(0, -0.05, 105);
  if (player.z < 19 || player.z > 19.4)
    throw Error("Front door should stop movement");
  const stair = { x: 3.3, z: 13.36, floor: 0 };
  const climb = (x, z, n) => {
    for (let j = 0; j < n; j++) advance(stair, x, z, v.free);
  };
  climb(-0.05, 0, 46);
  climb(0, -0.05, 88);
  if (stair.floor !== 1 || stair.z > 9.1)
    throw Error("Stair ascent failed " + JSON.stringify(stair));
  climb(0, 0.05, 88);
  climb(0.05, 0, 46);
  if (stair.floor !== 0 || stair.x < 3.15) throw Error("Stair descent failed");
  console.log("Closed entrance, stair ascent and descent OK");
  for (let d of v.doors) d.col.setEnabled(false);
  v.world.step();
  walk(0, -0.05, 30);
  if (player.z > 18.2) throw Error("Entrance blocked");
  console.log("Entry OK");
  let errors = [];
  for (let f = 0; f < 2; f++) {
    const start = f ? [10, 89] : [33, 134],
      queue = [start],
      seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const [x, z] = queue[i],
        key = x * 1000 + z;
      if (
        seen.has(key) ||
        x < 2 ||
        x > 138 ||
        z < 2 ||
        z > 238 ||
        !v.free(x / 10, z / 10, f)
      )
        continue;
      seen.add(key);
      queue.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
    }
    console.log("Reachable", f, seen.size);
    for (let [name, x, z] of rooms[f]) {
      if (
        !v.free(x, z, f) ||
        !seen.has(Math.round(x * 10) * 1000 + Math.round(z * 10))
      )
        errors.push([name, v.free(x, z, f)]);
    }
  }
  return errors;
});
console.log(errors);
await b.close();
process.exitCode = errors.length ? 1 : 0;
