import { H } from "./scene";
import { MathUtils } from "three";
export function advance(
  s: { x: number; z: number; floor: number },
  dx: number,
  dz: number,
  free: (x: number, z: number, f: number) => boolean,
) {
  const stair = (x: number, z: number) => x < 2.04 && z > 9.92 && z < 14.15;
  function allow(x: number, z: number) {
    if (stair(x, z)) return !(s.z >= 14.15 && !s.floor) && x > 0.58 && x < 1.8;
    if (stair(s.x, s.z) && x >= 2.04) return false;
    return free(x, z, s.floor);
  }
  if (allow(s.x + dx, s.z)) s.x += dx;
  if (allow(s.x, s.z + dz)) s.z += dz;
  const stairs = stair(s.x, s.z);
  let h = stairs ? H * MathUtils.clamp((s.z - 9.95) / 4.14, 0, 1) : s.floor * H;
  if (stairs && +(h > H / 2) !== s.floor) {
    s.floor = +(h > H / 2);
  }
  return h;
}
