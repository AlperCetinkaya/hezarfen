// Heading is continuous across north. Smooth orbit angles without adding positional lag.
export type Orbit = { yaw: number; elevation: number; distance: number; lookAhead: number }

export function chase(
  previous: Orbit | undefined,
  heading: number,
  ready: boolean,
  elapsed: number,
  reduced: boolean,
): Orbit {
  const target = ready
    ? { yaw: heading + 0.52, elevation: 0.29, distance: 0.65, lookAhead: -0.018 }
    : { yaw: heading, elevation: 0.375, distance: 1.03, lookAhead: 0.1 }
  if (!previous || ready || reduced) return target
  const k = 1 - Math.exp(-10 * elapsed)
  return {
    yaw: previous.yaw + (target.yaw - previous.yaw) * k,
    elevation: previous.elevation + (target.elevation - previous.elevation) * k,
    distance: previous.distance + (target.distance - previous.distance) * k,
    lookAhead: previous.lookAhead + (target.lookAhead - previous.lookAhead) * k,
  }
}
