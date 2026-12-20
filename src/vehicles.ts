import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Continuous cross sections keep the shoulder, hood and windscreen aligned.
export function crossover(dark: boolean) {
  const group = new T.Group();
  const paint = new T.MeshPhysicalMaterial({
    color: dark ? 0x191e21 : 0xd5d7d6,
    metalness: 0.52,
    roughness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
  });
  const glass = new T.MeshStandardMaterial({
    color: 0x172328,
    roughness: 0.08,
    metalness: 0.75,
    envMapIntensity: 2.7,
  });
  const chrome = new T.MeshStandardMaterial({
    color: 0xc6c8ce,
    metalness: 0.84,
    roughness: 0.26,
    envMapIntensity: 2,
  });
  const rubber = new T.MeshStandardMaterial({
    color: 0x101011,
    roughness: 0.72,
  });
  const lens = new T.MeshStandardMaterial({
    color: 0xe3f7ff,
    emissive: 0x90bada,
    emissiveIntensity: 0.8,
  });
  const rear = new T.MeshStandardMaterial({ color: 0xa60100 });
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function add(
    g: T.BufferGeometry,
    m: T.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute("uv");
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    if (!batches.has(m)) batches.set(m, []);
    batches.get(m)!.push(g);
  }
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    r = 0.014,
    a = 0,
  ) {
    add(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z, 0, a);
  }
  function line(points: number[][], r: number, m: T.Material) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        Math.max(6, points.length * 3),
        r,
        6,
        false,
      ),
      m,
    );
  }
  type Profile = [number, number, number, number];
  function shell(rows: Profile[], m: T.Material) {
    const vertices: number[] = [],
      indices: number[] = [],
      sides = 36;
    for (const [i, [z, w, low, high]] of rows.entries()) {
      for (let j = 0; j < sides; j++) {
        const a = (j * 2 * Math.PI) / sides;
        const signed = (v: number) =>
          Math.sign(v) * Math.pow(Math.abs(v), 0.425);
        const v = signed(Math.sin(a));
        vertices.push(
          w * signed(Math.cos(a)) * (1 - 0.045 * v * v),
          (low + high) / 2 + v * (high - low) * 0.5,
          z,
        );
        if (i) {
          const k = i * sides + j,
            n = i * sides + ((j + 1) % sides);
          indices.push(k - sides, n - sides, k, n - sides, n, k);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g, m);
  }
  shell(
    [
      [-2.2, 0.01, 0.62, 0.64],
      [-2.18, 0.76, 0.39, 1.04],
      [-2.07, 0.921, 0.315, 1.14],
      [-1.68, 0.974, 0.282, 1.182],
      [-1.18, 0.957, 0.28, 1.139],
      [-0.1, 0.93, 0.275, 1.087],
      [1.19, 0.969, 0.27, 1.069],
      [1.64, 0.979, 0.296, 1.046],
      [1.95, 0.936, 0.302, 1],
      [2.107, 0.874, 0.321, 0.946],
      [2.178, 0.671, 0.37, 0.904],
      [2.19, 0.01, 0.516, 0.758],
    ],
    paint,
  );
  const lift = dark ? 0.073 : 0;
  shell(
    [
      [-2.12, 0.16, 1, 1.13],
      [-1.777, 0.791, 1.01, 1.542 + lift],
      [-1.453, 0.834, 1, 1.604 + lift],
      [-0.24, 0.829, 0.96, 1.626 + lift],
      [0.39, 0.822, 0.895, 1.599 + lift],
      [0.57, 0.819, 0.894, 1.536 + lift],
      [1.155, 0.865, 0.911, 1.097],
      [1.245, 0.242, 0.929, 0.991],
    ],
    glass,
  );
  shell(
    [
      [-1.92, 0.041, 1.502, 1.527],
      [-1.737, 0.703, 1.507 + lift, 1.591 + lift],
      [-1.39, 0.773, 1.575 + lift, 1.658 + lift],
      [-0.18, 0.785, 1.592 + lift, 1.686 + lift],
      [0.33, 0.74, 1.56 + lift, 1.651 + lift],
      [0.53, 0.615, 1.518 + lift, 1.574 + lift],
      [0.564, 0.038, 1.511 + lift, 1.52 + lift],
    ],
    paint,
  );
  for (const s of [-1, 1]) {
    line(
      [
        [s * 0.842, 1.045, 1.134],
        [s * 0.767, 1.274, 0.89],
        [s * 0.711, 1.55 + lift, 0.483],
        [s * 0.701, 1.607 + lift, 0.14],
        [s * 0.705, 1.61 + lift, -1.38],
        [s * 0.78, 1.47 + lift, -1.76],
        [s * 0.869, 1.126, -2.021],
      ],
      0.046,
      paint,
    );
    line(
      [
        [s * 0.61, 1.688 + lift, 0.271],
        [s * 0.611, 1.72 + lift, -0.35],
        [s * 0.605, 1.687 + lift, -1.55],
      ],
      0.021,
      chrome,
    );
    line(
      [
        [s * 0.86, 1.032, 1.19],
        [s * 0.883, 1.054, -0.51],
        [s * 0.86, 1.114, -1.91],
      ],
      0.017,
      chrome,
    );
    panel(s * 0.827, 1.301 + lift / 2, -0.29, 0.044, 0.55 + lift, 0.14, rubber);
    panel(s * 0.971, 1.12, 0.809, 0.283, 0.119, 0.185, paint, 0.055);
    panel(s * 0.967, 1.101, 0.896, 0.213, 0.016, 0.012, lens);
    panel(s * 0.949, 0.291, 0, 0.069, 0.064, 2.29, rubber);
    for (const z of [-0.993, 0.138])
      panel(s * 0.944, 0.914, z, 0.03, 0.039, 0.198, chrome);
    for (const z of [-1.394, 1.424]) {
      add(
        new T.TorusGeometry(0.319, 0.074, 10, 40),
        rubber,
        s * 0.917,
        0.396,
        z,
        0,
        Math.PI / 2,
      );
      add(
        new T.CylinderGeometry(0.377, 0.377, 0.224, 40),
        rubber,
        s * 0.881,
        0.396,
        z,
        0,
        0,
        Math.PI / 2,
      );
      add(
        new T.TorusGeometry(0.242, 0.017, 6, 36),
        chrome,
        s * 0.998,
        0.396,
        z,
        0,
        Math.PI / 2,
      );
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        add(
          new T.BoxGeometry(0.021, 0.032, 0.202),
          chrome,
          s * 0.999,
          0.396 + Math.sin(a) * 0.135,
          z + Math.cos(a) * 0.135,
          -a + 0.165,
        );
      }
      add(
        new T.CylinderGeometry(0.058, 0.058, 0.024, 16),
        chrome,
        s * 1.009,
        0.396,
        z,
        0,
        0,
        Math.PI / 2,
      );
      const arch = [];
      for (let i = 0; i <= 14; i++) {
        const a = (i * Math.PI) / 14;
        arch.push([
          s * 0.965,
          0.387 + 0.428 * Math.sin(a),
          z + 0.427 * Math.cos(a),
        ]);
      }
      line(arch, 0.031, rubber);
    }
    panel(
      s * 0.692,
      0.812,
      2.133,
      0.49,
      0.166,
      0.128,
      rubber,
      0.046,
      s * 0.253,
    );
    panel(s * 0.694, 0.863, 2.202, 0.394, 0.023, 0.024, lens, 0.009, s * 0.253);
    for (let i = 0; i < 3; i++)
      panel(
        s * (0.561 + i * 0.088),
        0.798,
        2.241 - i * 0.025,
        0.064,
        0.049,
        0.016,
        chrome,
      );
    panel(
      s * 0.721,
      0.47,
      2.141,
      0.296,
      0.195,
      0.092,
      rubber,
      0.052,
      s * 0.285,
    );
    panel(s * 0.731, 0.48, 2.194, 0.17, 0.021, 0.033, lens, 0.01, s * 0.285);
    panel(
      s * 0.683,
      0.934,
      -2.148,
      0.426,
      0.14,
      0.077,
      rear,
      0.034,
      -s * 0.213,
    );
    line(
      [
        [s * 0.932, 0.943, 1.742],
        [s * 0.75, 0.992, 2.001],
        [s * 0.42, 0.948, 2.152],
        [0, 0.931, 2.186],
      ],
      0.011,
      chrome,
    );
  }
  panel(0, 0.611, 2.19, 1.132, 0.513, 0.098, chrome, 0.049);
  panel(0, 0.606, 2.217, 1.084, 0.478, 0.074, rubber, 0.035);
  if (dark)
    for (let i = -12; i <= 12; i++)
      panel(i * 0.041, 0.614, 2.26, 0.012, 0.399, 0.019, chrome);
  else
    for (let i = 0; i < 6; i++)
      panel(0, 0.412 + i * 0.072, 2.261, 1.037, 0.019, 0.017, chrome);
  panel(0, 0.506, 2.287, 0.46, 0.113, 0.034, rubber);
  panel(0, 0.315, 2.136, 1.643, 0.078, 0.165, rubber, 0.038);
  panel(0, 0.32, 2.217, 1.143, 0.049, 0.028, chrome);
  add(new T.TorusGeometry(0.077, 0.011, 8, 32), chrome, 0, 0.705, 2.278);
  for (const [m, geos] of batches) {
    const o = new T.Mesh(mergeGeometries(geos), m);
    o.castShadow = o.receiveShadow = true;
    group.add(o);
  }
  return group;
}
