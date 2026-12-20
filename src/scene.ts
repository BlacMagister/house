import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import R from "@dimforge/rapier3d-compat";

export const rooms: [string, number, number, number?][][] = [
  [
    ["Carport", 7.9, 23.4],
    ["Ruang tamu", 5, 18.35],
    ["Toilet tamu", 1.5, 14.7, 3.14],
    ["Ruang keluarga", 7.9, 12.85, 1],
    ["Dapur", 3.95, 8, 1.2],
    ["Ruang makan", 5, 8.6, -0.9],
    ["Kolam renang", 10.3, 13.4],
    ["Kamar putri", 8.8, 16.8, -1.4],
    ["KM putri", 11.85, 18, -1.57],
    ["Studio seni", 3, 3.2],
    ["Laundry", 3.7, 4.4, 1.57],
    ["Kolam koi", 6, 4.6, -0.6],
    ["Gazebo", 11.8, 3.45],
    ["Tangga", 1.57, 9.3, 3.14],
  ],
  [
    ["Kamar utama", 4.85, 16, 0.6],
    ["KM utama", 7.02, 17.28, 3.14],
    ["Walk-in closet", 6.25, 14.65],
    ["Balkon utama", 5, 20.4, 1.57],
    ["Kamar putra", 10.1, 16.25, -1],
    ["KM putra", 11.1, 14.75, -1.57],
    ["Balkon putra", 10, 20.45, -1.57],
    ["Ruang keluarga", 5.25, 11.7],
    ["Perpustakaan", 2.4, 9, 1.57],
    ["Area anak", 7.1, 9, -1.57],
    ["Teras BBQ", 10.45, 9],
    ["Gym", 4.5, 5.6, 0.64],
    ["Pilates", 6.1, 5.6, -0.25],
    ["Tangga", 1.25, 14.65],
  ],
];
export const H = 3.55;
export async function make() {
  const files = (window as any).villaAssets || {};
  T.DefaultLoadingManager.setURLModifier((url) => files[url] || (url.startsWith("/") ? import.meta.env.BASE_URL + url.slice(1) : url));
  const loader = new GLTFLoader();
  const [palm, sofa, env] = await Promise.all([
    loader.loadAsync("/palm.glb"),
    loader.loadAsync("/sofa.glb"),
    new HDRLoader().loadAsync("/dawn.hdr"),
    R.init(),
  ]);
  env.mapping = T.EquirectangularReflectionMapping;
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const groups = Array.from({ length: 5 }, () => new T.Group());
  let f = 0,
    seed = 712;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mat = (color: string, file = "", roughness = 0.69) => {
    const map = file ? new T.TextureLoader().load("/" + file + ".jpg") : null;
    if (map) {
      map.colorSpace = T.SRGBColorSpace;
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
    }
    return new T.MeshStandardMaterial({ color, map, roughness });
  };
  const lime = mat("#ece9e1"),
    oak = mat("#dcac7d", "oak_veneer_01"),
    deck = mat("#f2cb9c", "brown_planks_03"),
    stone = mat("#f6efe4", "marble_01", 0.32),
    grass = mat("#83a657", "grass_path_2"),
    trim = mat("#282624"),
    brass = mat("#cf9857", "", 0.26),
    linen = mat("#f7e5cd"),
    accent = mat("#98a797"),
    blue = mat("#35516c"),
    rose = mat("#ed9caa"),
    charcoal = mat("#40434a"),
    tile = mat("#a59c90", "beige_wall_001"),
    white = mat("#fffdfa"),
    green = mat("#25491b"),
    leaf = mat("#4e721e"),
    glass = mat("#91bfc5", "", 0.12),
    glow = mat("#ffe6a8"),
    water = mat("#15a7af", "", 0.14);
  glass.transparent = true;
  glass.opacity = 0.24;
  glass.depthWrite = false;
  glass.metalness = 0.4;
  glow.emissive.set("#ffbc60");
  glow.emissiveIntensity = 2;
  brass.metalness = 0.63;
  water.transparent = true;
  water.opacity = 0.76;
  water.metalness = 0.27;
  water.side = T.DoubleSide;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!,
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "#130900af");
  grad.addColorStop(0.62, "#13090066");
  grad.addColorStop(1, "#13090000");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const ao = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  const batches = groups.map(() => new Map<T.Material, T.BufferGeometry[]>());
  function add(
    g: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    a = 0,
    b = 0,
    c = 0,
  ) {
    if (g.index) g = g.toNonIndexed();
    g.rotateX(b).rotateZ(c).rotateY(a).translate(x, y, z);
    const map = batches[f];
    if (!map.has(m)) map.set(m, []);
    map.get(m)!.push(g);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    a = 0,
    r = 0,
    b = 0,
    c = 0,
  ) {
    const g = r
      ? new RoundedBoxGeometry(w, h, d, 2, r)
      : new T.BoxGeometry(w, h, d);
    if ((m as T.MeshStandardMaterial).map) {
      const u = g.attributes.uv,
        n = g.attributes.normal;
      for (let i = 0; i < u.count; i++)
        u.setXY(
          i,
          (u.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? d : w)) / 2.6,
          (u.getY(i) * (Math.abs(n.getY(i)) > 0.5 ? d : h)) / 2.6,
        );
    }
    add(g, m, x, y, z, a, b, c);
  }
  const ball = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    a = 0,
    b = 0,
    c = 0,
  ) => add(new T.SphereGeometry(1, 10, 7).scale(w, h, d), m, x, y, z, a, b, c);
  const cyl = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m: T.Material,
    s = r,
  ) => add(new T.CylinderGeometry(r, s, h, 24), m, x, y, z);
  const shade = (x: number, z: number, w: number, d: number, y = 0.012) =>
    add(new T.PlaneGeometry(w * 1.65, d * 1.65), ao, x, y, z, 0, -Math.PI / 2);
  const plans: number[][][] = [[], []];
  function block(x: number, z: number, w: number, d: number, plan = false) {
    if (plan) plans[f].push([x, z, w, d]);
    return world.createCollider(
      R.ColliderDesc.cuboid(w / 2, 1, d / 2).setTranslation(
        x,
        (f === 1 ? H : 0) + 1,
        z,
      ),
    );
  }
  function solid(
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    m: T.Material = lime,
  ) {
    box(x, h / 2, z, w, h, d, m);
    block(x, z, w, d, h > 2);
    shade(x, z, w + 0.2, d + 0.2);
  }
  const doors: {
    obj: T.Group;
    x: number;
    z: number;
    col: R.Collider;
    open: boolean;
    f: number;
  }[] = [];
  function panel(
    x: number,
    z: number,
    length: number,
    side = false,
    door = false,
    m = glass,
    height = 3.3,
  ) {
    const w = side ? 0.065 : length,
      d = side ? length : 0.065;
    const part = (
      p: number,
      y: number,
      l: number,
      h: number,
      t: number,
      k: T.Material,
    ) =>
      box(
        x + (side ? 0 : p),
        y,
        z + (side ? p : 0),
        side ? t : l,
        h,
        side ? l : t,
        k,
      );
    if (door) {
      const obj = new T.Group();
      obj.position.set(
        x - (side ? 0 : length / 2),
        0,
        z - (side ? length / 2 : 0),
      );
      const slab = new T.Mesh(new T.BoxGeometry(w, 2.55, d), m);
      slab.position.set(side ? 0 : length / 2, 1.275, side ? length / 2 : 0);
      slab.castShadow = true;
      obj.add(slab);
      const handle = new T.Mesh(
        new T.BoxGeometry(side ? 0.2 : 0.045, 0.55, side ? 0.045 : 0.2),
        brass,
      );
      handle.position.set(
        side ? 0 : length - 0.15,
        1.2,
        side ? length - 0.15 : 0,
      );
      obj.add(handle);
      groups[f].add(obj);
      doors.push({ x, z, col: block(x, z, w, d), f, obj, open: false });
      part(0, 2.925, length, 0.75, 0.14, lime);
    } else {
      part(0, height / 2, length, height, 0.026, m);
      block(x, z, w, d, true);
      const count = Math.ceil(length / 1.45);
      for (let j = 1; j < count; j++)
        part(length * (j / count - 0.5), height / 2, 0.045, height, 0.08, trim);
    }
    for (const i of [-1, 1])
      part((i * length) / 2, height / 2, 0.065, height, 0.09, trim);
    part(0, height - 0.04, length, 0.08, 0.09, trim);
    part(0, 0.035, length, 0.07, 0.09, trim);
  }
  function wall(
    x: number,
    z: number,
    len: number,
    side = false,
    gap = 0,
    size = 1.15,
    m = oak,
  ) {
    const run = (start: number, end: number) => {
      let p = (start + end) / 2;
      if (end > start)
        solid(
          x + (side ? 0 : p),
          z + (side ? p : 0),
          side ? 0.16 : end - start,
          side ? end - start : 0.16,
          3.3,
        );
    };
    if (!gap) return run(0, len);
    run(0, gap - size / 2);
    run(gap + size / 2, len);
    panel(x + (side ? 0 : gap), z + (side ? gap : 0), size, side, true, m);
  }
  function model(root: T.Group, x: number, z: number, s: number, a: number) {
    const o = root.clone();
    o.position.set(x, 0, z);
    o.rotation.y = a;
    o.scale.setScalar(s);
    o.traverse((v) => {
      if (v instanceof T.Mesh) {
        v.castShadow = v.receiveShadow = true;
        v.material.side = T.DoubleSide;
      }
    });
    groups[f].add(o);
  }
  function tree(x: number, z: number, s = 1) {
    model(palm.scene, x, z, s, rand() * 6);
    shade(x, z, 2 * s, 2 * s);
  }
  function plant(x: number, z: number, s = 1, pot = true) {
    if (pot) cyl(x, 0.25 * s, z, 0.29 * s, 0.5 * s, stone, 0.19 * s);
    shade(x, z, s, s);
    for (let i = 0; i < 13; i++) {
      let a = i * 2.4,
        t = s * (0.18 + rand() * 0.2);
      ball(
        x + Math.sin(a) * t,
        (pot ? 0.82 : 0.39) * s,
        z + Math.cos(a) * t,
        0.105 * s,
        0.34 * s + rand() * 0.25 * s,
        0.038 * s,
        i % 3 ? green : leaf,
        a,
        0.32 + rand() * 0.89,
      );
    }
  }
  function couch(x: number, z: number, a = 0) {
    model(sofa.scene, x, z, 1, a);
    const side = Math.abs(Math.sin(a)) > 0.8;
    block(x, z, side ? 0.8 : 2, side ? 2 : 0.8);
    shade(x, z, side ? 1 : 2.15, side ? 2.15 : 1);
    for (let i of [-1, 1])
      box(
        x + i * 0.68 * Math.cos(a),
        0.79,
        z - i * 0.68 * Math.sin(a),
        0.41,
        0.4,
        0.17,
        accent,
        a,
        0.08,
        -0.22,
        i * 0.22,
      );
  }
  function table(x: number, z: number, w: number, d: number, h = 0.76) {
    shade(x, z, w, d);
    block(x, z, w, d);
    box(x, h, z, w, 0.09, d, oak, 0, 0.044);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        cyl(x + i * w * 0.39, h / 2, z + j * d * 0.33, 0.04, h, trim);
    cyl(x, h + 0.14, z, 0.08, 0.2, linen, 0.135);
    for (let j = 0; j < 6; j++)
      ball(
        x + 0.11 * Math.sin(j),
        h + 0.32,
        z + 0.1 * Math.cos(j),
        0.05,
        0.18,
        0.03,
        green,
        j,
        0.78,
      );
  }
  function chair(x: number, z: number, a = 0) {
    const dx = Math.sin(a),
      dz = Math.cos(a);
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        cyl(x + i * 0.17, 0.23, z + j * 0.17, 0.023, 0.46, oak);
    box(x, 0.48, z, 0.54, 0.12, 0.52, linen, a, 0.055);
    box(
      x + 0.24 * dx,
      0.73,
      z + 0.24 * dz,
      0.55,
      0.5,
      0.105,
      accent,
      a,
      0.05,
      0.12,
    );
    shade(x, z, 0.6, 0.6);
    block(x, z, 0.45, 0.45);
  }
  function dining(x: number, z: number) {
    table(x, z, 2.65, 1.04);
    for (let i of [-1, 0, 1])
      for (let j of [-1, 1]) {
        chair(x + i * 0.81, z + j * 0.84, j < 0 ? Math.PI : 0);
        cyl(x + i * 0.81, 0.82, z + j * 0.32, 0.16, 0.025, white);
      }
  }
  function bed(x: number, z: number, m: T.Material, dir = 1) {
    shade(x, z, 2.45, 2.7);
    block(x, z, 2.2, 2.2);
    box(x, 0.25, z, 2.18, 0.44, 2.22, oak, 0, 0.06);
    box(x, 0.56, z, 2.12, 0.29, 2.2, white, 0, 0.12);
    for (let i = -3; i <= 3; i++)
      box(x + i * 0.34, 0.84, z - dir * 1.14, 0.335, 1.62, 0.14, m, 0, 0.055);
    box(x, 0.72, z + dir * 0.27, 2.2, 0.19, 1.75, linen, 0, 0.09);
    box(x, 0.82, z + dir * 0.68, 2.23, 0.09, 0.61, m, 0, 0.044);
    for (let i of [-1, 1]) {
      box(
        x + i * 0.51,
        0.84,
        z - dir * 0.79,
        0.93,
        0.26,
        0.51,
        white,
        0,
        0.125,
        dir * 0.25,
      );
      cyl(x + i * 1.36, 0.28, z - dir * 0.86, 0.24, 0.56, oak);
      cyl(x + i * 1.36, 0.79, z - dir * 0.86, 0.025, 0.46, brass);
      cyl(x + i * 1.36, 0.98, z - dir * 0.86, 0.14, 0.24, glow, 0.2);
    }
  }
  function bath(x: number, z: number) {
    box(x, 0.43, z, 0.73, 0.75, 0.49, oak, 0, 0.04);
    ball(x, 0.84, z, 0.38, 0.11, 0.26, white);
    cyl(x, 0.99, z - 0.18, 0.022, 0.25, brass);
    box(x, 1.6, z - 0.23, 0.75, 0.95, 0.04, glass);
    ball(x + 1, 0.27, z + 0.16, 0.245, 0.24, 0.34, white);
    box(x + 1, 0.58, z - 0.08, 0.46, 0.65, 0.2, white, 0, 0.08);
    block(x + 0.5, z, 1.6, 0.56);
  }
  function shelves(x: number, z: number, n: number) {
    for (let i = 0; i <= n; i++)
      box(x + i * 0.85, 1.38, z, 0.05, 2.76, 0.37, oak);
    for (let j = 0; j < 7; j++) {
      box(x + n * 0.425, 0.1 + j * 0.43, z, n * 0.85, 0.05, 0.36, oak);
      if (j < 6)
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 8; k++) {
            let h = 0.18 + rand() * 0.19;
            box(
              x + i * 0.85 + 0.11 + k * 0.085,
              0.13 + j * 0.43 + h / 2,
              z,
              0.075,
              h,
              0.23,
              [blue, linen, oak, accent, rose][Math.floor(rand() * 5)],
            );
          }
    }
    block(x + n * 0.425, z, n * 0.85, 0.36);
  }
  const mosaic = mat("#34999c", "", 0.3);
  const waters: T.Mesh<T.PlaneGeometry>[] = [];
  function pool(x: number, z: number, w: number, d: number) {
    block(x, z, w, d);
    box(x, 0.018, z, w, 0.03, d, d > 4 ? mosaic : blue);
    if (d > 4) {
      for (let i = 0; i < 22; i++)
        box(x - w / 2 + (i * w) / 22, 0.035, z, 0.009, 0.004, d, linen);
      for (let i = 0; i < 45; i++)
        box(x, 0.035, z - d / 2 + (i * d) / 45, w, 0.004, 0.009, linen);
    }
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d, 60, 90), water);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.073, z);
    groups[f].add(mesh);
    waters.push(mesh);
    for (let i of [-1, 1]) {
      box(x + (i * w) / 2, 0.05, z, 0.13, 0.12, d, stone);
      box(x, 0.05, z + (i * d) / 2, w, 0.12, 0.13, stone);
    }
  }
  const fish: T.Group[] = [];
  box(7, -0.16, 12, 14, 0.28, 24, grass);
  box(5, -0.12, 12, 9.4, 0.24, 14, stone);
  box(11.7, -0.12, 16.5, 4.4, 0.24, 5, stone);
  box(2.9, -0.12, 3, 4, 0.24, 5, stone);
  box(11.58, -0.12, 9.46, 4.2, 0.24, 9, deck);
  box(5.48, -0.12, 21.5, 10.9, 0.24, 5, tile);
  for (let j = 0; j < 20; j++)
    box(5.5, 0.002, 19 + j * 0.26, 10.9, 0.003, 0.008, charcoal);
  for (let j = 0; j < 6; j++)
    box(11.9, 0.02, 19.5 + j * 0.81, 1.32, 0.05, 0.66, stone);
  for (let j = 0; j < 6; j++)
    box(5.65, 0.02, 0.8 + j * 0.79, 1.26, 0.05, 0.7, stone);
  for (let i = 0; i < 6; i++)
    box(6.49 + i * 0.87, 0.02, 4.55, 0.87, 0.05, 0.74, stone); // garden path
  wall(0.3, 5, 14, true);
  wall(0.3, 5, 0.7);
  wall(1, 1, 4, true);
  wall(1, 1, 4);
  wall(5, 1, 4, true, 1.35, 1.12, glass);
  wall(1, 3.55, 4, false, 2.05);
  wall(1, 5, 4, false, 2.55);
  panel(7.25, 5, 4.5);
  panel(9.5, 7.5, 5, true);
  panel(9.5, 10.72, 1.44, true, true);
  panel(9.5, 12.72, 2.56, true);
  wall(0.3, 14, 2.04);
  wall(0.3, 16.1, 2.04);
  wall(2.34, 14, 2.1, true, 1);
  bath(0.82, 15.68);
  wall(8, 14, 5.8, false, 1.1);
  wall(8, 14, 5, true);
  wall(13.8, 14, 5, true);
  wall(11.4, 16.94, 2.4);
  wall(11.4, 16.94, 2.06, true, 1);
  bath(12.05, 17.35);
  bed(12, 15.56, rose);
  box(9.65, 0.018, 17.6, 2, 0.027, 2.35, rose, 0, 0.012);
  table(9.6, 18.45, 1.55, 0.58);
  panel(9.7, 19, 3.4);
  wall(11.4, 19, 2.4);
  panel(2.2, 19, 3.8);
  panel(5, 19, 1.8, false, true, oak);
  panel(6.95, 19, 2.1);
  couch(3.25, 16.7, Math.PI / 2);
  couch(5, 15.25, Math.PI);
  table(5, 16.75, 1.36, 0.71, 0.4);
  plant(7.4, 18.3);
  plant(1.05, 18.3);
  solid(7.68, 16.66, 0.39, 2.8, 0.54, oak);
  box(7.45, 1.46, 16.66, 0.08, 1.21, 2.05, trim);
  couch(4.25, 11.35, Math.PI / 2);
  couch(5.83, 12.62);
  table(6.16, 11.16, 1.2, 0.84, 0.42);
  solid(9.18, 12.64, 0.34, 1.59, 0.57, oak);
  box(9, 1.48, 12.64, 0.08, 1.32, 2.21, trim);
  dining(6.86, 7.16);
  for (let i = 0; i < 5; i++) {
    solid(0.69, 5.57 + i * 0.59, 0.62, 0.58, 0.93, oak);
    box(0.64, 2.14, 5.57 + i * 0.59, 0.51, 0.81, 0.575, oak);
    box(0.915, 2.14, 5.57 + i * 0.59, 0.046, 0.77, 0.548, linen);
    box(0.944, 1.82, 5.57 + i * 0.59, 0.02, 0.022, 0.28, brass);
    box(1.012, 0.48, 5.57 + i * 0.59, 0.026, 0.77, 0.55, oak);
    box(1.037, 0.74, 5.57 + i * 0.59, 0.027, 0.032, 0.32, brass);
  }
  box(0.69, 0.96, 6.75, 0.711, 0.085, 3.03, stone);
  box(0.65, 1.708, 6.75, 0.49, 0.036, 2.93, glow);
  box(0.408, 1.36, 6.75, 0.05, 0.88, 3, stone);
  box(0.7, 1.009, 6.68, 0.46, 0.02, 0.81, trim);
  cyl(0.5, 1.16, 6.68, 0.023, 0.33, brass);
  box(0.61, 1.32, 6.68, 0.24, 0.04, 0.034, brass);
  solid(0.76, 9.04, 0.81, 1.13, 2.56, charcoal);
  for (let i of [-1, 1]) {
    box(1.172, 1.29, 9.04 + i * 0.28, 0.043, 2.43, 0.548, tile);
    box(1.222, 1.29, 9.04 + i * 0.075, 0.043, 0.84, 0.029, trim);
  }
  for (let i = 0; i < 18; i++)
    box(0.4, 1.64, 10.08 + i * 0.22, 0.087, 3.29, 0.105, oak);
  box(0.306, 3.406, 12, 0.181, 0.35, 4.28, lime);
  for (let j of [5.38, 13.51]) {
    box(4.98, 3.16, j, 8.72, 0.145, 0.25, linen);
    box(4.98, 3.075, j, 8.59, 0.024, 0.029, glow);
  }
  for (let j of [1.33, 8.97]) {
    box(j, 3.16, 9.44, 0.24, 0.145, 7.97, linen);
    box(j, 3.075, 9.44, 0.035, 0.025, 7.97, glow);
  }
  box(5.96, 0.016, 11.4, 4.51, 0.029, 3.26, mat("#cebda4"));
  box(5.93, 0.032, 11.37, 4.25, 0.009, 3.06, mat("#e6d5c1"));
  solid(2.62, 6.95, 2.48, 0.87, 0.93, oak);
  box(2.62, 0.95, 6.95, 2.56, 0.08, 0.94, stone);
  for (let j = 0; j < 3; j++) {
    let x = 1.8 + j * 0.8;
    chair(x, 7.8);
    cyl(x, 2.97, 6.95, 0.014, 0.7, trim);
    cyl(x, 2.52, 6.95, 0.12, 0.22, brass, 0.24);
    ball(x, 2.42, 6.95, 0.14, 0.066, 0.14, glow);
  }
  for (let x of [1.54, 2.36]) {
    box(x, 0.53, 4.24, 0.78, 1.04, 0.83, white, 0, 0.06);
    ball(x, 0.5, 4.66, 0.28, 0.28, 0.04, trim);
    ball(x, 0.5, 4.69, 0.225, 0.225, 0.046, blue);
    block(x, 4.24, 0.78, 0.84);
  }
  for (let x of [1.88, 3.73]) {
    for (let i of [-1, 1])
      box(
        x + i * 0.29,
        0.88,
        1.82,
        0.055,
        1.76,
        0.055,
        oak,
        0,
        0,
        -0.12,
        i * 0.14,
      );
    box(x, 1.15, 1.96, 0.91, 1.05, 0.055, linen);
    ball(x, 1.25, 2, 0.25, 0.25, 0.02, x > 2 ? rose : accent);
    box(x, 0.9, 2, 0.86, 0.36, 0.04, blue);
    block(x, 1.82, 0.95, 0.32);
  }
  pool(11.86, 8.43, 2.97, 6.28);
  pool(8.14, 2.48, 3.3, 3.13);
  for (let i = 0; i < 10; i++) {
    let o = new T.Group();
    fish.push(o);
    groups[f].add(o);
    for (let j = 0; j < 3; j++) {
      const p = new T.Mesh(
        new T.SphereGeometry(1, 9, 6),
        j === 1 ? white : mat("#ff7422"),
      );
      p.scale.set(j === 2 ? 0.088 : 0.055, 0.04, j === 2 ? 0.055 : 0.12);
      p.position.z = j * 0.11;
      o.add(p);
    }
  }
  for (let x of [11.38, 12.65]) {
    box(x, 0.26, 12.74, 0.72, 0.16, 1.96, linen, 0, 0.065);
    box(x, 0.5, 13.34, 0.72, 0.15, 0.83, linen, 0, 0.057, -0.52);
    solid(x, 12.74, 0.62, 1.69, 0.22, oak);
  }
  box(11.85, 0.065, 2.26, 3.05, 0.16, 3.12, deck);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      solid(11.85 + 1.4 * i, 2.26 + 1.4 * j, 0.14, 0.14, 2.54, oak);
  add(new T.ConeGeometry(2.64, 1.34, 4), oak, 11.85, 3.16, 2.26, Math.PI / 4);
  couch(11.85, 1.32, Math.PI);
  for (let j = 0; j < 18; j++)
    box(
      1.19,
      ((j + 1) * H) / 18 - 0.096,
      9.95 + (j + 0.5) * 0.23,
      1.6,
      0.19,
      0.234,
      deck,
    );
  for (let j = 0; j < 18; j++)
    box(
      2.02,
      ((j + 1) * H) / 18 + 0.45,
      10.065 + j * 0.23,
      0.035,
      0.9,
      0.035,
      trim,
    );
  box(2.02, 2.79, 12.02, 0.07, 0.07, 5.38, oak, 0, 0, -0.708);
  block(2.02, 12, 0.08, 4);
  block(1.2, 14, 1.6, 0.08);
  for (let x of [2.54, 6.24]) {
    const paint = x < 4 ? mat("#25292d", "", 0.24) : mat("#e3e5e1", "", 0.24);
    paint.metalness = 0.37;
    box(x, 0.99, 23.14, 1.84, 0.17, 1.16, paint, 0, 0.08, 0.096);
    box(x, 0.36, 23.74, 1.8, 0.11, 0.14, trim, 0, 0.045);
    box(x, 0.59, 23.84, 0.52, 0.143, 0.034, charcoal);
    ball(x, 0.8, 23.831, 0.094, 0.062, 0.025, brass);
    for (let side of [-1, 1]) {
      box(x + side * 0.75, 0.79, 23.737, 0.34, 0.21, 0.11, trim, 0, 0.05);
      box(x + side * 0.75, 0.83, 23.803, 0.33, 0.038, 0.023, glow);
      box(x + side * 0.849, 1.28, 21.23, 0.035, 0.6, 0.079, paint);
      box(x + side * 0.94, 0.59, 21.57, 0.06, 0.089, 2.31, trim);
      for (let j of [-1, 1]) {
        box(
          x + side * 0.958,
          0.934,
          21.51 + j * 0.53,
          0.036,
          0.04,
          0.189,
          tile,
        );
        for (let k = 0; k < 6; k++)
          box(
            x + side * 1.034,
            0.38,
            21.58 + j * 1.45,
            0.026,
            0.405,
            0.024,
            trim,
            0,
            0,
            k * 0.52,
          );
      }
    }
    shade(x, 21.57, 2.45, 5);
    block(x, 21.62, 1.86, 4.22);
    box(x, 0.68, 21.57, 1.92, 0.81, 4.41, paint, 0, 0.24);
    box(x, 1.21, 21.25, 1.72, 0.81, 2.79, trim, 0, 0.36);
    box(x, 1.6, 21.19, 1.62, 0.11, 1.92, paint, 0, 0.055);
    box(
      x,
      1.323,
      22.552,
      1.61,
      0.065,
      0.93,
      mat("#243238", "", 0.095),
      0,
      0.03,
      0.694,
    );
    box(x, 0.61, 23.776, 1.24, 0.46, 0.08, trim, 0, 0.04);
    for (let i = 0; i < 6; i++)
      box(x, 0.45 + i * 0.064, 23.82, 1.06, 0.016, 0.01, tile);
    for (let i of [-1, 1]) {
      box(x + i * 0.69, 0.87, 23.75, 0.45, 0.13, 0.077, white, 0, 0.034);
      box(x + i * 0.96, 1.16, 22.09, 0.26, 0.14, 0.22, paint, 0, 0.06);
      for (let j of [-1, 1]) {
        add(
          new T.CylinderGeometry(0.369, 0.369, 0.23, 24),
          trim,
          x + i * 0.904,
          0.38,
          21.58 + j * 1.45,
          0,
          0,
          Math.PI / 2,
        );
        add(
          new T.CylinderGeometry(0.23, 0.23, 0.24, 12),
          tile,
          x + i * 0.91,
          0.38,
          21.58 + j * 1.45,
          0,
          0,
          Math.PI / 2,
        );
      }
    }
  }
  for (let x of [0.55, 8.9]) {
    solid(x, 23.25, 0.46, 0.65, 3.3, lime);
    box(x, 2.04, 23.59, 0.17, 0.48, 0.08, trim);
    box(x, 1.85, 23.63, 0.14, 0.072, 0.03, glow);
  }
  for (let j = 0; j < 5; j++) plant(10 + j * 0.22, 23.74, 0.6, false);
  for (let i = 0; i < 14; i++)
    solid(9.4 + i * 0.105, 22.86, 0.063, 0.18, 3.3, oak);
  for (let i = 0; i < 4; i++) {
    plant(13.4, 20 + i, 0.8, false);
    plant(9.65, 19.7 + i, 0.84, false);
  }
  tree(13.32, 21.4, 1.39);
  tree(10.2, 20.1, 0.47);
  for (let i = 0; i < 10; i++) {
    plant(0.59 + i * 1.4, 0.46, 0.81, false);
    plant(13.64, 4.4 + i, 0.73, false);
  }
  for (let x of [0.64, 5.58, 9.8, 13.55]) tree(x, 0.51, 1 + rand() * 0.45);
  tree(13.53, 12.28, 0.94);
  plant(10.04, 6);
  plant(7.83, 5.65);
  plant(3, 10);
  for (let x of [0.06, 13.94]) solid(x, 11.99, 0.12, 24, 1.86);
  solid(7, 0.08, 14, 0.15, 1.86);
  f = 1;
  function slab(x: number, z: number, w: number, d: number) {
    box(x, -0.124, z, w, 0.248, d, stone);
    box(x, -0.26, z, w, 0.028, d, oak);
  }
  slab(7, 6, 13.5, 8);
  slab(7.97, 12, 11.56, 4);
  slab(7, 16.54, 13.5, 5.08);
  slab(3.17, 20.25, 5.84, 2.4);
  slab(11.39, 20.25, 4.72, 2.4);
  slab(4.72, 22.54, 9.26, 2.19);
  box(4.71, -0.16, 23.59, 9.28, 0.5, 0.22, lime);
  box(4.7, -0.3, 21.4, 8.8, 0.058, 4.1, oak);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++)
      cyl(1.42 + i * 1.33, -0.334, 20 + j * 1.47, 0.079, 0.02, glow);
  wall(0.3, 2, 17, true);
  panel(4.9, 2, 9.2);
  panel(9.5, 5.46, 6.92, true);
  panel(9.5, 9.66, 1.48, true, true);
  panel(9.5, 10.95, 1.1, true);
  panel(11.65, 11.5, 4.3);
  wall(13.8, 11.5, 7.5, true);
  panel(11.65, 2, 4.3, false, false, glass, 1.12);
  panel(13.8, 6.75, 9.5, true, false, glass, 1.12);
  panel(2.19, 12, 4, true, false, glass, 1.06);
  wall(2.19, 13.5, 6.91, false, 1.25);
  wall(0.3, 15.3, 1.89);
  wall(2.19, 13.5, 1.8, true, 0.91);
  wall(9.1, 13.5, 4.7, false, 0.95);
  wall(9.1, 13.5, 5.5, true);
  wall(6.1, 16, 3);
  wall(6.1, 16, 3, true, 1.39);
  wall(10.61, 13.5, 2.26, true);
  wall(10.61, 15.76, 3.19, false, 0.68);
  bath(11.72, 13.92);
  bath(7.62, 16.36);
  for (let [x, z] of [
    [13.28, 18.49],
    [13.28, 15.23],
  ]) {
    box(x, 0.044, z, 0.87, 0.08, 0.84, stone);
    box(x - 0.44, 1.05, z, 0.028, 2.1, 0.8, glass);
    cyl(x + 0.39, 1.63, z, 0.017, 1.39, brass);
    box(x + 0.207, 2.3, z, 0.39, 0.034, 0.035, brass);
    cyl(x, 2.277, z, 0.15, 0.048, brass);
  }
  ball(7.7, 0.32, 18.39, 0.98, 0.39, 0.476, white);
  ball(7.7, 0.57, 18.39, 0.78, 0.19, 0.32, glass);
  shelves(4.6, 13.81, 5);
  solid(7.73, 15.24, 1.49, 0.55, 0.89, oak);
  bed(2.31, 16.94, accent);
  bed(12.25, 17.56, blue);
  for (let [x, w] of [
    [0.3, 5.8],
    [9.1, 4.7],
  ]) {
    let gap = x < 1 ? 4.71 : 1.04;
    panel(x + gap, 19, 1.34, false, true);
    panel(x + (gap - 0.67) / 2, 19, gap - 0.67);
    panel(x + (gap + 0.67 + w) / 2, 19, w - gap - 0.67);
    panel(x + w / 2, 21.4, w, false, false, glass, 1.06);
    for (let i of [x, x + w]) panel(i, 20.2, 2.4, true, false, glass, 1.06);
    plant(x + w - 0.51, 20.81);
    chair(x + w / 2, 20, Math.PI);
    chair(x + w / 2 - 1.28, 20, Math.PI);
    cyl(x + w / 2 - 0.64, 0.29, 20.37, 0.3, 0.58, oak);
  }
  wall(6.1, 19, 3);
  for (const x of [0.49, 5.58, 9.55, 13.36])
    for (let j = 0; j < 9; j++)
      cyl(
        x + j * 0.04,
        1.595,
        18.8 + Math.sin(j * 2) * 0.046,
        0.053,
        3.17,
        linen,
      );
  for (let j = 0; j < 11; j++) {
    box(0.69 + j * 0.457, 3.18, 20.16, 0.055, 0.052, 2.69, oak);
    box(9.49 + j * 0.37, 3.18, 20.16, 0.055, 0.052, 2.69, oak);
  }
  for (let x of [0.38, 5.96, 9.1, 13.65])
    box(x, 3.07, 20.12, 0.085, 0.1, 2.68, glow);
  for (let x of [0.87, 1.42, 1.97, 10.85, 11.4, 11.95]) plant(x, 21.02, 0.58);
  for (let j = 0; j < 17; j++)
    box(6.25 + j * 0.168, 1.62, 19.45, 0.074, 3.51, 0.24, oak);
  for (let x of [0.36, 6.06, 9.1, 13.71]) solid(x, 21.25, 0.32, 0.38, 3.3);
  for (let x of [3.2, 11.44]) {
    const w = x < 5 ? 6.08 : 4.96;
    box(x, 3.17, 21.32, w, 0.412, 0.41, lime);
    box(x, -0.095, 21.32, w, 0.34, 0.41, lime);
    box(x, 2.94, 21.08, w - 0.35, 0.025, 0.04, glow);
  }
  box(7.58, 3.14, 19.5, 3.26, 0.52, 0.42, oak);
  box(7.58, 2.88, 19.57, 3.06, 0.026, 0.045, glow);
  shelves(0.61, 6.59, 4);
  couch(4.95, 7.53, Math.PI);
  couch(6.15, 9, -Math.PI / 2);
  table(4.5, 9.27, 1, 0.76, 0.45);
  table(8.83, 8.28, 0.8, 2.88);
  chair(8.1, 8.23, -1.57);
  for (let j = 0; j < 6; j++)
    box(
      8.81,
      0.96,
      7.35 + j * 0.36,
      0.26,
      0.31,
      0.27,
      [rose, blue, accent][j % 3],
      0.4,
      0.044,
    );
  dining(11.93, 6);
  solid(11.87, 2.69, 3.46, 0.85, 0.95, oak);
  box(11.82, 1.03, 2.69, 1.21, 0.23, 0.79, trim, 0, 0.09);
  for (let j = 0; j < 15; j++)
    box(11.25 + j * 0.08, 1.158, 2.7, 0.023, 0.025, 0.62, tile);
  for (let j = 0; j < 4; j++)
    ball(11.38 + j * 0.31, 0.95, 3.1, 0.057, 0.057, 0.047, brass);
  box(11.82, 1.38, 2.32, 1.21, 0.48, 0.12, charcoal, 0, 0.045, -0.21);
  box(11.82, 1.51, 2.43, 0.78, 0.043, 0.07, brass);
  for (let j = 0; j < 14; j++)
    box(11.8, 3.18, 2.12 + j * 0.24, 4, 0.15, 0.091, oak);
  for (let x of [10, 13.58]) solid(x, 2.31, 0.12, 0.12, 3.16, oak);
  plant(13.1, 10.42);
  plant(8.65, 11);
  for (let i = 0; i < 3; i++) {
    let x = 1.16 + i * 1.2;
    solid(x, 4, 0.84, 2, 0.18, trim);
    box(x, 0.2, 4, 0.67, 0.03, 1.86, charcoal);
    for (let k of [-1, 1])
      box(x + k * 0.37, 0.72, 3.21, 0.055, 1.36, 0.055, trim, 0, 0, 0.18);
    box(x, 1.37, 3.32, 0.82, 0.42, 0.11, trim, 0, 0.038, -0.55);
    box(x + 4.59, 0.034, 4, 0.77, 0.066, 2, accent, 0, 0.03);
    ball(x + 4.59, 0.33, 3, 0.3, 0.3, 0.3, i ? linen : rose);
  }
  // landing opens directly onto upper hall
  block(7.55, 19, 3, 0.15);
  f = 2;
  // L-shaped roof leaves the barbecue terrace open to the sky.
  for (const [x, z, w, d] of [
    [4.8, 11.71, 9.6, 20.02],
    [11.8, 16.51, 4.4, 10.42],
  ]) {
    box(x, 3.42, z, w, 0.31, d, lime);
    box(x, 3.242, z, w - 0.12, 0.06, d - 0.12, oak);
    box(x, 3.77, z, w + 0.31, 0.18, d + 0.53, trim);
    const roofForm = new T.BufferGeometry();
    const A = [-3.78, 0, -10.2],
      B = [3.78, 0, -10.2],
      C = [3.78, 0, 10.2],
      D = [-3.78, 0, 10.2],
      E = [0, 1.12, -6.5],
      F = [0, 1.12, 6.5];
    roofForm.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [A, E, B, B, E, C, C, E, F, D, C, F, A, D, E, D, F, E].flat(),
        3,
      ),
    );
    roofForm.setAttribute(
      "uv",
      new T.Float32BufferAttribute(new Float32Array(36), 2),
    );
    roofForm.computeVertexNormals();
    charcoal.side = T.DoubleSide;
    roofForm.scale((w + 0.31) / 7.56, w / 8, (d + 0.53) / 20.4);
    add(roofForm, charcoal, x, 3.83, z);
  }
  for (let i = 0; i < 10; i++)
    cyl(0.98 + i * 1.34, 3.2, 20.86, 0.085, 0.03, glow);
  f = 3;
  box(7, -0.29, 12, 140, 0.48, 140, grass);
  box(7, -0.038, 27, 110, 0.046, 6, charcoal);
  for (let i = 0; i < 20; i++) {
    let side = i % 2 ? 1 : -1,
      x = 7 + side * (10 + rand() * 5),
      z = rand() * 24;
    tree(x, z, 0.97 + rand() * 0.84);
    plant(x, z, 1.7, false);
    if (i < 8) tree(-5 + i * 3.65, -3 - rand() * 3, 1.38);
  }
  for (let i = 0; i < 24; i++) plant(i % 2 ? -1 : 15, i, 1.09, false);
  for (const i of [0, 1]) {
    block(7, i * 24, 14, 0.09);
    block(i * 14, 12, 0.09, 24);
  }
  const lamps: T.PointLight[] = [];

  for (let i = 0; i < 2; i++) {
    f = i;
    for (let [x, z] of i
      ? [
          [3, 17],
          [11, 17],
          [5, 9],
          [5, 4],
          [11, 5],
        ]
      : [
          [5, 16],
          [5, 11],
          [5, 7],
          [10, 16],
          [3, 3],
          [4, 22],
        ]) {
      const l = new T.PointLight(0xffc17b, 13, 6);
      l.position.set(x, 2.89, z);
      l.position.y += i * H;
      lamps.push(l);
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          cyl(x + a * 1.24, 3.23, z + b * 1.18, 0.07, 0.035, glow);
    }
  }
  for (let x of [1, 8.45, 12.76]) {
    const l = new T.PointLight(0xffaf51, 12, 4);
    l.position.set(x, 1.22, 23.9);
    lamps.push(l);
  }
  f = 4;
  ball(0, 1.56, 0, 0.167, 0.207, 0.175, oak);
  ball(0, 1.68, 0.021, 0.182, 0.128, 0.18, trim);
  box(0, 1.09, 0, 0.45, 0.58, 0.29, linen, 0, 0.12);
  const limbs: T.Group[] = [];
  for (let i of [-1, 1]) {
    const arm = new T.Group(),
      leg = new T.Group();
    arm.position.set(i * 0.267, 1.31, 0);
    leg.position.set(i * 0.12, 0.84, 0);
    function part(
      parent: T.Group,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      m: T.Material,
    ) {
      const mesh = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.07), m);
      mesh.position.set(0, y, z);
      mesh.castShadow = true;
      parent.add(mesh);
    }
    part(arm, -0.27, 0, 0.143, 0.56, 0.16, oak);
    part(arm, -0.09, 0, 0.17, 0.26, 0.19, linen);
    part(leg, -0.4, 0, 0.192, 0.84, 0.23, blue);
    part(leg, -0.76, -0.05, 0.204, 0.148, 0.34, trim);
    limbs.push(arm, leg);
    groups[f].add(arm, leg);
  }
  batches.forEach((batch, i) =>
    batch.forEach((gs, m) => {
      const o = new T.Mesh(mergeGeometries(gs), m);
      o.castShadow = !m.transparent && m !== glow && i !== 3;
      o.receiveShadow = true;
      groups[i].add(o);
    }),
  );
  groups[1].position.y = groups[2].position.y = H;
  world.step();
  const activeLights = lamps.slice(0, 3).map((l) => l.clone());
  groups[3].add(...activeLights);
  const shape = new R.Ball(0.205);
  function free(x: number, z: number, floor: number) {
    if (
      floor === 1 &&
      (x < 0.51 ||
        x > 13.49 ||
        z < 2.22 ||
        z > (x > 6 && x < 9 ? 18.83 : 21.19))
    )
      return false;
    return !world.intersectionWithShape(
      { x, y: floor * H + 1, z },
      { x: 0, y: 0, z: 0, w: 1 },
      shape,
    );
  }
  return {
    groups,
    world,
    free,
    doors,
    plans,
    oak,
    accent,
    glow,
    env,
    waters,
    fish,
    lamps,
    activeLights,
    limbs,
  };
}
export type Villa = Awaited<ReturnType<typeof make>>;
