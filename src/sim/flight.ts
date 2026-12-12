import {
  add,
  attitude,
  clamp,
  cross,
  dot,
  length,
  rad,
  rotate,
  scale,
  sub,
  vec,
  type Quaternion,
  type Vec,
} from './math'
import type { Wind } from './wind'

export const dt = 1 / 120
export const plane = {
  mass: 0.005,
  area: 0.025,
  rho: 1.225,
  gravity: 9.81,
  slope: 4,
  maxLift: 1,
  stall: 15 * rad,
  baseDrag: 0.07,
  induced: 0.12,
  trim: -9 * rad,
  maxBank: 55 * rad,
  maxTurnRate: 2.6,
} as const
export const limits = {
  heading: [0, 360],
  pitch: [-15, 45],
  power: [0, 100],
} as const
export type Launch = Record<keyof typeof limits, number>
export type Command = { pitch: number; bank: number }
export const neutral: Command = { pitch: 0, bank: 0 }
export interface Flight {
  position: Vec
  velocity: Vec
  orientation: Quaternion
  heading: number
  pitch: number
  bank: number
  rates: Vec
  mass: number
  time: number
}

export function launch(settings: Launch, height = 35): Flight {
  for (const key of Object.keys(limits) as (keyof Launch)[]) {
    const value = settings[key]
    if (!Number.isFinite(value) || value !== clamp(value, limits[key][0], limits[key][1]))
      throw new RangeError(key)
  }
  const heading = settings.heading * rad
  const pitch = settings.pitch * rad
  const orientation = attitude(heading, pitch, 0)
  return {
    position: vec(0, height, 0),
    velocity: rotate(orientation, vec(0, 0, 4 + 0.12 * settings.power)),
    orientation,
    heading,
    pitch,
    bank: 0,
    rates: vec(),
    mass: plane.mass,
    time: 0,
  }
}

export function coefficients(alpha: number) {
  const angle = Math.abs(alpha)
  // Cubic Hermite curve with the specified slope at zero and a flat stall peak.
  const u = Math.min(1, angle / plane.stall)
  const slope = (plane.slope * plane.stall) / plane.maxLift
  const peak = u * (slope + u * (3 - 2 * slope + u * (slope - 2)))
  const excess = Math.max(0, angle - plane.stall)
  const retained = 1 / (1 + (excess / (14 * rad)) ** 2)
  const cl = Math.sign(alpha) * plane.maxLift * peak * retained
  const cd = plane.baseDrag + plane.induced * cl * cl + 0.95 * (1 - retained)
  return { cl, cd }
}

export function aerodynamics(orientation: Quaternion, air: Vec) {
  const speed = length(air)
  if (speed < 1e-8) return { alpha: 0, lift: vec(), drag: vec() }
  const forward = rotate(orientation, vec(0, 0, 1))
  const up = rotate(orientation, vec(0, 1, 0))
  const normal = cross(air, rotate(orientation, vec(1, 0, 0)))
  const spanFlow = length(normal)
  const alpha = spanFlow < 1e-8 ? 0 : Math.atan2(-dot(air, up), dot(air, forward))
  const { cl, cd } = coefficients(alpha)
  const qS = 0.5 * plane.rho * speed ** 2 * plane.area
  return {
    alpha,
    lift: scale(normal, (qS * cl) / Math.max(spanFlow, 1e-8)),
    drag: scale(air, (-qS * cd) / speed),
  }
}

// Damped angular servos. Commands never steer the velocity vector directly.
function steer(s: Flight, input: Command, air: Vec, seconds: number) {
  const pitchTarget = plane.trim + clamp(input.pitch, -1, 1) * 42 * rad
  const bankTarget = clamp(input.bank, -1, 1) * plane.maxBank
  const trackError = Math.atan2(air.x, air.z) - s.heading
  const turn = (plane.gravity * Math.tan(s.bank)) / Math.max(2, length(air))
  const targetYaw = clamp(turn + 4 * Math.sin(trackError), -plane.maxTurnRate, plane.maxTurnRate)
  const approach = (rate: number, target: number, acceleration: number) =>
    rate + clamp((target - rate) * 14, -acceleration, acceleration) * seconds
  const rates = vec(
    approach(s.rates.x, clamp(6 * (pitchTarget - s.pitch), -2, 2), 12),
    approach(s.rates.y, targetYaw, 18),
    approach(s.rates.z, clamp(8 * (bankTarget - s.bank), -3, 3), 24),
  )
  const pitch = s.pitch + rates.x * seconds
  const heading = s.heading + rates.y * seconds
  const bank = clamp(s.bank + rates.z * seconds, -plane.maxBank, plane.maxBank)
  return { rates, pitch, heading, bank, orientation: attitude(heading, pitch, bank) }
}

export function step(s: Flight, input: Command, wind: Wind, seconds = dt): Flight {
  const air = sub(s.velocity, wind(s.position, s.time))
  const { lift, drag } = aerodynamics(s.orientation, air)
  const acceleration = add(scale(add(lift, drag), 1 / s.mass), vec(0, -plane.gravity, 0))
  const velocity = add(s.velocity, scale(acceleration, seconds))
  return {
    ...steer(s, input, air, seconds),
    mass: s.mass,
    time: s.time + seconds,
    velocity,
    position: add(s.position, scale(velocity, seconds)),
  }
}
