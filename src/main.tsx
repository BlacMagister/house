import { polish } from "./polish";
import { advance } from "./move";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { make, rooms, H, type Villa } from "./scene";
import {
  Sun,
  Moon,
  Camera,
  Maximize,
  Minimize,
  SlidersHorizontal,
  Orbit,
  Footprints,
  PersonStanding,
  Box,
  ChevronDown,
  MapPin,
  Layers,
  House,
  Lightbulb,
  DoorOpen,
  X,
  RotateCcw,
  Map as MapIcon,
  Expand,
  Check,
} from "lucide-react";
import "./style.css";
const modes = ["Orbit", "Jalan", "Karakter", "Diorama"];
const state = {
  mode: 0,
  floor: 0,
  slice: false,
  roof: true,
  lights: true,
  night: false,
  room: -1,
  x: 4.42,
  z: 23.46,
  yaw: 0,
  pitch: 0,
  vx: 0,
  vz: 0,
  revision: 0,
  near: -1,
};
const keys = new Set<string>();
const s = state;
function View({ villa: v, update }: { villa: Villa; update: () => void }) {
  const { gl, camera, scene } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const sun = useRef<T.DirectionalLight>(null!);
  const sky = useRef<T.HemisphereLight>(null!);
  const revision = useRef(-1);
  const height = useRef(0);
  const [{ mirror, floors }] = useState(polish);
  const slow = useRef(0);
  const setDpr = useThree((st) => st.setDpr);
  useEffect(() => {
    const el = gl.domElement;
    const orbit = (controls.current = new OrbitControls(camera, el));
    orbit.enableDamping = true;
    orbit.maxPolarAngle = Math.PI * 0.574;
    orbit.minDistance = 1.3;
    orbit.maxDistance = 160;
    scene.environment = v.env;
    scene.background = v.env;
    scene.backgroundBlurriness = 0.022;
    scene.fog = new T.FogExp2(0xd2e6ff, 0.006);
    const target = new T.Object3D();
    target.position.set(7, 0, 12);
    scene.add(target);
    sun.current.target = target;
    let pointer = -1,
      x = 0,
      y = 0;
    function down(e: PointerEvent) {
      if (s.mode === 1 || s.mode === 2) {
        pointer = e.pointerId;
        x = e.clientX;
        y = e.clientY;
        el.setPointerCapture(pointer);
      }
    }
    function move(e: PointerEvent) {
      if (pointer !== e.pointerId) return;
      s.yaw -= (e.clientX - x) * 0.005;
      s.pitch = T.MathUtils.clamp(
        s.pitch - (e.clientY - y) * 0.004,
        -1.36,
        1.36,
      );
      x = e.clientX;
      y = e.clientY;
    }
    function up() {
      pointer = -1;
    }
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    return () => {
      orbit.dispose();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
  }, []);
  useFrame(({ clock, size }, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    if (delta > 0.12 && slow.current < 8 && ++slow.current === 8) setDpr(0.74);
    const t = clock.elapsedTime,
      dt = Math.min(0.059, delta),
      walk = s.mode === 1 || s.mode === 2;
    const [ground, upper, roof, _, person] = v.groups;
    if (revision.current !== s.revision) {
      revision.current = s.revision;
      orbit.enabled = !walk;
      orbit.maxDistance = s.mode === 3 ? 230 : 64;
      if (camera instanceof T.PerspectiveCamera) {
        camera.near = s.mode === 3 ? 0.8 : 0.044;
        camera.fov = walk ? 67 : s.mode === 3 ? 18 : 51;
        camera.updateProjectionMatrix();
      }
      height.current = s.floor * H;
      const ratio = size.width / size.height;
      if (!walk) {
        orbit.update();
        const top = s.mode === 3;
        orbit.target.set(7, top ? s.floor * H + 1 : 3.84, top ? 12.59 : 21.6);
        const dist = Math.max(top ? 113 : 14.48, (top ? 58 : 18.2) / ratio);
        camera.position
          .copy(orbit.target)
          .add(
            new T.Vector3(
              top ? 0 : 0.01,
              top ? 2.4 : -2.59 / dist,
              top ? 0.012 : 1,
            )
              .normalize()
              .multiplyScalar(dist),
          );
        orbit.update();
      }
      scene.environmentIntensity = s.night ? 0.037 : 0.24;
      scene.backgroundIntensity = s.night ? 0.012 : 1.13;
      scene.fog!.color.set(s.night ? 0x172439 : 0xd8edff);
      sun.current.intensity = s.mode === 3 ? 1.83 : s.night ? 0.19 : 2.21;
      sky.current.intensity = s.mode === 3 ? 1.23 : s.night ? 0.17 : 0.63;
      v.brightness.value = s.lights ? (s.night ? 1.53 : 1.48) : 0;
      v.glow.emissiveIntensity = s.lights ? 5.3 : 0;
      v.glow.color.set(s.lights ? "#ffdda1" : "#55524c");
      v.activeLights.forEach(
        (l) => (l.intensity = s.lights ? (s.night ? 19 : 7.8) : 0),
      );
      gl.shadowMap.needsUpdate = true;
    }
    const cut = s.slice || s.mode === 3;
    v.scatter.visible = s.lights && s.roof;
    v.scatter.material.uniforms.scale.value =
      size.height * gl.getPixelRatio() * 1.52;
    v.groups[3].visible = !cut;
    (scene.fog as T.FogExp2).density = cut ? 0 : 0.006;
    v.pad.visible = cut;
    const storey = walk ? s.floor : 0;
    mirror.geometry = floors[storey];
    mirror.position.y = storey * H + 0.004;
    mirror.visible =
      !cut && slow.current < 8 && gl.extensions.has("EXT_color_buffer_float");
    for (const palm of v.palms) palm.visible = !cut;
    v.groups[5].visible = !cut;
    v.groups[6].visible = !cut && s.roof;
    ground.visible = !cut || !s.floor;
    upper.visible = !cut || !!s.floor;
    roof.visible = s.roof && !cut;
    person.visible = s.mode === 2;
    if (!walk) orbit.update();
    if (walk) {
      const right = +keys.has("d") - +keys.has("a") + s.vx,
        forward = +keys.has("w") - +keys.has("s") - s.vz;
      s.yaw += (+keys.has("arrowleft") - +keys.has("arrowright")) * dt * 2;
      const speed = (dt * 2.58) / Math.max(1, Math.hypot(right, forward)),
        sin = Math.sin(s.yaw),
        cos = Math.cos(s.yaw);
      let dx = (cos * right - sin * forward) * speed,
        dz = (-cos * forward - sin * right) * speed;
      const before = s.floor;
      const h = advance(s, dx, dz, v.free);
      if (s.floor !== before) {
        s.room = -1;
        update();
      }
      height.current += (h - height.current) * Math.min(1, dt * 14);
      v.limbs.forEach(
        (limb, i) =>
          (limb.rotation.x =
            (right || forward ? Math.sin(t * 9) * 0.48 : 0) *
            [1, -1, -1, 1][i]),
      );
      person.position.set(s.x, height.current, s.z);
      person.rotation.y = s.yaw;
      camera.position.set(s.x, height.current + 1.58, s.z);
      if (s.mode === 2) {
        let distance = 0.08;
        while (
          distance < 2.42 &&
          v.free(s.x + sin * distance, s.z + cos * distance, s.floor)
        )
          distance += 0.1;
        camera.position.add(
          new T.Vector3(sin * distance, 0.42 + distance * 0.11, cos * distance),
        );
        person.visible = distance > 0.34;
      }
      camera.rotation.set(s.pitch - (s.mode === 2 ? 0.28 : 0), s.yaw, 0, "YXZ");
    }
    const center = walk
      ? camera.position
      : new T.Vector3(7, s.slice ? H * s.floor : 0, s.slice ? 10 : 22);
    v.lamps.sort(
      (a, b) =>
        a.position.distanceToSquared(center) -
        b.position.distanceToSquared(center),
    );
    v.activeLights.forEach((l, i) => l.position.copy(v.lamps[i].position));
    let near = walk
      ? v.doors.reduce(
          (best, d, i) =>
            d.f === s.floor &&
            (s.x - d.x) * Math.sin(s.yaw) + (s.z - d.z) * Math.cos(s.yaw) >
              -0.075 &&
            Math.hypot(s.x - d.x, s.z - d.z) <
              (best < 0
                ? 1.46
                : Math.hypot(s.x - v.doors[best].x, s.z - v.doors[best].z))
              ? i
              : best,
          -1,
        )
      : -1;
    if (near !== s.near) {
      s.near = near;
      update();
    }
    for (const d of v.doors) {
      const turn = (d.open ? 1.55 : 0) - d.obj.rotation.y;
      if (Math.abs(turn) > 0.003) {
        d.obj.rotation.y += turn * Math.min(dt * 9, 1);
        if (Math.abs(turn) < 0.02) gl.shadowMap.needsUpdate = true;
      }
    }
    v.waterClock.value = t;
    v.fish.forEach((o, i) => {
      let a = t * (0.29 + i * 0.021) + i * 2.4;
      o.position.set(
        6.78 + Math.sin(a) * (1.13 - i * 0.05),
        0.062,
        2.01 + Math.cos(a) * 0.898,
      );
      o.rotation.y = -a - Math.PI / 2 + Math.sin(t * 7 + i) * 0.17;
    });
    if (ground.visible)
      for (const o of v.waters) {
        const p = o.geometry.attributes.position;
        for (let i = 0; i < p.count; i++)
          p.setZ(
            i,
            0.013 * Math.sin(9 * p.getX(i) + t * 2 + Math.cos(p.getY(i) * 6)) +
              0.008 * Math.cos(14 * p.getY(i) + t * 3),
          );
        p.needsUpdate = true;
        o.geometry.computeVertexNormals();
      }
  });
  return (
    <>
      <primitive object={mirror} />
      <primitive object={v.pad} />
      {v.groups.map((g, i) => (
        <primitive object={g} key={i} />
      ))}
      <hemisphereLight ref={sky} args={["#fffaff", "#e5dfd8", 1]} />
      <directionalLight
        ref={sun}
        position={[-13, 12, 26]}
        color="#ffe6c0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
        shadow-normalBias={0.025}
        shadow-bias={-0.0002}
      />
    </>
  );
}
function App({ villa: v }: { villa: Villa }) {
  const [, refresh] = useState(0),
    [panel, set] = useState(""),
    [full, setFull] = useState(false);
  function update() {
    refresh((i) => i + 1);
  }
  function change(values: Partial<typeof state>) {
    Object.assign(s, values);
    s.revision++;
    set("");
    update();
  }
  const walk = s.mode === 1 || s.mode === 2;
  function mode(m: number) {
    if ((m === 1 || m === 2) && s.slice)
      return change({
        mode: m,
        slice: false,
        x: s.floor ? 4.73 : 7.69,
        z: s.floor ? 8.93 : 13.58,
        yaw: 0,
        pitch: -0.1,
        roof: true,
      });
    change({ mode: m, slice: m === 3, room: -1, roof: m !== 3 });
  }
  function jump(i: number, f = s.floor) {
    const [, x, z, yaw = 0] = rooms[f][i];
    change({
      mode: s.mode === 2 ? 2 : 1,
      x,
      z,
      yaw,
      pitch: -0.08,
      room: i,
      slice: false,
      floor: f,
      roof: true,
    });
  }
  function door() {
    const d = v.doors[s.near];
    if (!d) return;
    d.open = !d.open;
    d.col.setEnabled(!d.open);
    v.world.step();
    update();
  }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.add(e.key.toLowerCase());
      if (!e.repeat && e.key.toLowerCase() === "e") door();
      if (e.key === "Escape") set("");
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase()),
      blur = () => keys.clear(),
      screen = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("fullscreenchange", screen);
    const id = setInterval(() => {
      if (s.mode === 1 || s.mode === 2) update();
    }, 180);
    return () => clearInterval(id);
  }, []);
  function shot() {
    const a = document.createElement("a");
    a.href = document.querySelector("canvas")!.toDataURL();
    a.download = "Villa-Sora.png";
    a.click();
  }
  function toggle(p: string) {
    set(panel === p ? "" : p);
  }
  const floor = s.floor;
  const selected = walk
    ? rooms[floor].reduce((prev, r) =>
        Math.hypot(r[1] - s.x, r[2] - s.z) <
        Math.hypot(prev[1] - s.x, prev[2] - s.z)
          ? r
          : prev,
      )
    : null;
  function plan(big = false) {
    return (
      <svg viewBox="-.4 -.4 14.8 24.8" className="plan">
        <rect width="14" height="24" fill="#8d9f73" />
        <path
          fill="#f2ead6"
          d={
            floor
              ? "M.3 1.5H13.8V21.4H9V19H6V21.4H.3Z"
              : "M.3 0H3.8V6.2H9.5V3H13.8V19H8.4V24H.9V19H.3Z"
          }
        />
        {!floor && (
          <>
            <rect x="10.03" y="3.04" width="3.5" height="10" fill="#51afbd" />
            <rect x="4.78" y=".71" width="4" height="2.6" fill="#51afbd" />
            <path
              d="M2 20h1.8v3.5H2zM5 20h1.8v3.5H5zM10.2 .36h2.5v2.5h-2.5"
              fill="#b59c80"
            />
          </>
        )}
        {floor === 1 && (
          <rect x="9.5" y="1.5" width="4.3" height="8" fill="#c2a077" />
        )}
        <path fill="#bda78a" d="M.3 9.64h1.31v3.12h1.32V14H.3Z" />
        {v.plans[floor].map(([x, z, w, d], i) => (
          <rect
            key={i}
            x={x - w / 2}
            y={z - d / 2}
            width={Math.max(0.12, w)}
            height={Math.max(0.12, d)}
            fill="#635d51"
          />
        ))}
        {rooms[floor].map(([name, x, z], i) => (
          <g
            key={i}
            onClick={(e) => {
              e.stopPropagation();
              jump(i);
            }}
          >
            <title>{name}</title>
            <circle cx={x} cy={z} r={big ? 0.59 : 0.32} fill="#224e42" />
            {big && (
              <text
                x={x}
                y={z + 0.18}
                fontSize=".53"
                fill="white"
                textAnchor="middle"
              >
                {i + 1}
              </text>
            )}
          </g>
        ))}
        {walk && (
          <path
            transform={
              "translate(" + s.x + " " + s.z + ") rotate(" + -s.yaw * 57.3 + ")"
            }
            d="M0 -1L.55 .62L0 .32L-.55 .62Z"
            fill="#fb7237"
            stroke="white"
            strokeWidth=".13"
          />
        )}
      </svg>
    );
  }
  const tool = (
    name: string,
    icon: React.ReactNode,
    click: () => void,
    on = false,
  ) => (
    <button
      title={name}
      aria-label={name}
      onClick={click}
      className={on ? "active" : ""}
    >
      {icon}
    </button>
  );
  function stick(e: React.PointerEvent<HTMLDivElement>) {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    let r = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - r.x - r.width / 2,
      z = e.clientY - r.y - r.height / 2,
      d = Math.max(32, Math.hypot(x, z));
    s.vx = x / d;
    s.vz = z / d;
    update();
  }
  return (
    <>
      <Canvas
        shadows
        camera={{ fov: 51, near: 0.044, far: 180 }}
        dpr={[1, innerWidth > 900 ? 1.6 : 1.25]}
        gl={{ antialias: innerWidth > 750, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.shadowMap.autoUpdate = false;
          gl.shadowMap.type = T.PCFSoftShadowMap;
          gl.toneMapping = T.ACESFilmicToneMapping;
        }}
      >
        <View villa={v} update={update} />
      </Canvas>
      <header>
        <div className="brand">
          <svg
            width="46"
            height="46"
            viewBox="0 0 48 48"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.7"
          >
            <path d="M3 39h42M8 39V21l19-9v27M4 22l28-14M13 39V24l9-4v19M27 18l13 5v16M31 24l5 2v13" />
          </svg>
          <div>
            Villa Sora<small>MODERN TROPICAL</small>
          </div>
        </div>
        <button className="location glass" onClick={() => toggle("rooms")}>
          <MapPin />
          {selected?.[0] ||
            (s.slice ? "Lantai " + (floor + 1) : "Tampak depan")}
          <ChevronDown />
        </button>
        <div className="tools glass">
          {tool("Siang / malam", s.night ? <Moon /> : <Sun />, () =>
            change({ night: !s.night }),
          )}
          {tool("Pengaturan", <SlidersHorizontal />, () => toggle("settings"))}
          {tool("Ambil foto", <Camera />, shot)}
          {tool("Layar penuh", full ? <Minimize /> : <Maximize />, () =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.documentElement.requestFullscreen(),
          )}
        </div>
      </header>
      <aside className="glass">
        {tool(
          "Atap",
          <House />,
          () =>
            change({
              roof: !s.roof,
              slice: false,
              mode: s.mode === 3 ? 0 : s.mode,
            }),
          s.roof && !s.slice,
        )}
        {[1, 0].map((i) => (
          <button
            key={i}
            title={"Lantai " + (i + 1)}
            className={(s.slice || walk) && floor === i ? "active" : ""}
            onClick={() =>
              walk
                ? jump(i ? 7 : 3, i)
                : change({ floor: i, slice: true, mode: 3, roof: false })
            }
          >
            {i + 1}
          </button>
        ))}
        {tool("Semua lantai", <Layers />, () => mode(0), !s.slice && !walk)}
        <hr />
        {tool("Reset kamera", <RotateCcw />, () =>
          change({
            mode: 0,
            slice: false,
            roof: true,
            floor: 0,
            x: 4.42,
            z: 23.46,
            yaw: 0,
            pitch: 0,
          }),
        )}
      </aside>
      <div className="mini glass" onClick={() => toggle("rooms")}>
        <span>
          Denah <Expand size={14} />
        </span>
        {plan()}
        <MapIcon />
      </div>
      <footer>
        {s.mode !== 3 && (
          <div className="hint">
            {walk
              ? "WASD untuk bergerak · Seret untuk melihat"
              : "Seret untuk memutar · Gulir untuk zoom"}
          </div>
        )}
        <nav className="glass">
          {[Orbit, Footprints, PersonStanding, Box].map((Icon, i) => (
            <button
              key={i}
              className={s.mode === i ? "active" : ""}
              onClick={() => mode(i)}
            >
              <Icon />
              {modes[i]}
            </button>
          ))}
        </nav>
      </footer>
      {walk && (
        <>
          <div
            className="stick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              stick(e);
            }}
            onPointerMove={stick}
            onLostPointerCapture={() => {
              s.vx = s.vz = 0;
              update();
            }}
          >
            <i
              style={{
                transform: "translate(" + s.vx * 32 + "px," + s.vz * 32 + "px)",
              }}
            />
          </div>
          <b className="dot" />
        </>
      )}
      {s.near >= 0 && walk && (
        <button className="door glass" onClick={door}>
          <DoorOpen />
          {v.doors[s.near].open ? "Tutup" : "Buka"} pintu · E
        </button>
      )}
      {panel && (
        <div className="veil" onClick={() => set("")}>
          <section className="glass" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <strong>
                {panel === "rooms" ? "Pilih ruang" : "Pengaturan"}
              </strong>
              {tool("Tutup", <X />, () => set(""))}
            </div>
            {panel === "rooms" ? (
              <>
                <div className="row">
                  {[0, 1].map((i) => (
                    <button
                      key={i}
                      className={floor === i ? "active" : ""}
                      onClick={() => {
                        if (walk) jump(i ? 7 : 3, i);
                        else change({ floor: i });
                        set("rooms");
                      }}
                    >
                      Lantai {i + 1}
                    </button>
                  ))}
                </div>
                <article>
                  {plan(true)}
                  <div>
                    {rooms[floor].map(([name], i) => (
                      <button key={i} onClick={() => jump(i)}>
                        {i + 1}. {name}
                      </button>
                    ))}
                  </div>
                </article>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    change({ lights: !s.lights });
                    set("settings");
                  }}
                >
                  <Lightbulb />
                  Lampu {s.lights ? "menyala" : "mati"}
                </button>
                {(
                  [
                    [
                      "Warna kayu",
                      v.oak,
                      ["#d1b491", "#896246", "#fff1c7", "#514139"],
                    ],
                    [
                      "Kain furnitur",
                      v.accent,
                      ["#98a797", "#ad6244", "#415772", "#ecbaaf"],
                    ],
                  ] as const
                ).map(([name, m, colors]) => (
                  <div key={name}>
                    <p>{name}</p>
                    <div className="row">
                      {colors.map((c) => (
                        <button
                          aria-label={name + c}
                          key={c}
                          style={{ background: c }}
                          onClick={() => {
                            m.color.set(c);
                            update();
                          }}
                        >
                          {m.color.getHexString() === c.slice(1) && <Check />}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
root.render(
  <div className="loading">
    Villa Sora<small>MENYIAPKAN VILA 3D</small>
  </div>,
);
make()
  .then((v) => root.render(<App villa={v} />))
  .catch((e) => {
    console.error(e);
    root.render(<p>{String(e)}</p>);
  });
