import { chase, type Orbit } from './chase'
import * as THREE from 'three'
import type { Flight } from '../sim/flight'
import type { Session } from '../game/session'
import { aircraft } from './aircraft'
import { field } from './field'
import { lerp, type Quaternion } from '../sim/math'

// Reflect simulation +Z north to Three's -Z so +X stays screen right.
const rotation = (q: Quaternion) => new THREE.Quaternion(-q.x, -q.y, q.z, q.w)

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(55, 1, 0.02, 1000)
  const updateField = field(scene)
  const dart = aircraft()
  scene.add(dart)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let staticFrame: Flight | undefined
  function resize() {
    staticFrame = undefined
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 800 ? 1.5 : 2))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  window.addEventListener('resize', resize)
  resize()

  let orbit: Orbit | undefined
  const offset = new THREE.Vector3()
  return (session: Session, elapsed: number) => {
    const { previous: a, current: b, fraction: t, mode } = session
    if (mode !== 'flying' && staticFrame === b) return
    staticFrame = mode === 'flying' ? undefined : b
    const p = lerp(a.position, b.position, t)
    dart.position.set(p.x, Math.max(0.065, p.y), -p.z)
    dart.quaternion.copy(rotation(a.orientation)).slerp(rotation(b.orientation), t)

    const ready = mode === 'ready'
    const target = a.heading + (b.heading - a.heading) * t
    orbit = chase(orbit, target, ready, mode === 'paused' ? 0 : elapsed, reduced.matches)
    const { yaw, elevation, distance, lookAhead } = orbit
    offset
      .set(-Math.sin(yaw), Math.tan(elevation), Math.cos(yaw))
      .multiplyScalar(distance * Math.max(1, 1.16 / camera.aspect))
    camera.position.copy(dart.position).add(offset)
    camera.rotation.set(-elevation + lookAhead, -yaw, 0, 'YXZ')
    updateField(camera.position, reduced.matches ? 0 : a.time + (b.time - a.time) * t)
    renderer.render(scene, camera)
  }
}
