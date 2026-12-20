import * as T from "three";

// Cluster leaves on terminal twigs; bend different leaf species along the midrib.
export function garden() {
  const p: number[] = [],
    c: number[] = [],
    indices: number[] = [];
  const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  let seed = 9745;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const vertex = (point: T.Vector3, color: T.Color, lum: number) => {
    p.push(point.x, point.y, point.z);
    c.push(color.r * lum, color.g * lum, color.b * lum);
  };
  function leaf(
    o: T.Vector3,
    tip: T.Vector3,
    width: number,
    color: number,
    lum: number,
  ) {
    const d = tip.clone().sub(o),
      w = v(-d.z, 0, d.x).normalize().multiplyScalar(width);
    const k = p.length / 3,
      mid = o.clone().lerp(tip, 0.52);
    const col = new T.Color(color);
    vertex(o, col, lum * 0.38);
    vertex(mid.clone().add(w), col, lum * 0.77);
    vertex(mid.clone().add(v(0, width * 0.58, 0)), col, lum * 1.19);
    vertex(mid.clone().sub(w), col, lum * 0.88);
    vertex(tip, col, lum);
    for (const i of [0, 2, 1, 0, 3, 2, 2, 4, 1, 2, 3, 4]) indices.push(k + i);
  }
  function stem(a: T.Vector3, b: T.Vector3, r: number, t: number) {
    const y = b.clone().sub(a).normalize(),
      x = y
        .clone()
        .cross(v(1, 0, 0))
        .normalize(),
      z = x.clone().cross(y);
    const k = p.length / 3,
      col = new T.Color(0x78604b);
    for (let i = 0; i < 6; i++) {
      const d = x
        .clone()
        .multiplyScalar(Math.cos(i * 1.0472))
        .addScaledVector(z, Math.sin(i * 1.0472));
      vertex(a.clone().addScaledVector(d, r), col, 0.75 + rnd() * 0.21);
      vertex(b.clone().addScaledVector(d, t), col, 0.92 + rnd() * 0.25);
      const j = k + i * 2,
        n = k + ((i + 1) % 6) * 2;
      indices.push(j, j + 1, n, n, j + 1, n + 1);
    }
  }
  function branch(a: T.Vector3, axis: number, h: number, depth: number) {
    const b = a
      .clone()
      .add(
        v(
          h * Math.sin(axis) * 0.52,
          h * (0.66 + rnd() * 0.34),
          h * Math.cos(axis) * 0.52,
        ),
      );
    stem(a, b, 0.034 * h, 0.016 * h);
    if (depth === 1 || depth === 2) {
      for (let j = 0; j < 13; j++) {
        const a = rnd() * 6.28;
        const q = b
          .clone()
          .add(
            v(0.432 * Math.sin(a), 0.75 * rnd() - 0.41, 0.423 * Math.cos(a)),
          );
        stem(b, q, 0.017, 0.005);
        for (let k = 0; k < 7; k++)
          leaf(
            q,
            q
              .clone()
              .add(
                v(
                  0.262 * Math.cos(k),
                  rnd() * 0.395 - 0.18,
                  0.24 * Math.sin(k),
                ),
              ),
            0.046,
            0x688533,
            0.94 + rnd(),
          );
      }
    }
    if (depth > 0) {
      for (let j = 0; j < 3; j++)
        branch(
          b,
          axis + (j - 1) * 1.644 + rnd() * 0.651,
          h * (0.56 + rnd() * 0.25),
          depth - 1,
        );
    } else {
      for (let j = 0; j < 20; j++) {
        const angle = rnd() * 6.284,
          r = 0.13 + 0.36 * rnd(),
          s = rnd() - 0.4;
        const end = b
          .clone()
          .add(v(Math.sin(angle) * r, s * 0.73, Math.cos(angle) * r));
        const base = b.clone().lerp(end, 0.39);
        leaf(
          base,
          end,
          0.054 + 0.037 * rnd(),
          [0x497331, 0x7f9a2d, 0x415524, 0x99aa48][j % 4],
          0.58 + rnd() * 0.93 + s * 0.4,
        );
      }
    }
  }
  function clump(x: number, y: number, z: number, r: number, bright: number) {
    for (let i = 0; i < 54; i++) {
      const a = i * 2.4,
        l = 0.31 + 0.69 * rnd(),
        d = r * (0.22 + rnd() * 0.85);
      const base = v(x + Math.sin(a) * r * 0.24, y, z + Math.cos(a) * r * 0.24);
      leaf(
        base,
        base.clone().add(v(d * Math.sin(a), l * r * 1.21, d * Math.cos(a))),
        r * (0.045 + 0.101 * rnd()),
        [0x557b1b, 0x90ac25, 0x3e660d, 0xb1b932][i % 4],
        bright * (0.74 + rnd() * 0.91),
      );
    }
  }
  function fern(x: number, y: number, z: number, s: number) {
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4,
        rad = s * (0.37 + rnd() * 0.73),
        height = s * (0.69 + rnd() * 0.65);
      const at = (t: number, side = 0) =>
        v(
          x + Math.sin(a) * t * rad + Math.cos(a) * side,
          y + height * (1.86 * t - 1.48 * t * t),
          z + Math.cos(a) * rad * t - Math.sin(a) * side,
        );
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        for (let side of [-1, 1])
          leaf(
            at(t),
            at(t + 0.135, side * s * (0.06 + 0.115 * Math.sin(t * 3.1416))),
            0.029 * s,
            i % 2 ? 0x8aa83c : 0x496820,
            1.42,
          );
      }
    }
  }
  for (let i = 0; i < 7; i++)
    branch(v(-1.8 + i * 2.97, 0, -2.86), i * 3.72, 2.3 + rnd(), 3);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      branch(
        v(7 + s * (10.7 + rnd() * 1.45), 0, i * 4.91 + 3.2),
        i * 4.1,
        2.42 + rnd() * 1.4,
        3,
      );
    for (let i = 0; i < 22; i++)
      clump(7 + s * 9.61, 0, 1.18 * i, 1.14 + rnd() * 0.83, 1.1);
  }
  // Strelitzia blades with a raised midrib, ribbed lamina and split margins.
  function tropical(x: number, y: number, z: number, h: number) {
    const base = v(x, y, z);
    for (let i = 0; i < 13; i++) {
      const angle = i * 2.4 + x,
        reach = h * (0.17 + (0.49 * i) / 13),
        high = h * (0.96 + 0.14 * rnd() - (0.29 * i) / 13);
      const axis = v(Math.sin(angle), 0, Math.cos(angle)),
        across = v(-axis.z, 0, axis.x);
      const root = base
        .clone()
        .addScaledVector(axis, reach * 0.28)
        .add(v(0, high * 0.42, 0));
      stem(base, root, 0.009 * h, 0.005 * h);
      const tint = new T.Color([0x59851b, 0x407328, 0x719530, 0x345f1f][i % 4]);
      for (let j = 0; j <= 18; j++) {
        const t = j / 18,
          arc = Math.sin(t * Math.PI);
        const mid = root
          .clone()
          .addScaledVector(axis, reach * (0.72 * t - 0.12 * arc))
          .add(v(0, high * (0.58 * t + 0.148 * arc), 0));
        const width = h * 0.082 * Math.pow(arc, 0.61);
        const start = p.length / 3;
        for (let k = -2; k <= 2; k++) {
          const edge = Math.abs(k) / 2;
          const cut = edge === 1 && rnd() < 0.085 ? 0.28 : 1;
          const point = mid
            .clone()
            .addScaledVector(across, k * 0.5 * width * cut);
          point.y +=
            width * (edge * (0.21 * Math.sin(j * 1.51 + i) - 0.41) + 0.09 * k);
          vertex(
            point,
            tint,
            (0.67 + 0.72 * t) * (k === 0 ? 1.66 : j % 2 ? 0.91 : 1.05),
          );
          if (j && k > -2) {
            const n = start + k + 2;
            indices.push(n - 6, n - 5, n, n - 6, n, n - 1);
          }
        }
      }
    }
  }
  return {
    tropical,
    clump,
    fern,
    tree: branch,
    finish() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const mesh = new T.Mesh(
        g,
        new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      );
      mesh.receiveShadow = true;
      return mesh;
    },
  };
}
