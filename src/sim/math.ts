export type Vec = { x: number; y: number; z: number }
export type Quaternion = Vec & { w: number }
export const rad = Math.PI / 180
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export const vec = (x = 0, y = 0, z = 0): Vec => ({ x, y, z })
export const scale = (v: Vec, k: number) => vec(v.x * k, v.y * k, v.z * k)
export const add = (a: Vec, b: Vec) => vec(a.x + b.x, a.y + b.y, a.z + b.z)
export const sub = (a: Vec, b: Vec) => add(a, scale(b, -1))
export const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z
export const length = (v: Vec) => Math.sqrt(dot(v, v))
export const cross = (a: Vec, b: Vec) =>
  vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
export const lerp = (a: Vec, b: Vec, t: number) => add(a, scale(sub(b, a), t))

// Active body-to-world rotation Y(heading) X(-pitch) Z(-bank), scalar last.
export function attitude(heading: number, pitch: number, bank: number): Quaternion {
  const [h, p, b] = [heading / 2, -pitch / 2, -bank / 2]
  const [ch, cp, cb] = [Math.cos(h), Math.cos(p), Math.cos(b)]
  const [sh, sp, sb] = [Math.sin(h), Math.sin(p), Math.sin(b)]
  const x = ch * sp * cb + sh * cp * sb
  const y = sh * cp * cb - ch * sp * sb
  const z = ch * cp * sb - sh * sp * cb
  const w = ch * cp * cb + sh * sp * sb
  const norm = Math.hypot(x, y, z, w)
  return { x: x / norm, y: y / norm, z: z / norm, w: w / norm }
}

export function rotate(q: Quaternion, v: Vec) {
  const t = scale(cross(q, v), 2)
  return add(v, add(scale(t, q.w), cross(q, t)))
}
