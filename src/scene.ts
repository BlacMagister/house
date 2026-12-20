import { halos } from "./halos";
import { garden } from "./garden";
import { crossover } from "./vehicles";
import { lightAtlas } from "./atlas";
import { lightingVolume } from "./lighting";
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
    ["Toilet tamu", 1.46, 14.46, 3.14],
    ["Ruang keluarga", 7.69, 13.58, 0.605],
    ["Dapur", 4.42, 9.69, 0.82],
    ["Ruang makan", 4.87, 9.37, -0.92],
    ["Kolam renang", 10.14, 13.77],
    ["Kamar putri", 8.6, 17.52, -0.897],
    ["KM putri", 11.85, 18.53, -1.2],
    ["Studio seni", 3, 3.2],
    ["Laundry", 3.21, 5.19, 1.57],
    ["Kolam koi", 6, 4.6, -0.6],
    ["Gazebo", 11.23, 2.37],
    ["Tangga", 3.3, 13.36, 1.57],
  ],
  [
    ["Kamar utama", 5.21, 18.2, 0.96],
    ["KM utama", 7.47, 17.12, 3.14],
    ["Walk-in closet", 7.4, 15.89],
    ["Balkon utama", 5, 20.4, 1.57],
    ["Kamar putra", 9.73, 18.44, -0.94],
    ["KM putra", 11.94, 14.04, -0.9],
    ["Balkon putra", 10, 20.45, -1.57],
    ["Ruang keluarga", 4.73, 8.93, -0.61],
    ["Perpustakaan", 6.94, 11.12, 0.73],
    ["Area anak", 9.17, 11.88, -0.98],
    ["Teras BBQ", 10.23, 8.73],
    ["Gym", 4.2, 4.49, 0.93],
    ["Pilates", 5.1, 4.46, -0.95],
    ["Tangga", 1.03, 8.88, 3.14],
  ],
];
export const H = 3.55;
export async function make() {
  const files = (window as any).villaAssets || {};
  T.DefaultLoadingManager.setURLModifier(
    (url) =>
      files[url] ||
      (url.startsWith("/") ? import.meta.env.BASE_URL + url.slice(1) : url),
  );
  const loader = new GLTFLoader();
  const [palm, sofa, env] = await Promise.all([
    loader.loadAsync("/palm.glb"),
    loader.loadAsync("/sofa.glb"),
    new HDRLoader().loadAsync("/sky.hdr"),
    R.init(),
  ]);
  env.mapping = T.EquirectangularReflectionMapping;
  const world = new R.World({ x: 0, y: 0, z: 0 });
  // Place furniture in local coordinates, sharing transforms with the physics and lighting volumes.
  let yaw = 0,
    tx = 0,
    tz = 0;
  function place(x: number, z: number, angle: number, draw: () => void) {
    tx = x;
    tz = z;
    yaw = angle;
    draw();
    tx = tz = yaw = 0;
  }
  const transform = (
    x: number,
    z: number,
    w: number,
    d: number,
  ): [number, number, number, number] => [
    tx + x * Math.cos(yaw) + z * Math.sin(yaw),
    tz + z * Math.cos(yaw) - x * Math.sin(yaw),
    yaw ? d : w,
    yaw ? w : d,
  ];
  const volume = lightingVolume();
  const field = {
    ...volume,
    spot(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      p = 1,
    ) {
      const [a, b, c, e] = transform(x, z, w, d);
      volume.spot(a, y, b, c, h, e, p);
    },
    occupy(x: number, y: number, z: number, w: number, h: number, d: number) {
      const [a, b, c, e] = transform(x, z, w, d);
      volume.occupy(a, y, b, c, h, e);
    },
  };
  const gardenDesign = garden();
  const palms: T.Object3D[] = [];
  const groups = Array.from({ length: 8 }, () => new T.Group());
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
  const lime = mat("#faf7ec", "plastered_wall_02"),
    oak = mat("#d3b392", "oak_veneer_01"),
    deck = mat("#cc9566", "brown_planks_03"),
    stone = mat("#fffefb", "marble_01", 0.32),
    grass = mat("#83a657", "grass_path_2"),
    trim = mat("#282624"),
    brass = mat("#cf9857", "", 0.26),
    linen = mat("#f7e5cd"),
    accent = mat("#98a797"),
    blue = mat("#35516c"),
    rose = mat("#ed9caa"),
    charcoal = mat("#40434a"),
    tile = mat("#d0c6bb", "granite_tile_04_diff", 0.48),
    white = mat("#fffdfa"),
    green = mat("#25491b"),
    leaf = mat("#4e721e"),
    glass = mat("#91bfc5", "", 0.12),
    glow = mat("#ffe6a8"),
    water = mat("#15a7af", "", 0.14);
  glass.transparent = true;
  glass.opacity = 0.34;
  glass.envMapIntensity = 1.48;
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
       float grazing=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),4.);
       diffuseColor.a=mix(.233,.79,grazing);
       outgoingLight+=vec3(.058,.089,.105)*grazing;
       #include <opaque_fragment>
    `,
    );
  };
  glass.depthWrite = false;
  glass.metalness = 0.67;
  glow.emissive.set("#ffbc60");
  glow.emissiveIntensity = 2;
  brass.metalness = 0.63;
  water.transparent = true;
  water.opacity = 0.76;
  water.metalness = 0.27;
  water.side = T.DoubleSide;
  const walnut = mat("#916a4b", "oak_veneer_01", 0.43),
    bronze = mat("#524337", "", 0.31),
    concrete = mat("#aba59c", "plastered_wall_02"),
    porcelain = mat("#faf6ec", "", 0.45);
  bronze.metalness = 0.62;
  function relief(file: string) {
    const texture = new T.TextureLoader().load("/" + file + "_nor_gl.jpg");
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }
  const woodRelief = relief("oak_veneer_01");
  for (const m of [oak, walnut]) {
    m.normalMap = woodRelief;
    m.normalScale.set(0.39, 0.39);
    m.roughness = 0.46;
  }
  for (const m of [lime, concrete, stone, tile]) {
    m.bumpMap = m.map;
    m.bumpScale = m === stone ? 0.027 : 0.084;
  }
  const weave = relief("rough_linen");
  const threads = new T.TextureLoader().load("/rough_linen_diff.jpg");
  threads.wrapS = threads.wrapT = T.RepeatWrapping;
  threads.anisotropy = 4;
  const rug = mat("#ecdbc4");
  rug.map = threads;
  rug.normalMap = weave;
  rug.normalScale.set(0.66, 0.66);
  const petals = mat("#fff4d3"),
    foliage = mat("#285228");
  const sheer = mat("#faf7e9");
  sheer.transparent = true;
  sheer.opacity = 0.71;
  sheer.depthWrite = false;
  sheer.side = T.DoubleSide;
  function curtains(x: number, z: number, width: number, side = false) {
    const g = new T.PlaneGeometry(width, 3.12, 94, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / width + 0.5,
        h = p.getY(i) / 3.12 + 0.5;
      const pleat = t * 52 + Math.sin(h * 4 + t * 6) * 0.426;
      p.setXYZ(
        i,
        p.getX(i) * (1 - 0.14 * h),
        p.getY(i) + 0.012 * Math.sin(pleat),
        0.064 * Math.cos(pleat) + 0.026 * Math.sin(pleat * 2),
      );
    }
    g.computeVertexNormals();
    add(g, sheer, x, 1.579, z, side ? Math.PI / 2 : 0);
  }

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
  const atlas = lightAtlas();
  const fixtures: number[] = [];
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
    if (yaw || tx || tz) g.rotateY(yaw).translate(tx, 0, tz);
    const elevation = [1, 2, 6].includes(f) ? H : 0;
    if (f !== 3 && f !== 4 && !m.transparent && m !== glow)
      atlas.register(g, elevation);
    else
      g.setAttribute(
        "bakedUV",
        new T.BufferAttribute(
          new Float32Array(g.attributes.position.count * 2),
          2,
        ),
      );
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
    if (
      f < 3 &&
      !m.transparent &&
      m !== glow &&
      w * h * d > 0.011 &&
      !a &&
      !b &&
      !c
    )
      field.occupy(x, y + (f ? H : 0), z, w, h, d);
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
  ) => {
    if (m === glow) {
      const [px, pz] = transform(x, z, 0, 0);
      fixtures.push(
        px,
        y + ([1, 2, 6].includes(f) ? H : 0) - h * 0.51 - 0.05,
        pz,
        y > 3 ? 0.67 : 0.43,
      );
    }
    add(new T.CylinderGeometry(r, s, h, 24), m, x, y, z);
  };
  const shade = (x: number, z: number, w: number, d: number, y = 0.012) =>
    add(new T.PlaneGeometry(w * 1.65, d * 1.65), ao, x, y, z, 0, -Math.PI / 2);
  const plans: number[][][] = [[], []];
  function block(x: number, z: number, w: number, d: number, plan = false) {
    [x, z, w, d] = transform(x, z, w, d);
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
    if (h < 2) shade(x, z, w + 0.2, d + 0.2);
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
    if (root === palm.scene) palms.push(o);
  }
  function tree(x: number, z: number, s = 1) {
    model(palm.scene, x, z, s, rand() * 6);
    shade(x, z, 2 * s, 2 * s);
  }
  // Curved leaves with a raised midrib and a tapered tip.
  const fern = mat("#355514");
  fern.side = green.side = leaf.side = T.DoubleSide;
  function plant(x: number, z: number, s = 1, pot = true) {
    if (pot) cyl(x, 0.25 * s, z, 0.29 * s, 0.5 * s, stone, 0.19 * s);
    shade(x, z, s, s);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        l = s * (0.57 + rand() * 0.5),
        reach = 0.18 + 0.66 * rand();
      const g = new T.PlaneGeometry(1, 1, 2, 8),
        p = g.attributes.position;
      for (let j = 0; j <= 8; j++)
        for (let k = 0; k < 3; k++) {
          const t = j / 8,
            u = k - 1,
            r = Math.sin(t * Math.PI);
          p.setXYZ(
            j * 3 + k,
            l * u * 0.101 * r ** 0.71,
            l * (t * (1.48 - reach) + 0.15 * r - 0.052 * r * u * u),
            l * (reach * t * t + 0.08 * r),
          );
        }
      g.computeVertexNormals();
      add(
        g,
        i % 3 === 0 ? green : i % 3 === 1 ? fern : leaf,
        x,
        (pot ? 0.44 : 0) * s,
        z,
        a,
      );
    }
  }
  // Fine woven relief for soft furnishings.
  const tweed = mat("#b7a493"),
    cocoa = mat("#82604b");
  function textile(m: T.MeshStandardMaterial) {
    m.normalMap = weave;
    m.normalScale.set(0.72, 0.72);
    m.roughness = 0.91;
  }
  for (const m of [accent, blue, rose, tweed, cocoa, linen]) textile(m);
  sofa.scene.traverse((o) => {
    if (
      o instanceof T.Mesh &&
      !o.material.name.startsWith("frame") &&
      !o.material.name.includes("welt")
    ) {
      textile(o.material);
      o.material.map = threads;
    }
  });
  function cushion(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    yaw: number,
    tilt: number,
    roll: number,
  ) {
    const g = new T.SphereGeometry(1, 28, 18),
      p = g.attributes.position;
    const round = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.48);
    for (let i = 0; i < p.count; i++) {
      const a = round(p.getX(i)),
        b = round(p.getY(i)),
        c = round(p.getZ(i));
      const crease =
        0.046 * Math.cos(21 * a + 2 * b) * b ** 6 +
        0.054 * Math.cos(17 * b) * a ** 8;
      p.setXYZ(
        i,
        a * w * 0.5 * (1 + 0.064 * b * b),
        b * h * 0.5 * (1 + 0.064 * a * a),
        d * 0.5 * c * (1 + crease - 0.42 * (a * a + b * b)),
      );
    }
    g.computeVertexNormals();
    add(g, m, x, y, z, yaw, tilt, roll);
  }
  function couch(x: number, z: number, a = 0) {
    model(sofa.scene, x, z, 1, a);
    const side = Math.abs(Math.sin(a)) > 0.8;
    block(x, z, side ? 0.8 : 2, side ? 2 : 0.8);
    for (let j = -2; j <= 2; j++)
      shade(
        x + j * 0.337 * Math.cos(a),
        z - j * 0.337 * Math.sin(a),
        side ? 0.991 : 0.779,
        side ? 0.779 : 0.991,
        0.049,
      );
    for (const j of [-1, 1])
      for (const k of [-1, 1])
        shade(
          x + j * (side ? 0.317 : 0.76),
          z + k * (side ? 0.76 : 0.317),
          0.398,
          0.376,
          0.052,
        );
    field.occupy(
      x,
      H * f + 0.37,
      z,
      side ? 0.76 : 1.96,
      0.61,
      side ? 1.96 : 0.76,
    );
    for (const i of [-1, 1]) {
      const px = x + i * 0.632 * Math.cos(a),
        pz = z - i * 0.632 * Math.sin(a);
      cushion(
        px + 0.07 * Math.sin(a),
        0.808,
        pz + 0.07 * Math.cos(a),
        0.435,
        0.426,
        0.239,
        i === 1 ? cocoa : accent,
        a,
        -0.37,
        i * 0.18,
      );
      cushion(
        px - i * 0.231 * Math.cos(a) + 0.167 * Math.sin(a),
        0.746,
        pz + i * 0.231 * Math.sin(a) + 0.167 * Math.cos(a),
        0.394,
        0.309,
        0.183,
        tweed,
        a,
        -0.27,
        -i * 0.12,
      );
    }
  }
  function table(x: number, z: number, w: number, d: number, h = 0.76) {
    shade(x, z, w, d, 0.047);
    block(x, z, w, d);
    if (h < 0.6) {
      box(x, h, z, w, 0.076, d, stone, 0, 0.036);
      box(x, h - 0.066, z, w - 0.04, 0.059, d - 0.04, bronze, 0, 0.026);
      box(x, h * 0.46, z, w * 0.68, h - 0.116, d * 0.68, walnut, 0, 0.06);
      for (let i = 0; i < 3; i++)
        box(
          x - w * 0.28,
          h + 0.059 + i * 0.038,
          z + 0.06,
          0.24,
          0.036,
          0.289,
          [cocoa, linen, charcoal][i],
          0.13 * i,
        );
      cyl(x + 0.341, h + 0.079, z, 0.119, 0.078, brass);
      cyl(x + 0.341, h + 0.143, z, 0.077, 0.11, linen);
    } else {
      box(x, h, z, w, 0.09, d, oak, 0, 0.044);
      for (let i of [-1, 1])
        for (let j of [-1, 1])
          cyl(x + i * w * 0.39, h / 2, z + j * d * 0.33, 0.04, h, trim);
    }
    const vaseProfile = [
      [0.085, 0],
      [0.114, 0.013],
      [0.123, 0.073],
      [0.117, 0.131],
      [0.076, 0.18],
      [0.054, 0.19],
      [0.058, 0.217],
      [0.042, 0.217],
      [0.044, 0.19],
    ];
    add(
      new T.LatheGeometry(
        vaseProfile.map(([r, y]) => new T.Vector2(r, y)),
        28,
      ),
      porcelain,
      x,
      h + 0.046,
      z,
    );
    for (let k = 0; k < 16; k++) {
      const a = k * 2.4,
        r = 0.044 + (k % 5) * 0.033;
      const ex = x + Math.sin(a) * r,
        ez = z + Math.cos(a) * r,
        ey = h + 0.372 + 0.066 * Math.cos(k * 6.053);
      add(
        new T.TubeGeometry(
          new T.LineCurve3(
            new T.Vector3(x, h + 0.193, z),
            new T.Vector3(ex, ey, ez),
          ),
          1,
          0.0038,
          4,
        ),
        foliage,
        0,
        0,
        0,
      );
      if (k % 3) {
        for (let t = 0; t < 5; t++) {
          const b = t * 1.2566;
          ball(
            ex + 0.022 * Math.sin(b),
            ey,
            ez + 0.022 * Math.cos(b),
            0.023,
            0.013,
            0.031,
            petals,
            b,
            -0.51,
          );
        }
        ball(ex, ey + 0.006, ez, 0.013, 0.014, 0.013, brass);
      } else ball(ex, ey, ez, 0.029, 0.016, 0.08, foliage, a, -0.67);
    }
    for (let j = 0; j < 6; j++)
      ball(
        x + 0.11 * Math.sin(j),
        h + 0.32,
        z + 0.1 * Math.cos(j),
        0.034,
        0.102,
        0.021,
        green,
        j,
        0.78,
      );
  }
  function chair(x: number, z: number, a = 0) {
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        cyl(x + i * 0.17, 0.23, z + j * 0.17, 0.023, 0.46, oak);
    box(x, 0.48, z, 0.54, 0.12, 0.52, linen, a, 0.055);
    // Single curved upholstered shell and bent walnut rail.
    const shell = new RoundedBoxGeometry(0.782, 0.382, 0.082, 3, 0.038);
    const p = shell.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) / 0.317,
        h = p.getY(i),
        r = 0.272 + p.getZ(i) + h * 0.108;
      p.setXYZ(
        i,
        Math.sin(t) * r,
        h * (1 - 0.22 * t * t) - 0.057 * t * t,
        Math.cos(t) * r,
      );
    }
    shell.computeVertexNormals();
    add(shell, tweed, x, 0.728, z, a);
    for (const h of [0.45, 0.851]) {
      const arc = [];
      for (let j = -12; j <= 12; j++) {
        const t = j * 0.101;
        arc.push(
          new T.Vector3(
            0.291 * Math.sin(t),
            h - (h > 0.8 ? 0.095 * t * t : 0),
            0.291 * Math.cos(t),
          ),
        );
      }
      add(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(arc),
          24,
          h > 0.8 ? 0.011 : 0.024,
          7,
        ),
        walnut,
        x,
        0,
        z,
        a,
      );
    }
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        shade(x + i * 0.17, z + j * 0.17, 0.197, 0.193, 0.027);
    shade(x, z, 0.6, 0.6);
    block(x, z, 0.45, 0.45);
  }
  function dining(x: number, z: number) {
    table(x, z, 2.65, 1.04);
    for (let i of [-1, 0, 1])
      for (let j of [-1, 1]) {
        chair(x + i * 0.81, z + j * 0.84, j < 0 ? Math.PI : 0);
        const px = x + i * 0.81,
          pz = z + j * 0.32;
        cyl(px, 0.815, pz, 0.168, 0.013, brass);
        cyl(px, 0.826, pz, 0.164, 0.014, porcelain);
        cyl(px, 0.842, pz, 0.108, 0.022, linen, 0.087);
        for (const sign of [-1, 1])
          box(
            px + sign * 0.203,
            0.817,
            pz,
            0.014,
            0.018,
            0.213,
            brass,
            0,
            0.006,
          );
        cyl(px + 0.216, 0.883, pz - j * 0.172, 0.046, 0.14, glass, 0.036);
        box(px, 0.862, pz, 0.079, 0.018, 0.171, tweed, 0.24, 0.008);
      }
  }
  function bed(x: number, z: number, m: T.Material, dir = 1) {
    const back = z - 1.235;
    for (let i of [-1, 1]) {
      field.spot(
        x + i * 0.893,
        H * f + 1.87,
        back + 0.128,
        0.97,
        1.154,
        0.56,
        0.67,
      );
      box(x + i * 1.06, 1.867, back + 0.126, 0.017, 2.187, 0.029, glow);
      for (let j = 0; j < 4; j++)
        cyl(x + i * 1.36, 0.167 + j * 0.104, z - 0.86, 0.243, 0.012, brass);
      cyl(x + i * 1.36, 0.579, z - 0.86, 0.248, 0.037, stone);
      cyl(x + i * 1.36, 1.101, z - 0.86, 0.146, 0.021, brass);
    }
    box(x, 1.56, back, 3.076, 3.1, 0.075, m === accent ? walnut : m);
    for (let i of [-1, 1]) {
      for (let j = 0; j < 8; j++)
        box(
          x + i * (1.124 + j * 0.054),
          1.54,
          back + 0.058,
          0.033,
          3.06,
          0.074,
          walnut,
        );
      box(x + i * 1.098, 1.56, back + 0.089, 0.019, 2.99, 0.025, brass);
      field.spot(
        x + i * 1.36,
        H * f + 1.17,
        back + 0.16,
        0.65,
        1.52,
        0.75,
        1.09,
      );
      field.spot(
        x + i * 0.65,
        H * f + 2.99,
        back + 0.1,
        1.12,
        1.68,
        0.91,
        1.22,
      );
      box(x + i * 0.49, 2.235, back + 0.091, 0.842, 0.874, 0.056, brass);
      box(x + i * 0.49, 2.235, back + 0.129, 0.791, 0.824, 0.033, linen);
      ball(
        x + i * 0.49,
        2.31,
        back + 0.16,
        0.204,
        0.237,
        0.016,
        m === accent ? tweed : m,
      );
      ball(
        x + i * 0.55,
        2.13,
        back + 0.182,
        0.258,
        0.137,
        0.016,
        m === rose ? cocoa : walnut,
        0,
        0,
        i * 0.37,
      );
      cushion(
        x + i * 0.398,
        1.013,
        z - 0.649,
        0.75,
        0.502,
        0.254,
        m,
        0,
        -0.33,
        i * 0.08,
      );
    }
    cushion(x, 0.976, z - 0.431, 0.824, 0.324, 0.201, tweed, 0, -0.36, 0);
    box(x, 0.018, z + 0.26, 3.03, 0.028, 2.37, rug);
    box(x, 0.825, z + 0.091, 2.17, 0.089, 0.233, white, 0, 0.043);
    shade(x, z, 2.45, 2.7, 0.049);
    block(x, z, 2.2, 2.2);
    box(x, 0.25, z, 2.18, 0.44, 2.22, oak, 0, 0.06);
    box(x, 0.56, z, 2.12, 0.29, 2.2, white, 0, 0.12);
    for (let i = -3; i <= 3; i++)
      box(x + i * 0.34, 0.84, z - dir * 1.14, 0.335, 1.62, 0.14, m, 0, 0.055);
    box(x, 0.72, z + dir * 0.27, 2.2, 0.19, 1.75, linen, 0, 0.09);
    const throwMesh = new T.PlaneGeometry(3.11, 0.686, 72, 18);
    const pos = throwMesh.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i),
        v = pos.getY(i),
        fold = Math.max(0, Math.abs(u) - 1.034);
      const relief =
        0.012 * Math.sin(u * 23 + v * 2) + 0.008 * Math.cos(u * 52 - v * 3);
      pos.setXYZ(
        i,
        Math.sign(u) *
          (Math.min(1.034, Math.abs(u)) +
            0.114 * Math.tanh(fold * 12) +
            fold * 0.045 * Math.sin(27 * v)),
        0.853 + relief - (fold * fold) / (fold + 0.11),
        0.669 - v + 0.024 * Math.cos(5 * u),
      );
    }
    throwMesh.computeVertexNormals();
    m.side = T.DoubleSide;
    add(throwMesh, m, x, 0, z);
    field.occupy(x, H * f + 0.63, z, 2.22, 0.54, 2.32);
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
  // Deform the reflected highlights with two intersecting wave fields.
  const waterClock = { value: 0 };
  water.onBeforeCompile = (shader) => {
    shader.uniforms.waterClock = waterClock;
    shader.vertexShader =
      "varying vec2 poolUV;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npoolUV=position.xy;",
      );
    shader.fragmentShader =
      "varying vec2 poolUV; uniform float waterClock;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      vec2 q=poolUV*10.;
      float t=waterClock*.55;
      q+=vec2(sin(q.y*.8+t)+cos(q.x*.5-t),sin(q.x+t)+cos(q.y*.6+t));
      float ripple=abs(sin(q.x+.8*sin(q.y-t))+cos(q.y-.6*cos(q.x+t)));
      outgoingLight+=vec3(.46,.89,1.)*(.026+.31*exp(-13.*ripple));
      #include <opaque_fragment>
    `,
      );
  };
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
  box(4.9, -0.12, 12.6, 9.2, 0.24, 12.8, stone);
  box(11.65, -0.12, 16.61, 4.3, 0.24, 4.78, stone);
  box(2.05, -0.12, 3.1, 3.5, 0.24, 6.2, stone);
  box(11.65, -0.12, 8.64, 4.3, 0.24, 11.16, deck);
  box(4.65, -0.12, 21.5, 7.5, 0.24, 5, tile);
  for (let i = 0; i < 20; i++)
    box(4.65, 0.002, 19 + i * 0.26, 7.5, 0.003, 0.009, bronze);
  for (let i = 0; i < 14; i++)
    box(1 + i * 0.55, 0.002, 21.5, 0.009, 0.003, 5, bronze);
  for (let i = 0; i < 7; i++)
    box(11.85, 0.02, 19.43 + i * 0.682, 1.18, 0.05, 0.54, stone);
  box(6.62, 0.01, 5.54, 5.65, 0.05, 1.28, deck);
  for (let j = 0; j < 4; j++)
    box(6.94, 0.02, 3.54 + j * 0.419, 0.98, 0.05, 0.328, stone);
  for (let j = 0; j < 6; j++)
    box(9.26, 0.02, 1.22 + j * 0.62, 0.65, 0.05, 0.51, stone);
  wall(0.3, 0, 19, true);
  panel(2.05, 0, 3.5);
  wall(3.8, 0, 6.2, true);
  wall(0.3, 4, 3.5, false, 2.77, 0.95);
  wall(0.3, 6.2, 3.5, false, 2.77, 0.95);
  panel(5.03, 6.2, 2.46);
  panel(6.94, 6.2, 1.36, false, true);
  panel(8.56, 6.2, 1.88);
  panel(9.5, 9.62, 6.84, true);
  panel(9.5, 13.63, 1.18, true, true);
  wall(0.3, 14, 2);
  wall(0.3, 15.5, 2);
  wall(2.3, 14, 1.5, true, 0.75, 0.91);
  bath(0.78, 15.18);
  wall(8, 14.22, 1.5, false, 0.774, 1.02);
  panel(11.65, 14.22, 4.3);
  wall(8, 14.22, 4.78, true);
  wall(13.8, 14.22, 4.78, true);
  wall(11.3, 17.4, 2.5);
  wall(11.3, 17.4, 1.6, true, 0.783, 0.963);
  bath(12.07, 17.741);
  place(12.39, 15.81, -Math.PI / 2, () => bed(0, 0, rose));
  box(9.65, 0.018, 17.6, 2, 0.027, 2.35, rose, 0, 0.012);
  table(9.6, 18.45, 1.55, 0.58);
  chair(9.68, 17.88, Math.PI);
  panel(9.65, 19, 3.3);
  wall(11.3, 19, 2.5);
  panel(2.2, 19, 3.8);
  panel(5, 19, 1.8, false, true, oak);
  panel(6.95, 19, 2.1);
  for (const x of [1.02, 3.69, 6.34, 7.57]) curtains(x, 18.814, 0.81);
  for (const x of [4.453, 8.908]) curtains(x, 6.41, 1.176);
  for (const z of [6.95, 12.486]) curtains(9.294, z, 1.075, true);
  for (let j = 0; j < 8; j++) {
    const x = 4.054 + j * 0.251;
    box(x, 2.72, 6.41, 0.019, 0.756, 0.016, bronze);
  }
  // Fluted media wall with a floating console and a travertine centre.
  for (let i = 0; i < 31; i++)
    box(7.8, 1.59, 15.27 + i * 0.093, 0.14, 3.18, 0.049, walnut);
  box(7.663, 1.68, 16.66, 0.14, 2.16, 2.321, stone);
  for (const z of [15.48, 17.84]) {
    box(7.579, 1.68, z, 0.034, 2.17, 0.035, glow);
    field.spot(7.72, 1.73, z, 0.65, 2.04, 0.58, 1.2);
  }
  box(5.09, 0.017, 16.74, 3.41, 0.024, 2.96, rug);
  couch(3.25, 16.7, Math.PI / 2);
  chair(4.71, 14.93, Math.PI);
  chair(5.64, 14.93, Math.PI);
  table(5, 16.75, 1.36, 0.71, 0.4);
  plant(7.4, 18.3);
  plant(1.05, 18.3);
  solid(7.68, 16.66, 0.39, 2.8, 0.54, oak);
  box(7.45, 1.46, 16.66, 0.08, 1.21, 2.05, trim);
  couch(4.6, 11.9, Math.PI / 2);
  couch(5.21, 10.416, 0);
  table(6.53, 11.91, 1.09, 1.02, 0.4);
  solid(9.13, 11.62, 0.34, 2.57, 0.57, walnut);
  box(9.13, 1.61, 11.62, 0.135, 3.195, 2.58, walnut);
  box(9, 1.48, 11.62, 0.08, 1.32, 2.21, trim);
  place(0, 0.69, 0, () => {
    dining(6.86, 7.16);
    for (const x of [6.14, 7.58]) cyl(x, 2.737, 7.16, 0.008, 1.013, bronze);
    box(6.86, 2.22, 7.16, 1.961, 0.028, 0.035, brass);
    for (let i = 0; i < 7; i++) {
      const y = 2.13 + 0.125 * Math.sin(i * 2.41);
      ball(6.02 + i * 0.28, y, 7.16, 0.113, 0.124, 0.113, glow);
      cyl(6.02 + i * 0.28, y + 0.134, 7.16, 0.04, 0.106, brass);
    }
    field.spot(6.86, 0.86, 7.16, 2.21, 1.02, 1.31, 0.62);
  });
  place(0, 1.2, 0, () => {
    box(2.62, 0.527, 7.397, 2.48, 0.809, 0.032, walnut);
    for (let i = 0; i < 42; i++)
      box(1.416 + i * 0.059, 0.53, 7.421, 0.024, 0.796, 0.041, oak);
    for (let x of [1.42, 3.82])
      box(x, 0.493, 6.967, 0.094, 0.974, 0.939, stone);
    for (let z of [5.47, 6.07, 6.67, 7.27, 7.87]) {
      field.spot(0.541, 1.49, z, 0.889, 0.85, 0.819, 0.765);
      field.spot(0.616, 2.98, z, 0.894, 0.85, 0.819, 0.67);
    }
    for (let x of [1.781, 2.611, 3.445]) {
      field.spot(x, 1.068, 6.95, 1.06, 0.928, 0.84, 0.51);
      cyl(x, 1.001, 7.17, 0.142, 0.024, porcelain);
      cyl(x + 0.169, 1.094, 6.986, 0.053, 0.171, glass);
    }
    for (let j = 0; j < 4; j++) {
      cyl(0.803, 1.121, 7.531 + j * 0.16, 0.062, 0.217, j % 2 ? linen : walnut);
      cyl(0.803, 1.24, 7.531 + j * 0.16, 0.066, 0.021, brass);
    }
    for (let x of [2.779, 4.318])
      box(x, 1.596, 5.108, 0.079, 3.17, 0.064, walnut);
    box(3.551, 3.091, 5.108, 1.53, 0.144, 0.064, walnut);
    for (let j = 0; j < 13; j++)
      box(1.212 + j * 0.113, 1.592, 5.113, 0.063, 3.155, 0.097, walnut);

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
  });
  solid(1.876, 6.76, 1.105, 0.791, 2.56, charcoal);
  for (const k of [-1, 1]) {
    box(1.876 + k * 0.271, 1.298, 7.164, 0.53, 2.44, 0.049, bronze);
    box(1.876 + k * 0.074, 1.298, 7.209, 0.029, 0.799, 0.041, brass);
  }
  for (let i = 0; i < 18; i++)
    box(0.4, 1.64, 10.08 + i * 0.22, 0.087, 3.29, 0.105, oak);
  box(0.306, 3.406, 12, 0.181, 0.35, 4.28, lime);
  f = 5;
  for (let j of [6.53, 13.51]) {
    box(5.547, 3.16, j, 7.214, 0.145, 0.25, linen);
    box(5.547, 3.075, j, 7.08, 0.024, 0.029, glow);
  }
  for (let j of [1.949, 8.97]) {
    box(j, 3.16, 9.44, 0.24, 0.145, 7.97, linen);
    box(j, 3.075, 9.44, 0.035, 0.025, 7.97, glow);
  }
  f = 0;
  box(5.96, 0.016, 11.4, 4.51, 0.029, 3.26, mat("#cebda4"));
  for (let j = 0; j < 3; j++) {
    for (const sign of [-1, 1]) {
      box(
        5.93 + sign * (2.065 - j * 0.031),
        0.037,
        11.37,
        0.011,
        0.002,
        2.96 - j * 0.062,
        walnut,
      );
      box(
        5.93,
        0.037,
        11.37 + sign * (1.48 - j * 0.031),
        4.13 - j * 0.062,
        0.002,
        0.011,
        walnut,
      );
    }
  }
  box(5.93, 0.032, 11.37, 4.25, 0.009, 3.06, rug);
  place(0, 1.2, 0, () => {
    solid(2.62, 6.95, 2.48, 0.87, 0.93, oak);
    box(2.62, 0.95, 6.95, 2.56, 0.08, 0.94, stone);
    for (let j = 0; j < 3; j++) {
      let x = 1.8 + j * 0.8;
      chair(x, 7.8);
      cyl(x, 2.97, 6.95, 0.014, 0.7, trim);
      cyl(x, 2.52, 6.95, 0.12, 0.22, brass, 0.24);
      ball(x, 2.42, 6.95, 0.14, 0.066, 0.14, glow);
    }
  });
  place(0, 1.43, 0, () => {
    for (let x of [1.12, 2.01]) {
      box(x, 0.53, 4.24, 0.78, 1.04, 0.83, white, 0, 0.06);
      ball(x, 0.5, 4.66, 0.28, 0.28, 0.04, trim);
      ball(x, 0.5, 4.69, 0.225, 0.225, 0.046, blue);
      block(x, 4.24, 0.78, 0.84);
    }
  });
  table(2.04, 3.27, 1.06, 0.57);
  shelves(0.51, 0.56, 3);
  for (let x of [1.13, 2.54]) {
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
  pool(11.78, 8.04, 3.5, 10);
  for (let j = 0; j < 7; j++) {
    const z = 3.67 + j * 1.55;
    field.spot(13.65, 0.37, z, 0.98, 1.36, 1.14, 1.58);
    cyl(13.697, 0.217, z, 0.076, 0.31, bronze);
    cyl(13.697, 0.41, z, 0.069, 0.092, glow);
  }
  pool(6.78, 2.01, 4, 2.6);
  for (let i = 0; i < 50; i++) {
    const a = (i * Math.PI) / 25,
      sx = Math.cos(a),
      sz = Math.sin(a);
    const r = 1 / Math.max(Math.abs(sx), Math.abs(sz));
    const x = 6.78 + sx * 2 * r,
      z = 2.01 + sz * 1.3 * r;
    ball(
      x,
      0.117,
      z,
      0.18 + rand() * 0.18,
      0.127 + rand() * 0.15,
      0.19 + rand() * 0.137,
      i % 3 ? concrete : tile,
      a,
    );
    if (i % 5 === 1) plant(x, z, 0.59 + rand() * 0.46, false);
    if (i % 9 === 1) field.spot(x, 0.39, z, 1, 1, 1, 1.3);
  }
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
  for (const x of [11.39, 12.8]) {
    box(x, 0.244, 13.631, 0.658, 0.142, 1.108, linen, 0.24, 0.062);
    box(x, 0.41, 13.945, 0.651, 0.137, 0.512, linen, 0.24, 0.057, -0.61);
    solid(x, 13.646, 0.586, 0.929, 0.189, oak);
  }
  cyl(12.11, 0.228, 13.6, 0.192, 0.423, oak);
  box(11.45, 0.065, 1.61, 2.5, 0.16, 2.5, deck);
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      solid(11.45 + 1.161 * i, 1.61 + 1.161 * j, 0.118, 0.118, 2.223, walnut);
  f = 5;
  add(
    new T.ConeGeometry(2.038, 0.908, 4),
    oak,
    11.45,
    2.664,
    1.61,
    Math.PI / 4,
  );
  f = 0;
  couch(11.45, 0.906, 0);
  table(11.45, 1.736, 0.789, 0.515, 0.421);
  f = 7;
  // Lower flight heads west to the landing, upper flight heads north.
  for (let i = 0; i < 6; i++)
    box(2.82 - i * 0.22, ((i + 0.5) * H) / 18, 13.36, 0.222, H / 18, 1.2, deck);
  box(0.96, H / 6, 13.36, 1.3, H / 3, 1.2, deck);
  for (let i = 0; i < 12; i++) {
    const z = 12.63 - i * 0.26;
    box(0.96, ((6.5 + i) * H) / 18, z, 1.3, H / 18, 0.261, deck);
    box(1.631, ((7 + i) * H) / 18 + 0.438, z, 0.037, 0.876, 0.037, trim);
  }
  for (let j = 0; j < 12; j++)
    box(
      0.957,
      ((7 + j) * H) / 18 + 0.006,
      12.743 - j * 0.26,
      1.285,
      0.014,
      0.034,
      brass,
    );
  for (let j = 0; j < 6; j++)
    box(
      2.91 - j * 0.22,
      ((j + 1) * H) / 18 + 0.006,
      13.36,
      0.025,
      0.015,
      1.191,
      brass,
    );
  box(1.642, 3.335, 11.2, 0.059, 0.069, 3.916, oak, 0, 0, 0.65);
  block(1.68, 11.18, 0.075, 3.06);
  block(0.99, 9.64, 1.31, 0.065);
  f = 0;
  for (let x of [2.54, 6.24]) {
    const car = crossover(x > 4);
    car.position.set(x, 0, 21.54);
    groups[0].add(car);
    block(x, 21.62, 1.86, 4.22);
    shade(x, 21.54, 2.54, 5);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        shade(x + i * 0.926, 21.54 + j * 1.426, 0.575, 0.961, 0.014);
  }
  // Portal framing the two parking bays and the recessed timber gate
  f = 5;
  for (let i = 0; i < 37; i++)
    box(0.62 + i * 0.227, 3.204, 21.46, 0.217, 0.048, 4.19, walnut);
  for (const x of [1.12, 2.78, 4.54, 6.32, 8.1])
    for (const z of [20.05, 21.46, 22.87]) {
      cyl(x, 3.17, z, 0.102, 0.035, trim);
      cyl(x, 3.144, z, 0.065, 0.024, glow);
      field.spot(x, 3.185, z, 0.79, 0.65, 0.78, 1.65);
      field.spot(x, 0.14, z, 1.38, 0.87, 1.43, 0.19);
    }
  for (let i = 0; i < 17; i++)
    box(0.954, 1.58, 19.18 + i * 0.214, 0.1, 3.16, 0.081, walnut);
  box(0.82, 1.6, 21, 0.19, 3.2, 4.04, walnut);
  f = 0;
  for (let x of [1.37, 7.73]) {
    field.spot(x, 2.57, 19.12, 1.36, 2.2, 0.95, 0.93);
    field.spot(x, 0.54, 20.24, 0.65, 1.36, 1.03, 0.77);
    plant(x, 19.8, 1.02);
  }
  for (let x of [0.55, 8.9]) {
    box(x, 1.64, 23.38, 0.59, 3.28, 0.56, porcelain);
    box(x, 1.64, 23.68, 0.36, 3.23, 0.055, concrete);
    for (let j = 1; j < 6; j++)
      box(x, j * 0.55, 23.714, 0.36, 0.009, 0.01, bronze);
    for (let sign of [-1, 1]) {
      field.spot(x, 1.98 + sign * 0.51, 23.72, 0.56, 0.86, 0.42, 1.4);
      field.spot(x, 1.98 + sign * 0.84, 23.72, 0.92, 0.86, 0.55, 0.47);
      box(x, 1.98 + sign * 0.161, 23.79, 0.136, 0.021, 0.106, glow);
    }
    box(x, 1.98, 23.79, 0.146, 0.313, 0.155, trim);
  }
  for (let j = 0; j < 4; j++)
    box(4.683, 3.18, 23.127 - j * 0.11, 7.65, 0.027, 0.064, walnut);
  for (const x of [1.2, 3.42, 5.938, 8.017]) {
    cyl(x, 3.132, 23.18, 0.094, 0.027, bronze);
    cyl(x, 3.106, 23.18, 0.063, 0.026, glow);
  }
  // Recessed bronze reveals and stone cladding on the entrance portal.
  for (const x of [0.55, 8.9]) {
    for (const side of [-1, 1])
      box(x + side * 0.228, 1.58, 23.673, 0.022, 3.16, 0.032, bronze);
    for (let j = 1; j <= 5; j++)
      box(x, j * 0.55, 23.666, 0.58, 0.007, 0.016, concrete);
  }
  for (let j = 1; j < 8; j++)
    box(0.21 + j * 1.13, 3.314, 23.751, 0.009, 0.414, 0.009, concrete);
  box(4.72, 3.535, 23.54, 9.05, 0.029, 0.445, bronze);
  box(4.72, 3.314, 23.54, 9.02, 0.423, 0.416, porcelain);
  box(4.72, 3.087, 23.438, 8.01, 0.044, 0.084, bronze);
  box(4.72, 3.076, 23.39, 8.01, 0.025, 0.025, glow);
  for (let x of [0.55, 8.9]) {
    solid(x, 23.25, 0.46, 0.65, 3.3, lime);
  }
  for (let j = 0; j < 5; j++) plant(10 + j * 0.22, 23.74, 0.6, false);
  for (let i = 0; i < 14; i++)
    solid(9.4 + i * 0.105, 22.86, 0.063, 0.18, 2.46, walnut);
  for (let i = 0; i < 4; i++) {
    plant(13.4, 20 + i, 0.8, false);
    plant(9.65, 19.7 + i, 0.84, false);
  }
  for (let j = 0; j < 8; j++) {
    plant(0.369, 19.271 + j * 0.601, 0.435 + rand() * 0.32, false);
    plant(10.977, 19.45 + j * 0.519, 0.364 + rand() * 0.45, false);
  }
  f = 3;
  tree(15.92, 16.96, 1.12);
  f = 0;
  box(13.35, 1.05, 23.34, 1.24, 2.1, 0.38, concrete);
  box(13.35, 2.13, 23.34, 1.28, 0.06, 0.41, trim);
  for (let i = 0; i < 8; i++)
    box(12.94 + i * 0.136, 1.05, 23.56, 0.08, 2.08, 0.095, walnut);
  for (let i = 0; i < 12; i++)
    box(9.35 + i * 0.127, 1.24, 23.17, 0.082, 2.47, 0.11, bronze);
  box(10.1, 1.21, 23.05, 1.58, 2.44, 0.077, trim);
  for (const x of [9.33, 10.91, 12.69])
    box(x, 1.24, 23.12, 0.114, 2.48, 0.228, trim);
  box(11, 2.5, 23.1, 3.55, 0.12, 0.43, trim);
  for (const x of [9.55, 10.411, 12.878, 13.47, 0.34])
    field.spot(x, 0.928, 23.37, 0.723, 1.875, 1.252, 1.3);
  for (const x of [10.3, 13.33, 0.11]) {
    field.spot(x, 0.62, 23.7, 1.25, 1.8, 1.1, 1.4);
    cyl(x, 0.133, 23.84, 0.073, 0.17, glow);
  }
  for (let i = 0; i < 6; i++)
    plant(12.88 + i * 0.16, 23.82, 0.55 + rand() * 0.43, false);
  f = 3;
  for (let x of [-2.25, 16.34]) {
    tree(x, 20.8, 1.38);
    plant(x, 23, 1.98, false);
  }

  f = 0;
  tree(10.2, 20.1, 0.47);
  box(12.44, 1.39, 19.136, 2.6, 2.78, 0.084, walnut);
  for (let j = 0; j < 24; j++)
    box(11.3 + j * 0.102, 1.42, 19.22, 0.035, 2.82, 0.076, bronze);
  field.spot(12.32, 2.42, 19.32, 1.74, 1.62, 0.8, 1.41);
  for (let j = 0; j < 6; j++)
    plant(13.3, 20.1 + j * 0.53, 0.85 + rand() * 0.4, false);
  for (let i = 0; i < 10; i++) {
    plant(0.59 + i * 1.4, 0.46, 0.81, false);
    plant(13.647, 4.4 + i, 0.62, false);
  }
  f = 3;
  for (let x of [0.64, 5.58, 9.8, 13.55]) tree(x, -0.93, 1 + rand() * 0.45);
  f = 0;
  tree(13.697, 10.74, 0.81);
  plant(9.785, 5.881, 0.684);
  plant(8.85, 5.65);
  plant(2.6, 10.91);
  for (let i = 0; i < 9; i++) {
    const z = 3.83 + i * 1.103;
    field.spot(13.83, 0.592, z, 0.62, 1.91, 1.113, 0.915);
    for (let j = 0; j < 8; j++)
      box(13.811, 0.894, z + j * 0.137 - 0.475, 0.058, 1.777, 0.049, walnut);
  }
  for (let x of [0.06, 13.94]) solid(x, 11.99, 0.12, 24, 1.86);
  solid(8.9, 0.08, 10.2, 0.15, 1.86);
  f = 1;
  function slab(x: number, z: number, w: number, d: number) {
    box(x, -0.124, z, w, 0.248, d, stone);
    box(x, -0.26, z, w, 0.028, d, porcelain);
  }
  slab(7, 5.57, 13.5, 8.14);
  slab(7.715, 11.82, 12.07, 4.36);
  slab(7, 16.54, 13.5, 5.08);
  box(11.645, 0.007, 5.5, 4.227, 0.013, 7.94, deck);
  box(7, -0.213, 1.03, 13.5, 0.214, 0.94, deck);
  for (let j = 0; j < 14; j++) plant(0.65 + j * 0.956, 1.01, 0.665, false);
  slab(3.17, 20.25, 5.84, 2.4);
  slab(11.39, 20.25, 4.72, 2.4);
  f = 6;
  slab(4.72, 22.54, 9.26, 2.19);
  box(4.71, -0.16, 23.59, 9.28, 0.5, 0.22, lime);
  box(4.7, -0.3, 21.4, 8.8, 0.058, 4.1, oak);

  f = 1;
  wall(0.3, 1.5, 17.5, true);
  panel(4.9, 1.5, 9.2);
  panel(9.5, 4.112, 5.224, true);
  panel(9.5, 7.414, 1.38, true, true);
  panel(9.5, 8.802, 1.396, true);
  panel(11.65, 9.5, 4.3);
  wall(13.8, 9.5, 9.5, true);
  panel(11.65, 1.5, 4.3, false, false, glass, 1.12);
  panel(13.8, 5.5, 8, true, false, glass, 1.12);
  panel(1.68, 11.82, 4.36, true, false, glass, 1.06);
  panel(0.99, 14, 1.38, false, false, glass, 1.05);
  panel(1.464, 5, 2.328);
  panel(3.338, 5, 1.42, false, true);
  panel(6.774, 5, 5.452);
  wall(0.3, 14, 5.8, false, 3.143);
  wall(6.1, 14, 3);
  wall(9.1, 14, 2.2, false, 0.922);
  wall(6.1, 14, 2.5, true, 1.395);
  wall(6.1, 16.5, 2.5, true);
  wall(9.1, 14, 5, true);
  wall(6.1, 16.5, 3, false, 1.57);
  wall(11.3, 12.5, 2, true);
  wall(11.3, 12.5, 2.5);
  wall(11.3, 14.5, 2.5, false, 0.614, 0.97);
  bath(12.02, 12.913);
  place(6.522, 18.276, Math.PI / 2, () => bath(0, 0));
  for (let [x, z] of [
    [13.217, 13.841],
    [8.54, 18.382],
  ]) {
    box(x, 0.044, z, 0.87, 0.08, 0.84, stone);
    box(x - 0.44, 1.05, z, 0.028, 2.1, 0.8, glass);
    cyl(x + 0.39, 1.63, z, 0.017, 1.39, brass);
    box(x + 0.207, 2.3, z, 0.39, 0.034, 0.035, brass);
    cyl(x, 2.277, z, 0.15, 0.048, brass);
  }
  ball(7.329, 0.32, 18.448, 0.749, 0.39, 0.426, white);
  ball(7.329, 0.57, 18.448, 0.619, 0.191, 0.293, glass);
  block(7.33, 18.449, 1.44, 0.861);
  // U-shaped wardrobe around the private suite passage.
  for (let j = 0; j < 6; j++) {
    box(6.401 + j * 0.473, 1.42, 14.371, 0.461, 2.8, 0.501, walnut);
    box(6.401 + j * 0.473, 1.402, 14.63, 0.415, 2.65, 0.025, bronze);
    box(6.545 + j * 0.473, 1.262, 14.67, 0.019, 0.624, 0.022, brass);
  }
  block(7.56, 14.37, 2.77, 0.51);
  solid(8.746, 15.53, 0.475, 1.631, 2.8, walnut);
  for (let j = 0; j < 6; j++)
    box(8.431, 0.228 + j * 0.425, 15.55, 0.215, 0.027, 1.44, brass);
  place(1.686, 16.63, Math.PI / 2, () => bed(0, 0, accent));
  place(12.404, 16.86, -Math.PI / 2, () => bed(0, 0, blue));
  for (let x of [5.83, 9.38]) {
    solid(x, 16.962, 0.289, 1.79, 0.423, walnut);
    box(x, 1.426, 16.962, 0.069, 1.018, 1.739, trim);
  }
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
  for (const x of [1.264, 5.598, 9.693, 12.879]) curtains(x, 18.732, 1.116);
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
  // Projecting central screen with a stone spine and a planter behind it.
  for (let x of [0.451, 5.805, 9.34, 13.577]) {
    box(x, 1.612, 21.489, 0.17, 3.2, 0.077, porcelain);
    field.spot(x, 6.472, 21.55, 0.519, 1.4, 0.798, 1.68);
  }
  for (const x of [1.617, 3.583, 11.517, 12.81]) {
    box(x, 0.187, 21.012, 1.176, 0.303, 0.496, concrete, 0, 0.032);
    box(x, 0.338, 21.012, 1.098, 0.015, 0.412, walnut);
    field.spot(x, 4.02, 21.01, 1.25, 1.184, 0.834, 1.399);
  }
  box(7.58, 1.69, 19.19, 3, 3.39, 0.18, trim);
  box(6.05, 1.76, 21.22, 0.83, 3.71, 0.64, stone);
  for (let j = 0; j < 7; j++)
    box(6.05, j * 0.54, 21.548, 0.82, 0.013, 0.014, bronze);
  for (const x of [6.57, 8.76]) {
    cyl(x, 0.19, 21.62, 0.075, 0.32, bronze);
    cyl(x, 0.36, 21.62, 0.063, 0.019, glow);
    field.spot(x, 4.24, 21.53, 0.51, 1.08, 0.53, 1.82);
  }
  box(7.565, 2, 21.03, 2.74, 4.11, 0.094, trim);
  for (let j = 0; j < 4; j++)
    field.spot(6.748 + j * 0.607, 6.828, 21.52, 0.791, 1.763, 0.784, 1.31);
  box(7.61, 0.21, 20.75, 2.64, 0.43, 0.86, walnut);
  for (let j = 0; j < 7; j++)
    plant(6.58 + j * 0.34, 20.87, 0.89 + rand() * 0.47, false);
  for (let j = 0; j < 15; j++) {
    const x = 6.52 + j * 0.17;
    box(x, 2.042, 21.34, 0.077, 4.124, 0.324, walnut, 0.13);
    box(x, 2.042, 21.515, 0.052, 4.124, 0.015, bronze);
  }
  for (let x of [1, 5.48, 6.09, 7.32, 8.28, 9.65, 13.25]) {
    field.spot(x, 6.56, 21.33, 1.06, 1.49, 1.33, 1.37);
    field.spot(x, 3.93, 20.83, 1.08, 1.42, 0.77, 1.1);
  }
  for (let x of [1.32, 3.66, 5.23, 9.82, 11.6, 13.25]) {
    field.spot(x, H + 2.77, 19.26, 0.835, 1.784, 0.782, 1.17);
    field.spot(x, H + 0.169, 20.7, 0.92, 0.67, 0.863, 0.86);
  }
  for (const x of [1.32, 3.66, 5.23, 9.82, 11.6, 13.25]) {
    cyl(x, 2.953, 20.91, 0.073, 0.035, glow);
    field.spot(x, 6.32, 18.78, 1.41, 1.74, 1.21, 0.83);
  }
  for (const x of [1, 5.4, 9.7, 13.26])
    for (let i = 0; i < 5; i++)
      box(x + (i - 2) * 0.099, 1.68, 19.17, 0.054, 3.24, 0.17, walnut);
  for (let x of [1.22, 4.68, 10.04, 12.8]) plant(x, 20.93, 0.98);

  for (let x of [0.36, 6.06, 9.1, 13.71]) solid(x, 21.25, 0.32, 0.38, 3.3);
  for (let x of [3.2, 11.44]) {
    const w = x < 5 ? 6.08 : 4.96;
    box(x, 3.17, 21.32, w, 0.412, 0.41, porcelain);
    box(x, -0.095, 21.32, w, 0.34, 0.41, lime);
    box(x, 2.94, 21.08, w - 0.35, 0.025, 0.04, glow);
  }
  box(7.58, 3.14, 19.5, 3.26, 0.52, 0.42, oak);
  box(7.58, 2.88, 19.57, 3.06, 0.026, 0.045, glow);
  // Shared lounge faces a freestanding media console.
  solid(4.04, 7.351, 0.363, 2.86, 0.51, oak);
  box(4.046, 1.283, 7.35, 0.08, 1.227, 2.105, trim);
  couch(6.52, 5.84, 0);
  couch(8.023, 7.295, -Math.PI / 2);
  box(6.38, 0.017, 7.211, 3.18, 0.027, 2.838, rug);
  table(6.397, 7.492, 1.035, 0.938, 0.421);
  // Library opens toward the children's area; both share the corridor.
  shelves(3.97, 9.753, 4);
  place(3.765, 12.395, Math.PI / 2, () => shelves(0, 0, 3));
  place(7.55, 9.813, -Math.PI / 2, () => shelves(0, 0, 2));
  wall(3.71, 12.5, 3.87);
  wall(7.58, 12.5, 3.72, false, 0.884, 1.26);
  table(5.72, 11.992, 1.783, 0.643);
  chair(5.16, 11.396, Math.PI);
  chair(6.26, 11.396, Math.PI);
  plant(3.72, 9.186);
  plant(7.387, 9.257);
  box(10.86, 0.018, 11.068, 4.468, 0.028, 2.534, linen);
  table(10.811, 11.447, 1.07, 0.662, 0.593);
  chair(10.17, 11.382, -Math.PI / 2);
  chair(11.523, 11.382, Math.PI / 2);
  for (let j = 0; j < 3; j++) {
    box(12.25 + j * 0.606, 0.653, 9.996, 0.075, 1.3, 0.61, oak);
    box(12.86, 0.09 + j * 0.531, 9.996, 1.282, 0.062, 0.59, accent);
    box(
      12.545 + j * 0.31,
      0.802,
      10,
      0.245,
      0.232,
      0.273,
      [blue, rose, brass][j],
      0.05,
      0.033,
    );
  }
  for (let i of [-1, 1])
    box(
      12.86 + i * 0.33,
      1.473,
      9.996,
      0.86,
      0.092,
      0.69,
      oak,
      0,
      0,
      0,
      -i * 0.611,
    );
  block(12.86, 9.996, 1.31, 0.61);
  plant(13.162, 11.81);
  for (let i = 0; i < 7; i++)
    ball(
      9.043 + (i % 3) * 0.261,
      0.173,
      10.228 + Math.floor(i / 3) * 0.292,
      0.139,
      0.144,
      0.139,
      [accent, blue, rose][i % 3],
    );
  dining(11.93, 5.16);
  couch(13.116, 7.829, -Math.PI / 2);
  couch(11.578, 8.903, Math.PI);
  table(11.644, 7.518, 0.786, 0.71, 0.411);
  plant(10.053, 9.019, 0.693);
  solid(11.87, 2.69, 3.46, 0.85, 0.95, oak);
  box(11.82, 1.03, 2.69, 1.21, 0.23, 0.79, trim, 0, 0.09);
  for (let j = 0; j < 15; j++)
    box(11.25 + j * 0.08, 1.158, 2.7, 0.023, 0.025, 0.62, tile);
  for (let j = 0; j < 4; j++)
    ball(11.38 + j * 0.31, 0.95, 3.1, 0.057, 0.057, 0.047, brass);
  box(11.82, 1.38, 2.32, 1.21, 0.48, 0.12, charcoal, 0, 0.045, -0.21);
  box(11.82, 1.51, 2.43, 0.78, 0.043, 0.07, brass);
  f = 6;
  for (let j = 0; j < 14; j++)
    box(11.8, 3.18, 2.12 + j * 0.24, 4, 0.15, 0.091, oak);
  f = 1;
  for (let x of [10, 13.58]) solid(x, 2.31, 0.12, 0.12, 3.16, oak);
  for (let i = 0; i < 2; i++) {
    const x = 1.207 + i * 1.229;
    solid(x, 3.241, 0.84, 2, 0.18, trim);
    box(x, 0.2, 3.241, 0.67, 0.03, 1.86, charcoal);
    for (let k of [-1, 1])
      box(x + k * 0.37, 0.72, 2.456, 0.055, 1.36, 0.055, trim, 0, 0, 0.18);
    box(x, 1.37, 2.565, 0.82, 0.42, 0.11, trim, 0, 0.038, -0.55);
    box(6.861 + i * 0.857, 0.034, 3.17, 0.697, 0.066, 1.992, accent, 0, 0.03);
    ball(8.794, 0.33, 2.762 + i * 0.751, 0.3, 0.3, 0.3, i ? linen : tweed);
    for (let j of [-1, 1])
      box(
        5.639 + j * 0.566,
        0.163,
        2.679 + i * 0.961,
        0.059,
        0.292,
        0.504,
        oak,
      );
    box(5.639, 0.35, 2.679 + i * 0.961, 1.293, 0.092, 0.496, bronze, 0, 0.031);
  }
  solid(3.746, 3.226, 0.332, 1.837, 0.74, trim);
  for (let j = 0; j < 5; j++)
    for (let i of [-1, 1])
      ball(
        3.746 + i * 0.196,
        0.804,
        2.593 + j * 0.326,
        0.107,
        0.103,
        0.117,
        charcoal,
      );
  plant(0.673, 1.947, 0.78);
  plant(8.959, 4.478, 0.836);
  // landing opens directly onto upper hall
  block(7.55, 19, 3, 0.15);
  f = 2;
  // L-shaped roof leaves the barbecue terrace open to the sky.
  for (const [x, z, w, d] of [
    [4.8, 11.71, 9.6, 20.02],
    [11.8, 15.51, 4.4, 12.42],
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
    roofForm.scale((w + 0.31) / 7.56, w / 14, (d + 0.53) / 20.4);
    add(roofForm, charcoal, x, 3.83, z);
  }
  // Raised floating canopy, walnut soffit and recessed lights
  box(7.93, 4.218, 20.48, 7.59, 0.221, 3.67, walnut);
  box(7.93, 4.38, 20.48, 7.75, 0.134, 3.79, trim);
  box(7.93, 4.476, 20.48, 7.81, 0.064, 3.84, charcoal);
  for (let i = 0; i < 6; i++) {
    let x = 4.71 + i * 1.27;
    cyl(x, 4.085, 22, 0.077, 0.048, glow);
    field.spot(x, 7.66, 22, 0.93, 0.46, 0.719, 1.65);
  }
  f = 3;
  box(7, -0.29, 12, 140, 0.48, 140, grass);
  box(7, -0.038, 29, 110, 0.046, 10, mat("#908c87", "asphalt_02_diff", 0.68));
  for (let i = 0; i < 10; i++) {
    let side = i % 2 ? 1 : -1,
      x = 7 + side * (11 + rand() * 5),
      z = rand() * 22;
    tree(x, z, 1.02 + rand() * 0.636);
    if (i < 5) tree(-3 + i * 5, -5, 1.421);
  }
  for (const side of [-1, 1]) {
    const x = 7 + side * 7.89;
    gardenDesign.tree(
      new T.Vector3(x, 0, 23.63),
      side > 0 ? -1.16 : 1.16,
      2.11,
      3,
    );
    gardenDesign.tree(
      new T.Vector3(x + side * 0.87, 0, 24.1),
      side > 0 ? -0.43 : 0.43,
      3.05,
      3,
    );
    for (let j = 0; j < 6; j++) {
      gardenDesign.clump(
        x + j * 0.221 - 0.621,
        0,
        23.67,
        0.8 + (j % 2) * 0.34,
        1.23,
      );
    }
    for (let j = 0; j < 4; j++)
      gardenDesign.fern(x + j * 0.426 - 0.69, 0, 23.85, 0.84);
  }
  for (let j = 0; j < 14; j++) {
    gardenDesign.clump(0.7 + j * 0.948, 0, 0.869, 1.102, 1.68);
  }
  for (let j = 0; j < 13; j++) {
    gardenDesign.clump(15.25, 1.21, 1.2 + j * 1.063, 1.08, 1.15);
    gardenDesign.clump(14.933, 1.72, 1.4 + j * 1.053, 0.812, 1.92);
  }
  for (let i = 0; i < 18; i++) {
    gardenDesign.clump(
      13.69,
      0,
      3.54 + i * 0.605,
      0.251 + (i % 3) * 0.083,
      1.32,
    );
    gardenDesign.clump(0.51 + i * 0.747, 0, 0.347, 0.485, 1.92);
  }
  for (const x of [1.32, 4.83, 6.88, 7.58, 8.25, 9.98, 12.48])
    gardenDesign.fern(x, H + 0.265, 21.021, 0.736);
  for (const x of [9.6, 10.01, 10.62, 12.99, 13.49, 0.12])
    gardenDesign.fern(x, 0, 23.71, 0.637);
  for (const x of [5.22, 8.49]) gardenDesign.fern(x, 0, 3.29, 0.692);
  for (const x of [1.42, 3.76, 11.44, 12.9])
    gardenDesign.tropical(x, H + 0.34, 21.03, x < 2 || x > 12 ? 1.34 : 0.81);
  for (const x of [9.69, 10.43, 13.31])
    gardenDesign.tropical(x, 0, 23.28, x === 10.43 ? 1.18 : 1.84);
  for (const z of [5.4, 7.6, 10.1, 12.54])
    gardenDesign.tropical(13.62, 0, z, 1.63);
  gardenDesign.tropical(2.6, 0.28, 10.91, 1.64);
  gardenDesign.tropical(8.85, 0.28, 5.65, 1.84);
  for (let j = 0; j < 14; j++) {
    gardenDesign.clump(
      0.26 + j * 1.08,
      1.46 + 0.24 * Math.sin(j * 4),
      -1.2,
      1.12 + 0.29 * Math.cos(j * 3),
      1.56,
    );
    gardenDesign.tropical(
      j * 1.06,
      1.17,
      -0.86,
      1.54 + 0.54 * Math.sin(j * 2.6),
    );
  }
  groups[3].add(gardenDesign.finish());
  for (const i of [0, 1]) {
    block(7, i * 24, 14, 0.09);
    block(i * 14, 12, 0.09, 24);
  }
  // Recessed ceilings with perimeter LED coves.
  for (const [level, x, z, w, d] of [
    [0, 5.53, 16.74, 4.58, 3.24],
    [0, 5.54, 9.9, 6.66, 6.18],
    [0, 10.83, 15.93, 4.27, 2.76],
    [1, 2.752, 17.17, 4.16, 2.68],
    [1, 11.515, 17.41, 3.31, 2.11],
    [1, 5.36, 9.58, 6.79, 5.28],
  ]) {
    f = 5 + level;
    const base = H * level;
    for (const side of [-1, 1]) {
      box(x + side * (w / 2 - 0.077), 3.122, z, 0.026, 0.038, d - 0.125, brass);
      box(x, 3.122, z + side * (d / 2 - 0.077), w - 0.13, 0.038, 0.026, brass);
      for (let k = -w / 2; k <= w / 2; k += 0.5)
        field.spot(
          x + k,
          base + 2.976,
          z + side * (d / 2 - 0.09),
          0.65,
          0.73,
          0.488,
          0.63,
        );
      for (let k = -d / 2; k <= d / 2; k += 0.5)
        field.spot(
          x + side * (w / 2 - 0.09),
          base + 2.976,
          z + k,
          0.488,
          0.73,
          0.65,
          0.63,
        );
    }
    box(x, 3.171, z, w, 0.072, d, porcelain);
    for (const side of [-1, 1]) {
      box(x + (w / 2) * side, 3.19, z, 0.04, 0.041, d, glow);
      box(x, 3.19, z + (d / 2) * side, w, 0.041, 0.04, glow);
      for (let k = -w / 2; k <= w / 2; k += 0.6)
        field.spot(
          x + k,
          base + 3.219,
          z + (d / 2) * side,
          0.789,
          0.486,
          0.792,
          0.83,
        );
      for (let k = -d / 2; k <= d / 2; k += 0.6)
        field.spot(
          x + (w / 2) * side,
          base + 3.219,
          z + k,
          0.789,
          0.486,
          0.792,
          0.83,
        );
      for (const sign of [-1, 1]) {
        const px = x + side * (w / 2 - 0.346),
          pz = z + sign * (d / 2 - 0.361);
        cyl(px, 3.131, pz, 0.083, 0.019, bronze);
        cyl(px, 3.112, pz, 0.059, 0.021, glow);
        field.spot(px, base + 3.12, pz, 0.541, 0.489, 0.541, 1.14);
      }
    }
  }
  const lamps: T.PointLight[] = [];

  for (let i = 0; i < 2; i++) {
    f = 5 + i;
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
  const lenses = fixtures.slice();
  for (const x of [0.55, 8.9])
    for (const side of [-1, 1])
      lenses.push(x, 1.934 + side * 0.17, 23.863, 0.47);
  for (const x of [1.8, 3.66, 5.38, 6.77, 7.99, 9.75, 11.45, 13.29])
    fixtures.push(x, 6.35, 20.36, 1.42);
  for (const x of [2.1, 5.12, 9.86, 12.04])
    fixtures.push(x, 5.922, 18.159, 1.81);
  for (const z of [6.96, 9.28, 11.52]) fixtures.push(12, 2.8, z, 0.64);

  for (const x of [1.4, 3.45, 5.73, 7.97]) {
    fixtures.push(x, 2.94, 23.11, 1.39);
    field.spot(x, 3.201, 22.89, 1.291, 0.657, 1.078, 1.21);
  }
  for (const [x, y, z, power] of [
    [6.9, 2, 7.86, 1.61],
    [6.18, 2, 7.86, 0.68],
    [7.62, 2, 7.86, 0.68],
    [1.97, 2.31, 8.15, 1.12],
    [3.32, 2.31, 8.15, 1.12],
    [5, 2.81, 16.7, 1.45],
    [4.71, 2.46, 19.7, 1.22],
    [1.43, 5.65, 18.15, 1.9],
    [12.41, 5.65, 18.16, 1.9],
    [0.55, 1.76, 23.94, 0.61],
    [8.9, 1.76, 23.94, 0.61],
    [12.75, 2.19, 23.84, 0.48],
    [7.5, 6.74, 21.77, 1.24],
    [10.12, 2.83, 22.44, 1.04],
    [11.53, 2.03, 1.65, 1.4],
  ])
    fixtures.push(x, y, z, power);
  const charts = atlas.pack();
  batches.forEach((batch, i) =>
    batch.forEach((gs, m) => {
      const o = new T.Mesh(mergeGeometries(gs), m);
      o.castShadow = !m.transparent && m !== glow && i !== 3;
      o.receiveShadow = true;
      groups[i].add(o);
    }),
  );
  groups[6].position.y = groups[1].position.y = groups[2].position.y = H;
  world.step();
  const pad = new T.Mesh(
    new T.PlaneGeometry(120, 120),
    new T.MeshBasicMaterial({ color: 0xece9e1 }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(7, -0.2, 12);
  const brightness = field.bake(groups);
  const activeLights = lamps.slice(0, 3).map((l) => l.clone());
  const scatter = halos(lenses);
  groups[3].add(...activeLights, scatter);
  const shape = new R.Ball(0.205);
  function free(x: number, z: number, floor: number) {
    if (
      floor === 1 &&
      (x < 0.51 ||
        x > 13.49 ||
        z < 1.73 ||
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
    scatter,
    charts,
    fixtures,
    groups,
    world,
    free,
    doors,
    plans,
    oak,
    accent,
    glow,
    env,
    waterClock,
    waters,
    fish,
    lamps,
    palms,
    pad,
    brightness,
    activeLights,
    limbs,
  };
}
export type Villa = Awaited<ReturnType<typeof make>>;
