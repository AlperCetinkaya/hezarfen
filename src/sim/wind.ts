import { thermal, windConfig } from '../config/flight'
import { clamp, vec, type Vec } from './math'

export type Wind = (position: Vec, seconds: number) => Vec
export const calm: Wind = () => vec()

export function weather(seed: number): Wind {
  const phase = ((Math.imul(seed, 2654435761) >>> 0) / 2 ** 32) * Math.PI * 2
  const { crosswind, angularFrequency, tailwind } = windConfig
  const { x, z, radius, strength, fadeStart, ceiling } = thermal
  if (ceiling <= fadeStart || radius <= 0) throw new RangeError('Invalid thermal dimensions')
  return (position, t) => {
    const r2 = ((position.x - x) ** 2 + (position.z - z) ** 2) / radius ** 2
    // Inverse smoothstep gives zero slope at both ends of the fade.
    const u = clamp((position.y - fadeStart) / (ceiling - fadeStart), 0, 1)
    const updraft = strength * Math.exp(-r2) * (1 - u * u * (3 - 2 * u))
    return vec(crosswind * Math.sin(phase + t * angularFrequency), updraft, tailwind)
  }
}
