import { describe, expect, it } from 'vitest'
import {
  aerodynamics,
  coefficients,
  dt,
  launch,
  neutral,
  plane,
  step,
  type Flight,
} from '../src/sim/flight'
import { attitude, dot, length, rad, sub, vec } from '../src/sim/math'
import { calm, weather } from '../src/sim/wind'
import { Session } from '../src/game/session'
import { telemetry } from '../src/game/telemetry'

const settings = { heading: 0, pitch: 5, power: 55 }
const initial = launch(settings)
function fly(s: Flight, ticks: number, pitch = 0, bank = 0, wind = calm) {
  for (let i = 0; i < ticks; i++) s = step(s, { pitch, bank }, wind)
  return s
}

it('F01 maps compass, angle and power into velocity and resets the clock', () => {
  const s = launch({ heading: 90, pitch: 45, power: 100 })
  expect(s.velocity.x).toBeCloseTo(16 / Math.SQRT2)
  expect(s.velocity.y).toBeCloseTo(16 / Math.SQRT2)
  expect(s.velocity.z).toBeCloseTo(0)
  expect(length(launch({ ...settings, power: 0 }).velocity)).toBeCloseTo(4)
  expect(() => launch({ ...settings, pitch: 46 })).toThrow()
  const session = new Session(settings)
  session.start()
  session.advance(0.024, () => neutral)
  session.reset(settings)
  expect(session.current).toEqual(initial)
  expect(session.fraction).toBe(0)
})

describe('F02 forces', () => {
  it('has no aerodynamic force at zero relative speed', () => {
    expect(aerodynamics(initial.orientation, vec())).toEqual({ alpha: 0, lift: vec(), drag: vec() })
    const result = step(initial, neutral, () => initial.velocity)
    expect(result.velocity.y).toBeCloseTo(initial.velocity.y - plane.gravity * dt, 12)
    expect(result.velocity.z).toBe(initial.velocity.z)
  })
  it('tracks free fall with co-moving air within semi-implicit error', () => {
    let s = { ...initial, velocity: vec() }
    for (let i = 0; i < 120; i++) s = step(s, neutral, () => s.velocity)
    expect(s.velocity.y).toBeCloseTo(-9.81, 10)
    expect(Math.abs(s.position.y - (35 - 9.81 / 2))).toBeLessThan(0.041)
  })
  it('applies perpendicular lift and opposing drag at dynamic pressure', () => {
    const air = vec(0, 0, 4)
    const { alpha, lift, drag } = aerodynamics(attitude(0, 5 * rad, 0), air)
    expect(alpha).toBeCloseTo(5 * rad)
    expect(dot(lift, air)).toBeCloseTo(0)
    expect(lift.y).toBeGreaterThan(0)
    expect(drag.z).toBeCloseTo(-0.5 * 1.225 * 16 * 0.025 * coefficients(alpha).cd, 10)
    expect(aerodynamics(attitude(0, 0, 0), air).drag.z).toBeCloseTo(
      -0.5 * 1.225 * 16 * 0.025 * 0.07,
      10,
    )
  })
})

it('F03 replays tick inputs identically with bounded catch-up', () => {
  function replay(fps: number) {
    const session = new Session(settings)
    session.start()
    let tick = 0
    for (let i = 0; i < fps * 10; i++)
      session.advance(1 / fps, () => ({ pitch: 0, bank: Math.sin(tick++ / 120) * 0.45 }))
    expect(tick).toBe(1200)
    return session.current.position
  }
  for (const fps of [30, 60]) expect(length(sub(replay(fps), replay(120)))).toBeLessThan(1e-6)
  const session = new Session(settings)
  session.start()
  session.advance(1, () => neutral)
  expect(session.current.time).toBeCloseTo(12 * dt)
})

