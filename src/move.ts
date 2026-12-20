import { H } from "./scene";
import { MathUtils } from "three";
// The two flights share a landing at one third of the floor height.
export function advance(
  s: { x: number; z: number; floor: number },
  dx: number,
  dz: number,
  free: (x: number, z: number, floor: number) => boolean,
) {
  const onStair = (x: number, z: number) =>
    x < 2.93 && z > 9.64 && z < 14 && (x <= 1.61 || z >= 12.76);
  function allow(x: number, z: number) {
    const was = onStair(s.x, s.z),
      next = onStair(x, z);
    if (next) {
      if (!was && !(s.floor === 1 ? s.z <= 9.64 : s.x >= 2.93)) return false;
      return x > 0.58 && z < 13.75 && (x < 1.43 || z > 12.99);
    }
    if (was && !(s.floor === 1 ? z <= 9.64 : x >= 2.93)) return false;
    return free(x, z, s.floor);
  }
  if (allow(s.x + dx, s.z)) s.x += dx;
  if (allow(s.x, s.z + dz)) s.z += dz;
  if (!onStair(s.x, s.z)) return s.floor * H;
  const rise =
    MathUtils.clamp((2.93 - s.x) / 1.32, 0, 1) +
    2 * MathUtils.clamp((12.76 - s.z) / 3.12, 0, 1);
  s.floor = +(rise > 1.5);
  return (H * rise) / 3;
}
