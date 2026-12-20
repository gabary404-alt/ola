import { areas, backAreas, sideAreas, type Look, type Focus } from '../anatomy.ts'
import { Athlete, clamp, vec, type V, type Base } from './skin.ts'
import { ready } from './rig.ts'
import { classify, id } from './material.ts'
import type { Surface } from './renderer.ts'

export const frontPins: Focus[] = [
  'Neck',
  'Chest',
  'Forearms',
  'Quads',
  'Front delts',
  'Core',
  'Hands',
  'Shins',
]
export const rearPins: Focus[] = [
  'Upper traps',
  'Lats',
  'Glutes',
  'Calves',
  'Mid back',
  'Lower back',
  'Triceps',
  'Hamstrings',
]
export const sidePins: Focus[] = [
  'Neck',
  'Serratus',
  'Outer hips',
  'Knees',
  'Side delts',
  'Elbows',
  'Hands',
  'Ankles',
]

export function facing(z: Focus) {
  if (z === 'Inner thighs') return -0.23
  if (z === 'Rear delts') return 2.45
  if (z === 'Rotator cuff') return Math.PI - 0.22
  return backAreas.includes(z) ? Math.PI : sideAreas.includes(z) ? 1.01 : 0
}

export type Orbit = { yaw: number; pitch: number; zoom: number; dx: number; dy: number; pivot?: Focus }
export const straight = (yaw = 0): Orbit => ({ yaw, pitch: 0, zoom: 1, dx: 0, dy: 0 })
export function assemble(base: Base, look: Look) {
  const athlete = new Athlete(base, look),
    stage = ready(athlete)
  const ref = base.reference,
    p = athlete.positions
  const coordinates = areas.map(() => ({ v: vec(), n: 0 }))
  // Aim at the visible side of bilateral muscles and ignore helmet vertices.
  for (let j = 0; j < p.length; j += 3) {
    if (ref[j] > 0 || ref[j + 1] > 150) continue
    const idx = classify(ref[j], ref[j + 1], ref[j + 2]) - 1
    const entry = coordinates[idx]
    entry.v.add(vec(p[j], p[j + 1], p[j + 2]))
    entry.n++
  }
  const centers = Object.fromEntries(
    coordinates.map(({ v, n }, i) => {
      v.multiplyScalar(1 / Math.max(1, n))
      if (Math.abs(v.x) < 11) v.x = 0
      return [areas[i], v]
    }),
  ) as Record<Focus, V>
  return { athlete, stage, centers }
}
export function cameraFor(model: ReturnType<typeof assemble>, orbit: Orbit, aspect: number) {
  const { athlete, centers } = model
  const { yaw, pitch, zoom, dx, dy, pivot } = orbit
  const center = pivot ? centers[pivot] : vec(0, athlete.height * 0.5, 2)
  const height = Math.max(athlete.height * 1.065, 106 / aspect) / zoom
  return { yaw, pitch, center, height, dx, dy }
}

export function zoomAt(o: Orbit, factor: number, span: number, u = 0, v = 0): Orbit {
  const zoom = clamp(o.zoom * factor, 1, 6)
  const change = span * (1 - o.zoom / zoom)
  if (zoom === 1) return { ...straight(o.yaw), pitch: o.pitch }
  return { ...o, zoom, dx: clamp(o.dx - u * change, -85, 85), dy: clamp(o.dy - v * change, -135, 135) }
}
export function pick(surface: Surface, u: number, v: number, tolerance = 0) {
  const { ids, width: w, height: h } = surface
  const x = Math.floor(u * w),
    y = Math.floor(v * h)
  if (x < 0 || y < 0 || x >= w || y >= h) return
  const i = ids[y * w + x]
  if (i) return areas[i - 1]
  let best = 0,
    dist = tolerance ** 2 + 1
  for (let b = Math.max(0, y - tolerance); b < Math.min(h, y + 1 + tolerance); b++)
    for (let a = Math.max(0, x - tolerance); a < Math.min(w, x + 1 + tolerance); a++) {
      const idx = ids[b * w + a],
        d = (b - y) ** 2 + (a - x) ** 2
      if (idx && d < dist) {
        best = idx
        dist = d
      }
    }
  if (best) return areas[best - 1]
}

export type Pin = { zone: Focus; x: number; y: number; top: number; right: boolean }
// Labels follow visible pixels. Never point through an occluding arm to a hidden area.
export function markers(surface: Surface, orbit: Orbit, selected: Focus, w: number, h: number) {
  if (Math.abs(orbit.pitch) > 0.53 || orbit.zoom > 1.17 || orbit.pivot) return []
  const cos = Math.cos(orbit.yaw)
  const names = [...(Math.abs(cos) < 0.58 ? sidePins : cos < 0 ? rearPins : frontPins)]
  if (!names.includes(selected)) names.push(selected)
  const wanted = new Set(names.map((z) => id[z]))
  const { width, height, ids } = surface
  const groups = Array.from({ length: areas.length + 1 }, () => [[] as number[], [] as number[]])
  for (let j = 0; j < ids.length; j += 2) {
    const k = ids[j]
    if (!k || !wanted.has(k)) continue
    const x = j % width,
      y = (j - x) / width
    if (k === id.Neck && y < height * (0.165 - 0.024 * Math.abs(orbit.pitch))) continue
    groups[k][x < width / 2 ? 0 : 1].push(j)
  }
  const pins: Pin[] = []
  names.forEach((zone, k) => {
    const choices = groups[id[zone]]
    const r = k >= 4 && k < 8 ? 1 : k === 8 ? (choices[0].length > choices[1].length ? 0 : 1) : 0
    const points = choices[r].length >= 32 ? choices[r] : choices[1 - r]
    if (points.length < Math.max(8, height * 0.022)) return
    let cx = 0,
      cy = 0
    for (const j of points) {
      cx += j % width
      cy += Math.floor(j / width)
    }
    cx /= points.length
    cy /= points.length
    let dist = Infinity,
      ix = 0,
      iy = 0
    for (const j of points) {
      const x = j % width,
        y = Math.floor(j / width),
        d = (x - cx) ** 2 + (y - cy) ** 2
      if (d < dist) {
        dist = d
        ix = x
        iy = y
      }
    }
    const x = (ix / width) * w,
      y = (iy / height) * h
    pins.push({ zone, x, y, right: !!r, top: y })
  })
  const result: Pin[] = []
  for (const right of [false, true]) {
    const side = pins.filter((pin) => pin.right === right)
    const space = w < 450 ? 42 : 52
    if (side.length > 4) {
      const target = side.find((x) => x.zone === selected)!
      const near = side
        .filter((x) => x !== target)
        .sort((a, b) => Math.abs(a.y - target.y) - Math.abs(b.y - target.y))[0]
      side.splice(side.indexOf(near), 1)
    }
    side.sort((a, b) => a.y - b.y)
    let last = w < 450 ? 20 : 32
    for (const pin of side) {
      pin.top = Math.max(last, pin.y)
      last = pin.top + space
    }
    last = h - 16
    for (const pin of side.reverse()) {
      pin.top = Math.min(pin.top, last)
      last = pin.top - space
    }
    result.push(...side)
  }
  return result
}
