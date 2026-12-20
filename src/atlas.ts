import * as T from "three";

// Deterministic UV charts shared by the offline ray tracer and runtime.
export function lightAtlas() {
  const charts: {
    area: number;
    w: number;
    h: number;
    start: number;
    uv: T.BufferAttribute;
    points: number[];
  }[] = [];
  const size = 2048;
  function register(g: T.BufferGeometry, yOffset: number) {
    const p = g.getAttribute("position");
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2);
    g.setAttribute("bakedUV", uv);
    if (p.count !== 36) return;
    for (let start = 0; start < 36; start += 6) {
      const [o, a, b] = [0, 1, 2].map((i) =>
        new T.Vector3().fromBufferAttribute(p, start + i),
      );
      a.sub(o);
      b.sub(o);
      o.y += yOffset;
      const w = a.length(),
        h = b.length();
      if (w * h < 0.052 || Math.min(w, h) < 0.047 || Math.max(w, h) > 26)
        continue;
      charts.push({ area: w * h, w, h, start, uv, points: [...o, ...a, ...b] });
    }
  }
  function pack() {
    charts.sort((a, b) => b.h - a.h);
    for (let density = 26; density >= 8; density--) {
      let x = 2,
        y = 2,
        row = 0;
      const records: number[] = [];
      for (const c of charts) {
        const w = Math.max(2, Math.ceil(c.w * density)),
          h = Math.max(2, Math.ceil(c.h * density));
        if (x + w + 2 > size) {
          y += row + 4;
          x = 2;
          row = 0;
        }
        if (y + h + 2 > size) break;
        row = Math.max(row, h);
        records.push(x, y, w, h, ...c.points);
        const xx = x,
          yy = y;
        [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 0],
          [1, 1],
          [0, 1],
        ].forEach(([a, b], i) =>
          c.uv.setXY(
            c.start + i,
            (xx + a * (w - 1) + 0.5) / size,
            (yy + b * (h - 1) + 0.5) / size,
          ),
        );
        x += w + 4;
      }
      if (records.length === 13 * charts.length) return records;
    }
    throw Error("Lightmap capacity exceeded");
  }
  return { register, pack };
}
