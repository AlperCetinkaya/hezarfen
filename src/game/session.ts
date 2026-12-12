import { dt, maxStepsPerFrame, windConfig } from '../config/flight'
import { launch, step, type Command, type Flight, type Launch } from '../sim/flight'
import { lerp } from '../sim/math'
import { weather, type Wind } from '../sim/wind'

export type Mode = 'ready' | 'flying' | 'paused' | 'ended'

export class Session {
  mode: Mode = 'ready'
  current: Flight
  previous: Flight
  private remaining = 0

  constructor(
    settings: Launch,
    readonly wind: Wind = weather(windConfig.seed),
  ) {
    this.current = this.previous = launch(settings)
  }

  reset(settings: Launch) {
    this.mode = 'ready'
    this.remaining = 0
    this.current = this.previous = launch(settings)
  }

  start() {
    if (this.mode === 'ready' || this.mode === 'paused') this.mode = 'flying'
  }

  pause() {
    if (this.mode !== 'flying') return
    this.mode = 'paused'
    this.previous = this.current
    this.remaining = 0
  }

  advance(elapsed: number, read: () => Command) {
    if (this.mode !== 'flying') return
    this.remaining = Math.min(this.remaining + elapsed, maxStepsPerFrame * dt)
    while (this.remaining + 1e-12 >= dt) {
      this.remaining = Math.max(0, this.remaining - dt)
      this.previous = this.current
      this.current = step(this.current, read(), this.wind)
      if (this.current.position.y <= 0) {
        // Intersect the swept segment with the flat test field.
        const a = this.previous,
          b = this.current
        const t = a.position.y / (a.position.y - b.position.y)
        this.previous = this.current = {
          ...b,
          position: { ...lerp(a.position, b.position, t), y: 0 },
          velocity: lerp(a.velocity, b.velocity, t),
          time: a.time + dt * t,
        }
        this.mode = 'ended'
        this.remaining = 0
        break
      }
    }
  }

  get fraction() {
    return this.remaining / dt
  }
}
