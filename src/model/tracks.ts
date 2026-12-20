import { vec, type Athlete, type V } from './skin.ts'
import { origin } from './camera.ts'
import { pauseMoves, pose } from './poses.ts'
import { project, type Camera } from './renderer.ts'
import type { Stage } from './rig.ts'

// Each path follows the part doing the visible travelling. For a squat it is
// the hips, for a curl the weight, for a finger spread the little fingertip.
function anchors(a: Athlete, i: number, stage: Stage): V[] {
  const at = (bone: string) => a.bones[bone].p.clone()
  const pair = (key: string) => [at(key + '_r'), at(key + '_l')]
  const center = (key: string) => [at(key + '_l').lerp(at(key + '_r'), 0.5)]
  if ([0, 1, 8, 10, 53].includes(i)) return center('upperarm')
  if (i === 40) return [at('spine_03')]
  if ([12, 13, 21, 24, 43].includes(i)) return [at('pelvis')]
  if ([11, 41].includes(i)) return pair('calf')
  if ([15, 16, 23, 26, 42, 46, 51].includes(i)) return pair('foot')
  if (i === 19 || i === 38) return [...pair('hand'), ...pair('foot')]
  if (i === 27) return [at('head').add(vec(0, 9, 11).applyQuaternion(a.bones.head.q))]
  if (i === 28) return [at('head').add(vec(0, 14, 3).applyQuaternion(a.bones.head.q))]
  if (i === 29) return pair('upperarm')
  if (i === 30 || i === 48) return pair('lowerarm')
  if (i === 34) return pair('thumb_03')
  if (i === 35 || i === 36) return pair('middle_03')
  if (i === 54) return pair('pinky_03')
  if (i === 44 || i === 45)
    return ['ball_r', 'ball_l'].map((name) => at(name).add(vec(0, 0, 7).applyQuaternion(a.bones[name].q)))
  if (stage.weights.length) return stage.weights.map((w) => w.center.clone())
  return pair('hand')
}

const samples = 48
export function trackPoints(a: Athlete, i: number) {
  const result: V[][] = []
  if (pauseMoves.includes(i)) return result
  for (let n = 0; n <= samples; n++) {
    const t = n / samples
    const stage = pose(a, i, t, false)
    const fixed = origin(a, i, stage, t)
    anchors(a, i, stage).forEach((p, k) => {
      const track = (result[k] ??= [])
      track.push(p.sub(fixed))
    })
  }
  return result
}

export type TraceLine = { points: number[][]; dot: number[] }
export function projectTracks(tracks: V[][], view: Camera, w: number, h: number, t: number) {
  const camera = { ...view, center: vec() }
  const lines: TraceLine[] = []
  const turn = Math.min(samples - 1, Math.floor(t * samples))
  for (const path of tracks) {
    const points = path.map((p) => project(p.x, p.y, p.z, camera, w, h))
    const f = t * samples - turn
    const dot = points[turn].map((v, k) => v + (points[turn + 1][k] - v) * f)
    if (!points.some(([x, y]) => x >= 0 && y >= 0 && x < w && y < h)) continue
    // If one hand covers the other, show a single trace on the nearer hand.
    const duplicate = lines.findIndex((line) =>
      line.points.every(
        ([x, y], n) => Math.hypot(x - points[n][0], y - points[n][1]) < Math.min(w, h) * 0.033,
      ),
    )
    if (duplicate < 0) lines.push({ points, dot })
    else if (lines[duplicate].dot[2] < dot[2]) lines[duplicate] = { points, dot }
  }
  return lines
}

export function drawTracks(c: CanvasRenderingContext2D, lines: TraceLine[], ratio: number) {
  const d = Math.max(1, Math.min(2.4, ratio))
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const {
    points,
    dot: [u, v],
  } of lines) {
    const trail = new Path2D()
    trail.moveTo(points[0][0], points[0][1])
    for (const [x, y] of points.slice(1)) trail.lineTo(x, y)
    c.strokeStyle = 'rgba(39,26,88,.55)'
    c.lineWidth = d * 4.1
    c.stroke(trail)
    c.strokeStyle = '#b9ffeb'
    c.lineWidth = d * 2.6
    c.stroke(trail)
    c.strokeStyle = '#057e7f'
    c.lineWidth = d * 1.6
    c.setLineDash([1.1 * d, 5.6 * d])
    c.stroke(trail)
    c.setLineDash([])
    c.beginPath()
    c.arc(u, v, d * 5.5, 0, Math.PI * 2)
    c.fillStyle = '#112547'
    c.fill()
    c.strokeStyle = '#fff'
    c.lineWidth = 1.65 * d
    c.stroke()
    c.beginPath()
    c.arc(u, v, d * 3, 0, Math.PI * 2)
    c.fillStyle = '#55ffcb'
    c.fill()
  }
  c.restore()
}
