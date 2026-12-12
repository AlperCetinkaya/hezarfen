import * as THREE from 'three'

// Original folded dart. Local nose points down render -Z.
export function aircraft() {
  const group = new THREE.Group()
  const paper = new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 1,
  })
  const positions: number[] = [],
    colors: number[] = []
  const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  function face(color: string, ...vertices: THREE.Vector3[]) {
    const tint = new THREE.Color(color)
    for (const v of vertices) {
      positions.push(v.x, v.y, v.z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  const nose = point(0, 0, -0.215)
  const keel = point(0, -0.06, 0.118)
  for (const side of [-1, 1]) {
    const root = point(0.012 * side, 0, 0.118)
    const fold = point(0.063 * side, 0.009, 0.14)
    const tip = point(0.19 * side, 0.049, 0.169)
    face('#dac6a5', nose, root, keel)
    face('#ffefd1', nose, fold, root)
    const strip = (start: number, end: number, color: string) => {
      const a = nose.clone().lerp(fold, start),
        b = nose.clone().lerp(tip, start)
      const c = nose.clone().lerp(tip, end),
        d = nose.clone().lerp(fold, end)
      face(color, a, b, c)
      if (start > 0) face(color, a, c, d)
    }
    strip(0, 0.72, '#fff9e7')
    strip(0.72, 0.735, '#c89a3d')
    strip(0.735, 0.76, '#fff9e7')
    strip(0.76, 0.88, '#b63a32')
    strip(0.88, 1, '#fff9e7')
    const mark = (t: number, u: number) =>
      nose
        .clone()
        .lerp(fold.clone().lerp(tip, u), t)
        .add(point(0, 0.0004, 0))
    for (const u of [0.24, 0.5, 0.76]) {
      const a = mark(0.82, u - 0.09),
        b = mark(0.78, u),
        c = mark(0.82, u + 0.09),
        d = mark(0.86, u)
      face('#ffecc9', a, b, c)
      face('#ffecc9', a, c, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  group.add(new THREE.Mesh(geometry, paper))
  return group
}
