import { vec, type Vec } from './math'

export type Wind = (position: Vec, seconds: number) => Vec
export const calm: Wind = () => vec()
export const thermal = { x: 0, z: 24, radius: 6, strength: 2.1 }

export function weather(seed: number): Wind {
  const phase = ((Math.imul(seed, 2654435761) >>> 0) / 2 ** 32) * Math.PI * 2
  return ({ x, z }, t) => {
    const r2 = ((x - thermal.x) ** 2 + (z - thermal.z) ** 2) / thermal.radius ** 2
    return vec(0.16 * Math.sin(phase + t * 0.6), thermal.strength * Math.exp(-r2), 0.55)
  }
}
