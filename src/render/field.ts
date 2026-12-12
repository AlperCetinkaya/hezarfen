import * as THREE from 'three'
import { thermal } from '../config/flight'

export function field(scene: THREE.Scene) {
  scene.fog = new THREE.FogExp2(0xffedcd, 0.003)
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(850, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
      varying vec3 direction;
      void main(){
        direction = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 direction;
      void main(){
        vec3 ray = normalize(direction);
        float d = distance(ray, normalize(vec3(.32,.112,-1.)));
        vec3 sky = mix(vec3(1.,.84,.57),vec3(.13,.59,.78), smoothstep(-.06,.26,ray.y));
        sky += vec3(.5,.32,.15)*exp(-d*7.);
        gl_FragColor = vec4(mix(sky,vec3(1.,.97,.76),1.-smoothstep(.044,.046,d)),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )

  scene.add(new THREE.HemisphereLight(0xfff8ea, 0xd4e8ee, 1.85))
  const sun = new THREE.DirectionalLight(0xffedd0, 1.65)
  sun.position.set(-4, 6, -3)
  scene.add(sun)

  // Flat collision surface with broad tonal variation for motion cues.
  const field = new THREE.PlaneGeometry(1400, 1400, 100, 100).rotateX(-Math.PI / 2).toNonIndexed()
  const colors: number[] = []
  for (let i = 0; i < field.attributes.position.count; i += 3) {
    const c = new THREE.Color(0x5eaa89).lerp(
      new THREE.Color(0xb7c579),
      0.45 + 0.14 * Math.sin(0.64 * i) + 0.14 * Math.sin(i * 0.023),
    )
    for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b)
  }
  field.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  scene.add(new THREE.Mesh(field, new THREE.MeshBasicMaterial({ vertexColors: true })))
  const grid = new THREE.GridHelper(600, 120, 0xfff9d5, 0xfff9d5)
  grid.position.y = 0.008
  grid.material.transparent = true
  grid.material.opacity = 0.23
  scene.add(grid)

  // Decorative distant silhouettes follow the camera and never enter the flight area.
  const horizon = new THREE.Group()
  horizon.add(sky)
  scene.add(horizon)
  for (const [layer, tint] of [0x507ab0, 0x367f94, 0x438881].entries()) {
    const geometry = new THREE.CylinderGeometry(330, 330, 1, 100, 1, true)
    const points = geometry.attributes.position
    for (let i = 0; i <= 100; i++) {
      const a = (i / 100) * Math.PI * 2
      const height =
        -3 -
        7 * layer +
        8 * Math.sin(5 * a + layer) +
        6 * Math.cos(13 * a - layer) +
        4 * Math.sin(29 * a + layer)
      points.setY(i, height)
      points.setY(i + 101, -120)
    }
    geometry.scale(1 - layer * 0.16, 1, 1 - layer * 0.16)
    horizon.add(
      new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: tint, side: THREE.BackSide })),
    )
  }
  const clouds = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ color: 0xfffdf6, flatShading: true }),
    60,
  )
  const transform = new THREE.Object3D()
  for (let i = 0; i < 60; i++) {
    const angle = (Math.floor(i / 5) * Math.PI) / 6 + 0.16
    const size = 3 + 2 * Math.cos(i * 2.8)
    transform.position.set(
      150 * Math.sin(angle) + ((i % 5) - 2) * 5,
      20 + 8 * Math.sin(angle * 4),
      150 * Math.cos(angle) + ((i % 5) - 2) * 2,
    )
    transform.scale.set(size * 2, size, size * 1.5)
    transform.updateMatrix()
    clouds.setMatrixAt(i, transform.matrix)
  }
  horizon.add(clouds)

  const column = new THREE.Group()
  column.position.set(thermal.x, 0, -thermal.z)
  scene.add(column)
  const material = new THREE.LineBasicMaterial({
    color: 0xfff0a8,
    transparent: true,
    opacity: 0.76,
  })
  const streaks = 16
  for (let i = 0; i < streaks; i++) {
    const path = Array.from({ length: 24 }, (_, j) => {
      const theta = i * 2.4 + j * 0.045
      const r = thermal.radius * (0.55 + 0.2 * Math.sin(i))
      const height = ((i + j / 36) * thermal.ceiling) / streaks
      return new THREE.Vector3(r * Math.cos(theta), height, r * Math.sin(theta))
    })
    column.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(path), material))
  }
  return (position: THREE.Vector3, time: number) => {
    horizon.position.copy(position)
    column.rotation.y = time * 0.65
  }
}
