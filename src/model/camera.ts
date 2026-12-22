import { smooth, vec, Athlete, type Base, type V } from './skin.ts'
import { backAreas, sideAreas, type Coach, type Focus, type Look } from '../anatomy.ts'
import { classify, id } from './material.ts'
import type { Stage } from './rig.ts'
import type { Camera } from './renderer.ts'
import { floorMoves, pose } from './poses.ts'

export const guideLook = { frame: 94, definition: 77, build: 24, accent: 0 }
// Add volume perpendicular to the upper-arm and forearm bones in the
// rest pose. Joint centres and the length of the reach stay unchanged.
function sculptEcho(a: Athlete) {
  const p = a.rest
  for (const side of ['_l', '_r']) {
    const shoulder = a.joints['upperarm' + side],
      elbow = a.joints['lowerarm' + side],
      hand = a.joints['hand' + side]
    for (const [start, end, volume] of [
      [shoulder, elbow, 0.245],
      [elbow, hand, 0.164],
    ] as const) {
      const axis = end.clone().sub(start),
        len = axis.length()
      axis.normalize()
      for (let k = 0; k < p.length; k += 3) {
        const x = p[k] - start.x,
          y = p[k + 1] - start.y,
          z = p[k + 2] - start.z
        const u = (axis.x * x + axis.y * y + axis.z * z) / len
        if (u < -0.19 || u > 1) continue
        const dx = x - u * len * axis.x,
          dy = y - u * len * axis.y,
          dz = z - u * len * axis.z
        const r = Math.hypot(dx, dy, dz)
        if (r > 10.8) continue
        const sleeve = smooth((10.8 - r) / 3.9) * smooth((u + 0.19) / 0.31) * smooth((1 - u) / 0.34)
        const gain = volume * sleeve * (0.78 + 0.22 * Math.cos((u - 0.36) * 6))
        p[k] += dx * gain
        p[k + 1] += dy * gain
        p[k + 2] += dz * gain
      }
    }
  }
}
export function makeCoach(base: Base, coach: Coach = 'Kai', personal?: Look) {
  if (coach === 'Kai' && !personal) {
    const a = new Athlete(base, guideLook)
    sculptEcho(a)
    return a
  }
  const a = new Athlete(base, personal || { frame: 12, definition: 72, build: 17, accent: 0 })
  if (!personal || (!personal.human && personal.fit)) sculptEcho(a)
  // Shape the garment in the bind pose so folds stay attached through motion.
  if (personal?.fit === 'Drift') {
    const ref = base.reference
    for (let j = 0; j < base.count * 3; j += 3) {
      const y = ref[j + 1]
      if (y <= 16 || y >= 87) continue
      const side = ref[j] > 0 ? '_l' : '_r'
      const knee = a.joints['calf' + side],
        end = a.joints[(a.rest[j + 1] > knee.y ? 'thigh' : 'foot') + side]
      const center = knee.clone().lerp(end, (a.rest[j + 1] - knee.y) / (end.y - knee.y))
      const dx = a.rest[j] - center.x,
        dz = a.rest[j + 2] - center.z
      const angle = Math.atan2(dx, dz)
      const flare = smooth((y - 16) / 10) * smooth((87 - y) / 46)
      const folds = 0.38 * Math.cos(7 * angle + y * 0.06) + 0.22 * Math.cos(y * 0.78 + 3 * angle)
      const amount = (flare * (3.25 + folds)) / Math.max(2, Math.hypot(dx, dz))
      a.rest[j] += dx * amount * (dx * ref[j] < 0 ? 0.48 : 1)
      a.rest[j + 2] += dz * amount
    }
  }
  // Normalize limb lengths for the common contact points on the mat.
  const scale = 50.4 / (a.len('upperarm_l', 'lowerarm_l') + a.len('lowerarm_l', 'hand_l'))
  for (let k = 0; k < a.rest.length; k++) a.rest[k] *= scale
  for (const point of Object.values(a.joints)) point.multiplyScalar(scale)
  a.height *= scale
  a.reset()
  return a
}
export function mainAngle(i: number): [number, number] {
  if (i === 4) return [0, 0.015]
  if ([32, 48, 49].includes(i)) return [1.32, 1.08]
  if ([19, 23, 38, 11].includes(i)) return [1.18, 0.36]
  if (floorMoves.includes(i)) return [1.37, 0.19]
  if ([15, 16, 17, 26, 44].includes(i)) return [2.22, 0.28]
  if ([3, 4, 5, 27, 28, 29, 36, 39, 42, 43, 50, 52, 54].includes(i)) return [-0.19, 0.07]
  if ([30, 31].includes(i)) return [2.7, 0.26]
  if ([6, 7, 34, 35, 47].includes(i)) return [-0.79, 0.24]
  if ([18, 37, 45, 46, 51].includes(i)) return [1.12, 0.33]
  if ([24, 25, 53].includes(i)) return [1.27, 0.1]
  return [0.83, 0.14]
}
export function muscleAngle(i: number, focus: Focus): [number, number] {
  const rear = backAreas.includes(focus)
  const side = sideAreas.includes(focus)
  if (i === 2 && focus === 'Upper chest') return [2.67, 1.08]
  if (i === 31 && focus === 'Rear delts') return [2.32, 0.93]
  if (i === 37) return [1.8, 0.32]
  if (focus === 'Elbows') return [1.67, 0.05]
  if ([19, 20, 23, 32, 48, 49].includes(i)) return [1.05, rear ? 1.01 : 0.35]
  if ([21, 22].includes(i)) return [1.47, -0.15]
  if ([0, 1, 8, 9, 11, 40].includes(i)) return [1.08, rear ? 0.63 : -0.42]
  if ([2, 10, 38].includes(i)) return [-1.17, rear ? 0.2 : 0.82]
  if (i === 46) return [1.77, 0.22]
  if (rear) return [2.55, 0.27]
  if (side) return [1.13, 0.08]
  return [-0.47, 0.1]
}
// Keep the ground and the supporting limb fixed instead of recentering on the moving pose.
export function origin(a: Athlete, i: number, stage: Stage, t: number) {
  const at = (key: string) => a.bones[key].p
  const side = t < 0.5 ? '_r' : '_l'
  let point = at('foot_l').clone().lerp(at('foot_r'), 0.5)
  if ([0, 8, 9, 11, 40].includes(i))
    point = at('ball' + (i === 11 ? side : '_l'))
      .clone()
      .setX(0)
  if (i === 1) point = at('calf_l').clone().setX(0)
  if ([19, 23, 32, 49, 20, 48, 45, 46, 51, 37].includes(i)) point = at('pelvis').clone()
  if ([2, 10, 21, 22, 38].includes(i)) point = at('upperarm_l').clone().setX(0)
  if ([13, 26, 41, 42].includes(i))
    point = at('foot' + side)
      .clone()
      .setX(0)
  if ([15, 16, 17].includes(i)) point = at('ball_l').clone().setX(0)
  return point.setY(stage.floor)
}
type Sample = { points: Float32Array; weights: V[]; origin: V; regions: Uint8Array }
export function guideBounds(a: Athlete, i: number) {
  const regions = new Uint8Array(a.base.count),
    ref = a.base.reference
  for (let k = 0; k < regions.length; k++) {
    const j = k * 3
    if (ref[j + 1] < 150) regions[k] = classify(ref[j], ref[j + 1], ref[j + 2])
  }
  return [0, 0.25, 0.5, 0.75].map((t) => {
    const stage = pose(a, i, t)
    return {
      points: a.positions.slice(),
      weights: stage.weights.map((w) => w.center),
      origin: origin(a, i, stage, t),
      regions,
    }
  })
}
export function guideView(
  samples: Sample[],
  i: number,
  aspect: number,
  yaw: number,
  pitch: number,
  close = true,
  trace?: Focus,
): Camera {
  const ca = Math.cos(yaw),
    sa = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch)
  let x0 = 1e5,
    y0 = 1e5,
    x1 = -1e5,
    y1 = -1e5
  const add = (x: number, y: number, z: number, d: number) => {
    const u = x * ca + z * sa,
      v = y * cp - (z * ca - x * sa) * sp
    x0 = Math.min(x0, u - d)
    x1 = Math.max(x1, u + d)
    y0 = Math.min(y0, v - d)
    y1 = Math.max(y1, v + d)
  }
  const neck = close && [27, 28, 29].includes(i)
  const arms = close && [3, 5, 6, 7, 30, 33, 34, 35, 36, 47, 50, 52, 54].includes(i)
  const legs = close && [15, 16, 17, 26, 44, 45, 46, 51].includes(i)
  const lo = neck ? 123 : arms ? ([34, 35, 36, 54, 52].includes(i) ? 95 : 68) : -100
  const hi = legs ? (i === 26 ? 98 : 67) : 400
  const region = close && trace ? id[trace] : 0
  for (const { points: p, origin: o, weights, regions } of samples) {
    for (let j = 0; j < p.length; j += 3) {
      const y = p[j + 1] - o.y
      if (region ? regions[j / 3] !== region : y < lo || y > hi) continue
      add(p[j] - o.x, y, p[j + 2] - o.z, 0)
    }
    if (!region) for (const w of weights) if (w.y - o.y < hi + 11) add(w.x - o.x, w.y - o.y, w.z - o.z, 11)
  }
  if (region) {
    if (trace === 'Neck') {
      y1 += 11
      y0 += 3
    }
    const height = Math.max(54, (x1 - x0 + 30) / aspect, y1 - y0 + 36) * 1.13
    return { yaw, pitch, center: vec(), height, dx: -(x0 + x1) / 2, dy: -(y0 + y1) / 2 }
  }
  const height = Math.max((x1 - x0) / aspect, y1 - y0) * 1.15
  return {
    yaw,
    pitch,
    center: vec(),
    height,
    dx: -(x0 + x1) / 2,
    dy: -(y0 + y1) / 2 - (neck || arms ? height * 0.036 : 0),
  }
}
