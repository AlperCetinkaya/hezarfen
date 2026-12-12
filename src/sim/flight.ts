import { dt, launchConfig, limits, plane, stabilization } from '../config/flight'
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

type Origin = Readonly<Pick<Vec, 'x' | 'z'>>
export type Launch = Record<keyof typeof limits, number> & { origin?: Origin }
export type Command = { pitch: number; bank: number }
export const neutral: Command = { pitch: 0, bank: 0 }
export interface Flight {
  readonly origin: Origin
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

export function launch(settings: Launch, height: number = launchConfig.height): Flight {
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const value = settings[key]
    if (!Number.isFinite(value) || value !== clamp(value, limits[key][0], limits[key][1]))
      throw new RangeError(key)
  }
  const heading = settings.heading * rad
  const pitch = settings.pitch * rad
  const orientation = attitude(heading, pitch, 0)
  const { x, z } = settings.origin ?? { x: 0, z: 0 }
  if (![x, height, z].every(Number.isFinite)) throw new RangeError('Invalid launch position')
  const { minSpeed, maxSpeed } = launchConfig
  const speed = minSpeed + ((maxSpeed - minSpeed) * settings.power) / limits.power[1]
  return {
    origin: { x, z },
    position: vec(x, height, z),
    velocity: rotate(orientation, vec(0, 0, speed)),
    orientation,
    heading,
    pitch,
    bank: 0,
    rates: vec(),
    mass: plane.mass,
    time: 0,
  }
}

export function stallExcess(alpha: number) {
  return Math.max(0, Math.abs(alpha) - plane.stall)
}

export function coefficients(alpha: number) {
  const angle = Math.abs(alpha)
  // Cubic Hermite curve with the specified slope at zero and a flat stall peak.
  const u = Math.min(1, angle / plane.stall)
  const slope = (plane.slope * plane.stall) / plane.maxLift
  const peak = u * (slope + u * (3 - 2 * slope + u * (slope - 2)))
  const excess = stallExcess(alpha)
  const retained = 1 / (1 + (excess / plane.stallHalfWidth) ** 2)
  const cl = Math.sign(alpha) * plane.maxLift * peak * retained
  const cd = plane.baseDrag + plane.induced * cl * cl + plane.stallDrag * (1 - retained)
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
  const {
    pitch: pitchControl,
    yaw,
    roll,
    trim,
    pitchTravel,
    maxBank,
    minTurnSpeed,
    rateGain,
  } = stabilization
  const pitchTarget = trim + clamp(input.pitch, -1, 1) * pitchTravel
  const bankTarget = clamp(input.bank, -1, 1) * maxBank
  const trackError = Math.atan2(air.x, air.z) - s.heading
  const turn = (plane.gravity * Math.tan(s.bank)) / Math.max(minTurnSpeed, length(air))
  function approach(rate: number, target: number, axis: { maxRate: number; acceleration: number }) {
    const bounded = clamp(target, -axis.maxRate, axis.maxRate)
    return (
      rate + clamp((bounded - rate) * rateGain, -axis.acceleration, axis.acceleration) * seconds
    )
  }
  const rates = vec(
    approach(s.rates.x, pitchControl.gain * (pitchTarget - s.pitch), pitchControl),
    approach(s.rates.y, turn + yaw.gain * Math.sin(trackError), yaw),
    approach(s.rates.z, roll.gain * (bankTarget - s.bank), roll),
  )
  const pitch = s.pitch + rates.x * seconds
  const heading = s.heading + rates.y * seconds
  const bank = clamp(s.bank + rates.z * seconds, -maxBank, maxBank)
  return { rates, pitch, heading, bank, orientation: attitude(heading, pitch, bank) }
}

export function step(s: Flight, input: Command, wind: Wind, seconds: number = dt): Flight {
  const air = sub(s.velocity, wind(s.position, s.time))
  const { lift, drag } = aerodynamics(s.orientation, air)
  const acceleration = add(scale(add(lift, drag), 1 / s.mass), vec(0, -plane.gravity, 0))
  const velocity = add(s.velocity, scale(acceleration, seconds))
  return {
    ...steer(s, input, air, seconds),
    origin: s.origin,
    mass: s.mass,
    time: s.time + seconds,
    velocity,
    position: add(s.position, scale(velocity, seconds)),
  }
}
