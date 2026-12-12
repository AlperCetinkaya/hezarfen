import { Session } from './game/session'
import { telemetry } from './game/telemetry'
import { Keyboard } from './input'
import { createScene } from './render/scene'
import { limits, thermal } from './config/flight'
import type { Launch } from './sim/flight'
import { stallWarning } from './ui/stallWarning'
import { rad } from './sim/math'

const element = (id: string) => document.getElementById(id)!
const input = (id: string) => element(id) as HTMLInputElement
const write = (id: string, value: string) => {
  const node = element(id)
  if (node.textContent !== value) node.textContent = value
}
const decimal = (n: number) => n.toFixed(1).replace('.', ',')
function settings(): Launch {
  return {
    heading: input('heading').valueAsNumber,
    pitch: input('pitch').valueAsNumber,
    power: input('power').valueAsNumber,
  }
}

function run(draw: ReturnType<typeof createScene>) {
  const keyboard = new Keyboard()
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const [min, max] = limits[key]
    input(key).min = String(min)
    input(key).max = String(max)
    input(key).oninput = reset
  }
  const session = new Session(settings())
  let last = performance.now()
  function reset() {
    keyboard.clear()
    const launch = settings()
    session.reset(launch)
    write('bearing', launch.heading + '°')
    write('angle', launch.pitch + '°')
    write('powerValue', '%' + launch.power)
    update()
  }
  function start() {
    if (session.mode !== 'ready' && session.mode !== 'paused') return
    keyboard.clear()
    last = performance.now()
    session.start()
    update()
  }
  function togglePause() {
    keyboard.clear()
    if (session.mode === 'paused') start()
    else session.pause()
    update()
  }
  function update() {
    const { mode, current, wind } = session
    const { flow, altitude, distance, airspeed, climb, grams, alpha } = telemetry(current, wind)
    element('launch').hidden = mode !== 'ready'
    element('flight').hidden = mode === 'ready'
    const bearing = Math.round(Math.atan2(flow.x, flow.z) / rad + 360) % 360
    write('flow', decimal(Math.hypot(flow.x, flow.z)) + ' m/s · ' + bearing + '°')
    if (mode === 'ready') return
    element('pause').hidden = mode === 'ended'
    write('pause', mode === 'paused' ? 'Devam et' : 'Duraklat')
    write('range', decimal(distance) + ' m')
    write('altitude', decimal(altitude) + ' m')
    write('speed', decimal(airspeed) + ' km/sa')
    write('vertical', decimal(climb) + ' m/s')
    write('mass', decimal(grams) + ' g')
    write('alpha', decimal(alpha / rad) + '°')
    let notice = stallWarning(alpha)
    if (mode === 'ended') notice = 'Uçuş bitti'
    else if (mode === 'paused') notice = 'Duraklatıldı'
    else if (!notice && flow.y > thermal.indicatorThreshold)
      notice = 'Termal ↑ ' + decimal(flow.y) + ' m/s'
    write('notice', notice)
  }
  keyboard.listen(togglePause, reset, start)
  element('start').onclick = start
  element('reset').onclick = reset
  element('pause').onclick = togglePause
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && session.mode === 'flying') togglePause()
  })
  reset()
  let nextUpdate = 0
  function frame(now: number) {
    const elapsed = Math.max(0, (now - last) / 1000)
    last = now
    const before = session.mode
    session.advance(elapsed, keyboard.read)
    if (before !== session.mode || (now >= nextUpdate && session.mode === 'flying')) {
      update()
      nextUpdate = now + 70
    }
    draw(session, elapsed)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
const canvas = document.querySelector('canvas')!
if (canvas.getContext('webgl2', { antialias: true })) run(createScene(canvas))
else {
  element('error').hidden = false
  document.querySelector('main')!.hidden = true
  element('wind').hidden = true
}
