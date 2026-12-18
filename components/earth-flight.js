import {
  BufferGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Line,
  LineDashedMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Shape,
  Vector3
} from 'three'

function aircraft() {
  // Nose points along local +Y. Dark bevels keep the gold silhouette visible over snow.
  const body = new Shape()
  body.moveTo(0, 1)
  body.quadraticCurveTo(0.13, 0.96, 0.12, 0.35)
  for (const [x, y] of [
    [0.94, -0.15],
    [0.94, -0.31],
    [0.11, -0.05],
    [0.08, -0.65],
    [0.35, -0.88],
    [0.35, -0.98],
    [0, -0.88],
    [-0.35, -0.98],
    [-0.35, -0.88],
    [-0.08, -0.65],
    [-0.11, -0.05],
    [-0.94, -0.31],
    [-0.94, -0.15],
    [-0.12, 0.35]
  ])
    body.lineTo(x, y)
  body.quadraticCurveTo(-0.13, 0.96, 0, 1)
  const geometry = new ExtrudeGeometry(body, {
    depth: 0.075,
    bevelSize: 0.04,
    bevelThickness: 0.05,
    bevelSegments: 2
  })
  return new Mesh(geometry, [
    new MeshBasicMaterial({ color: 0xffdd65 }),
    new MeshBasicMaterial({ color: 0x182b65 })
  ])
}

export function startFlight(globe, origin, destination) {
  const unit = (place) => new Vector3().copy(globe.getCoords(place.lat, place.lng)).normalize()
  const end = unit(destination)
  const start = origin && unit(origin)
  const radius = globe.getGlobeRadius()
  const angle = start ? start.angleTo(end) : 0
  // Close points, first visits and antipodes have no useful unique arc. Fly a short approach.
  const approach = angle < 0.22 || Math.PI - angle < 0.001
  const axis = new Vector3()
  if (approach) {
    const up = Math.abs(end.y) > 0.95 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
    axis.copy(up).projectOnPlane(end).normalize().applyAxisAngle(end, -0.5)
  } else {
    axis.crossVectors(start, end).normalize()
  }
  const arc = approach ? 0.6 : angle
  function location(t) {
    const height = 1.015 + Math.sin(Math.PI * t) * Math.min(0.19, arc * 0.22)
    return end
      .clone()
      .applyAxisAngle(axis, (t - 1) * arc)
      .multiplyScalar(radius * height)
  }

  const layer = new Group()
  const plane = aircraft()
  const segments = 120
  const track = new Line(
    new BufferGeometry().setFromPoints(
      Array.from({ length: segments + 1 }, (_, i) => location(i / segments))
    ),
    new LineDashedMaterial({
      color: new Color(0xffffff),
      dashSize: 2,
      gapSize: 1.4,
      transparent: true
    })
  )
  track.computeLineDistances()
  const pulse = new Mesh(
    new RingGeometry(0.88, 1, 48),
    new MeshBasicMaterial({ color: 0xffdb46, transparent: true, side: DoubleSide })
  )
  pulse.position.copy(location(1))
  pulse.lookAt(end.clone().multiplyScalar(radius * 2))
  layer.add(plane, track, pulse)
  const scene = globe.scene()
  scene.add(layer)
  const canvas = globe.renderer().domElement
  canvas.dataset.flight = 'active'
  const started = performance.now()
  let frame
  function dispose() {
    cancelAnimationFrame(frame)
    if (!layer.parent) return
    scene.remove(layer)
    delete canvas.dataset.flight
    for (const object of layer.children) {
      object.geometry.dispose()
      for (const material of [object.material].flat()) material.dispose()
    }
  }
  function draw(now) {
    const elapsed = now - started
    if (elapsed >= 2300) return dispose()
    const progress = Math.min(1, elapsed / 1750)
    const t = progress * (2 - progress)
    const fade = Math.max(0, (elapsed - 1750) / 550)
    const normal = location(t).normalize()
    const tangent = new Vector3().crossVectors(axis, normal)
    plane.position.copy(location(t))
    plane.quaternion.setFromRotationMatrix(
      new Matrix4().makeBasis(axis.clone().negate(), tangent, normal)
    )
    const camera = globe.camera()
    const units =
      (2 * plane.position.distanceTo(camera.position) * Math.tan((camera.fov * Math.PI) / 360)) /
      Math.max(1, canvas.clientHeight)
    plane.scale.setScalar(Math.min(11, units * 14) * (1 - fade))
    track.geometry.setDrawRange(0, Math.floor(segments * t) + 1)
    track.material.opacity = 1 - fade
    pulse.visible = progress === 1
    pulse.scale.setScalar(units * (7 + 18 * fade))
    pulse.material.opacity = 1 - fade
    frame = requestAnimationFrame(draw)
  }
  draw(started)
  return dispose
}
