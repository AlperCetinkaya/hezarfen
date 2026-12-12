import { aerodynamics, type Flight } from '../sim/flight'
import { length, sub } from '../sim/math'
import type { Wind } from '../sim/wind'

export function telemetry(state: Flight, wind: Wind) {
  const { origin, position, velocity, orientation, mass, time } = state
  const flow = wind(position, time)
  const air = sub(velocity, flow)
  return {
    distance: Math.hypot(position.x - origin.x, position.z - origin.z),
    altitude: position.y,
    airspeed: length(air) * 3.6,
    climb: velocity.y,
    grams: mass * 1000,
    flow,
    alpha: aerodynamics(orientation, air).alpha,
  }
}
