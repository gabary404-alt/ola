import { id } from './material.ts'
import { clamp } from './skin.ts'
import type { Focus } from '../anatomy.ts'
import type { Surface } from './renderer.ts'

export type Star = { zone: Focus; step: number; x: number; y: number }
export function starPositions(image: Surface, marks: Map<Focus, number>, w: number, h: number): Star[] {
  const { width, height, ids } = image
  // Project points from the visible skin so a back marker disappears when the
  // torso turns, instead of floating in front of the chest.
  const groups = new Map<number, number[]>()
  for (const z of marks.keys()) groups.set(id[z], [])
  for (let k = 0; k < ids.length; k += 3) {
    const value = ids[k]
    if (!value || (value === id.Neck && k < width * height * 0.163)) continue
    groups.get(value)?.push(k)
  }
  const result: Star[] = []
  for (const [zone, step] of marks) {
    const points = groups.get(id[zone])!
    if (points.length < 10) continue
    let cx = 0,
      cy = 0
    const s = step % 2 === 0 ? 1 : -1
    for (const k of points) {
      cx += k % width
      cy += Math.floor(k / width)
    }
    cx = cx / points.length + s * 0.022 * height
    cy /= points.length
    let min = Infinity,
      x = 0,
      y = 0
    for (const k of points) {
      const u = k % width,
        v = Math.floor(k / width),
        d = (u - cx) ** 2 + (v - cy) ** 2
      if (d < min) {
        x = u
        y = v
        min = d
      }
    }
    result.push({ zone, step, x: (x / width) * w, y: (y / height) * h })
  }
  return result.slice(-9)
}

export function starPaths(points: Star[], w: number, h: number) {
  return points.slice(1).map((end, index) => {
    const start = points[index]
    const mid = clamp(
      (start.x + end.x) / 2 + (index % 2 ? -1 : 1) * Math.min(115, Math.abs(end.y - start.y) * 0.42 + 30),
      18,
      w - 18,
    )
    const top = clamp((start.y + end.y) / 2 - 20, 10, h - 10)
    return 'M' + start.x + ' ' + start.y + 'Q' + mid + ' ' + top + ' ' + end.x + ' ' + end.y
  })
}
