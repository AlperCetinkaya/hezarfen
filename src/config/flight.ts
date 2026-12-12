import { rad } from '../sim/math'

export const dt = 1 / 120
export const maxStepsPerFrame = 12

export const limits = {
  heading: [0, 360],
  pitch: [-15, 45],
  power: [0, 100],
} as const
export const launchConfig = { height: 35, minSpeed: 4, maxSpeed: 16 } as const

export const plane = {
  mass: 0.005,
  area: 0.025,
  rho: 1.225,
  gravity: 9.81,
  slope: 4,
  maxLift: 1,
  stall: 15 * rad,
  stallHalfWidth: 14 * rad,
  stallDrag: 0.95,
  baseDrag: 0.07,
  induced: 0.12,
} as const

// Angles in radians, rates in rad/s, acceleration limits in rad/s².
export const stabilization = {
  trim: -9 * rad,
  pitchTravel: 42 * rad,
  maxBank: 55 * rad,
  minTurnSpeed: 2,
  rateGain: 14,
  pitch: { gain: 6, maxRate: 2, acceleration: 12 },
  yaw: { gain: 4, maxRate: 2.6, acceleration: 18 },
  roll: { gain: 8, maxRate: 3, acceleration: 24 },
} as const

export const keyboardSensitivity = { pitch: 1, bank: 0.53 } as const
export const windConfig = {
  seed: 42,
  crosswind: 0.16,
  angularFrequency: 0.6,
  tailwind: 0.55,
} as const

export const thermal = {
  x: 0,
  z: 24,
  radius: 6,
  strength: 2.1,
  fadeStart: 30,
  ceiling: 50,
  indicatorThreshold: 0.5,
} as const