it('F04 stalls with rising drag and recovers when pushed forward', () => {
  expect(coefficients(25 * rad).cl).toBeLessThan(coefficients(plane.stall).cl)
  expect(coefficients(25 * rad).cd).toBeGreaterThan(coefficients(plane.stall).cd)
  const stalled = fly(fly(initial, 240), 360, 1)
  expect(telemetry(stalled, calm).alpha).toBeGreaterThan(plane.stall)
  const recovered = fly(stalled, 120, -1)
  expect(Math.abs(telemetry(recovered, calm).alpha)).toBeLessThan(plane.stall)
  expect(recovered.velocity.z).toBeGreaterThan(stalled.velocity.z)
  expect(fly(recovered, 240).velocity.y).toBeGreaterThan(-1)
})

it('F04 dissipates mechanical energy and keeps unit rotations in still air', () => {
  const energy = (s: Flight) =>
    s.mass * (plane.gravity * s.position.y + dot(s.velocity, s.velocity) / 2)
  for (const power of [0, 55, 100])
    for (const pitch of [-15, 5, 45]) {
      let s = launch({ ...settings, power, pitch })
      for (let i = 0; i < 1200; i++) {
        const next = step(s, neutral, calm)
        if (energy(next) - energy(s) > 1e-10) throw Error('energy gain at ' + i)
        s = next
      }
      const q = s.orientation
      expect(Math.hypot(q.x, q.y, q.z, q.w)).toBeCloseTo(1, 12)
      expect(energy(s)).toBeLessThan(energy(initial))
    }
})

it('F05 gains altitude inside the seeded thermal', () => {
  const wind = weather(42)
  const entry = fly(initial, 480, 0, 0, wind)
  expect(fly(entry, 480, 0, 0, wind).position.y).toBeGreaterThan(entry.position.y + 2)
})

it('F05 tailwind extends ground range and headwind shortens it', () => {
  function range(speed: number) {
    const session = new Session(settings, () => vec(0, 0, speed))
    session.start()
    for (let i = 0; i < 800 && session.mode === 'flying'; i++) session.advance(0.1, () => neutral)
    expect(session.mode).toBe('ended')
    const impact = session.current
    expect(impact.position.y).toBe(0)
    session.advance(0.1, () => neutral)
    expect(session.current).toBe(impact)
    return impact.position.z
  }
  const still = range(0)
  expect(range(1)).toBeGreaterThan(still)
  expect(range(-1)).toBeLessThan(still)
})

it('F06 banks in both directions, turns and returns to trim', () => {
  for (const sign of [-1, 1]) {
    const turn = fly(fly(initial, 240), 90, 0, sign * 0.53)
    expect(sign * turn.velocity.x).toBeGreaterThan(1)
    expect(sign * turn.bank).toBeGreaterThan(0.4)
    expect(fly(turn, 120).bank).toBeCloseTo(0, 2)
  }
})

it('F07 reports air-relative km/h, displacement, mass and vertical speed', () => {
  expect(
    telemetry({ ...initial, position: vec(3, 7, 4), velocity: vec(0, -3, 5) }, () => vec(0, 0, 1)),
  ).toMatchObject({ airspeed: 18, altitude: 7, distance: 5, grams: 5, climb: -3 })
})

it('F06 freezes the exact state, clears fractional time and resumes on the next tick', () => {
  const session = new Session(settings)
  session.start()
  session.advance(1.9 * dt, () => neutral)
  const frozen = session.current
  session.pause()
  session.advance(5, () => neutral)
  expect(session.current).toBe(frozen)
  expect(session.previous).toBe(frozen)
  session.start()
  session.advance(dt * 0.5, () => neutral)
  expect(session.current).toBe(frozen)
  session.advance(dt * 0.5, () => neutral)
  expect(session.current).toEqual(step(frozen, neutral, session.wind))
})

it('F04 stays finite and dissipative under changing pitch and bank', () => {
  let s = launch({ heading: 180, pitch: 45, power: 100 })
  let maximum = -Infinity
  for (let i = 0; i < 2400; i++) {
    const next = step(s, { pitch: Math.cos(i / 130), bank: Math.sin(i / 300) }, calm)
    const delta =
      s.mass *
      (plane.gravity * (next.position.y - s.position.y) +
        (dot(next.velocity, next.velocity) - dot(s.velocity, s.velocity)) / 2)
    maximum = Math.max(maximum, delta)
    s = next
  }
  expect(maximum).toBeLessThan(1e-10)
})
