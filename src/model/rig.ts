import { Matrix4, Quaternion } from 'three'
import {
  Athlete,
  around,
  clamp,
  delta,
  rad,
  rx,
  ry,
  rz,
  sides,
  suffix,
  transform,
  vec,
  type V,
} from './skin.ts'

export const up = vec(0, 1),
  down = vec(0, -1),
  front = vec(0, 0, 1)
export function align(from: V, normal: V, to: V, newNormal: V) {
  const basis = (v: V, ref: V) => {
    const y = v.clone().normalize(),
      z = vec().crossVectors(ref, y)
    if (z.lengthSq() < 1e-8) z.crossVectors(vec(1), y)
    z.normalize()
    return new Matrix4().makeBasis(vec().crossVectors(y, z), y, z)
  }
  return new Quaternion().setFromRotationMatrix(
    basis(to, newNormal).multiply(basis(from, normal).transpose()),
  )
}

// Two-bone inverse kinematics. The pole chooses a natural knee/elbow bend.
export function solve(start: V, end: V, pole: V, l1: number, l2: number) {
  const dir = delta(end, start)
  const len = clamp(dir.length(), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.03)
  dir.normalize()
  const along = (l1 * l1 - l2 * l2 + len * len) / (2 * len)
  const bend = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize()
  const first = dir
    .clone()
    .multiplyScalar(along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, l1 * l1 - along * along)))
  const second = dir.multiplyScalar(len).sub(first)
  return [first, second]
}
export type Grip = { dir?: V; palm?: V; curl?: number; spread?: number; dumbbell?: boolean; bar?: V }
export type Weight = { center: V; axis: V }
export type Stage = { weights: Weight[]; floor: number; wall?: number; seat?: V; focus?: V }
export class Rig {
  a: Athlete
  stage: Stage = { weights: [], floor: 0 }
  shoulder = new Quaternion()
  constructor(a: Athlete) {
    this.a = a
  }
  torso(angle = 0, base = angle, lean = 0, turn = 0, headTilt = 0, nod = 0, shrug = 0, protract = 0) {
    const a = this.a
    const orient = (f: number) => rz(lean * f).multiply(rx(base + (angle - base) * f))
    const top = orient(1)
    this.shoulder = top
    a.set('pelvis', 'Root', orient(0))
    a.set('spine_01', 'pelvis', orient(0.3))
    a.set('spine_02', 'spine_01', orient(0.65))
    a.set('spine_03', 'spine_02', top)
    a.set(
      'neck_01',
      'spine_03',
      top
        .clone()
        .multiply(ry(turn * 0.42))
        .multiply(rz(headTilt * 0.45))
        .multiply(rx(nod * 0.45)),
    )
    a.set('head', 'neck_01', top.clone().multiply(ry(turn)).multiply(rz(headTilt)).multiply(rx(nod)))
    for (const s of sides) {
      const f = suffix(s)
      a.set(
        'clavicle' + f,
        'spine_03',
        top
          .clone()
          .multiply(ry(-s * protract))
          .multiply(rz(s * shrug)),
      )
    }
  }
  shoulderAt(s: number) {
    const f = suffix(s)
    return this.a.next('clavicle' + f, 'upperarm' + f)
  }
  hip(s: number) {
    return this.a.next('pelvis', 'thigh' + suffix(s))
  }
  reach(s: number, end: V, pole: V, grip: Grip = {}) {
    const { a } = this,
      f = suffix(s)
    const [u, v] = solve(
      this.shoulderAt(s),
      end,
      pole,
      a.len('upperarm' + f, 'lowerarm' + f),
      a.len('lowerarm' + f, 'hand' + f),
    )
    this.arm(s, u, v, grip)
  }
  arm(s: number, u: V, v: V, grip: Grip = {}) {
    const { a } = this,
      f = suffix(s)
    const upper = 'upperarm' + f,
      lower = 'lowerarm' + f,
      hand = 'hand' + f
    const localU = u.clone().applyQuaternion(this.shoulder.clone().invert())
    // Solve the upper arm in the torso frame to avoid a flip when lying down.
    const neutral = delta(a.joints[lower], a.joints[upper]).normalize()
    const swing = new Quaternion().setFromUnitVectors(neutral, localU.normalize())
    a.set(upper, 'clavicle' + f, this.shoulder.clone().multiply(swing))
    const pointing = grip.dir ?? v
    let palm = grip.palm ?? vec(-s, 0, 0)
    if (Math.abs(palm.clone().normalize().dot(pointing.clone().normalize())) > 0.98) palm = front
    const acrossHand = delta(a.joints['pinky_01' + f], a.joints['index_01' + f])
    const neutralPalm = acrossHand
      .cross(delta(a.joints['middle_01' + f], a.joints[hand]))
      .multiplyScalar(s)
      .normalize()
    // Carry the palm normal to the forearm. Using the bent wrist normal
    // directly makes a planted hand flip when the elbow passes above it.
    const wristBend = new Quaternion().setFromUnitVectors(pointing.clone().normalize(), v.clone().normalize())
    const fore = align(
      delta(a.joints[hand], a.joints[lower]),
      neutralPalm,
      v,
      palm.clone().applyQuaternion(wristBend),
    )
    a.set(lower, upper, fore)
    const q = align(delta(a.joints['middle_02' + f], a.joints[hand]), neutralPalm, pointing, palm)
    const wrist = a.set(hand, lower, q)
    const curling = grip.curl ?? (grip.dumbbell ? 1 : 0.12)
    const across = vec().crossVectors(pointing, palm).normalize()
    const names = ['index', 'middle', 'ring', 'pinky']
    for (let k = 0; k < 4; k++) {
      let parent = hand
      const spread = around(palm, (grip.spread ?? 0) * (k - 1.5) * s * 12)
      for (let j = 1; j <= 3; j++) {
        const bone = names[k] + '_0' + j + f
        a.set(
          bone,
          parent,
          around(across, curling * [0, 66, 148, 191][j])
            .multiply(spread)
            .multiply(q),
        )
        parent = bone
      }
    }
    for (let j = 1; j <= 3; j++) {
      a.set(
        'thumb_0' + j + f,
        j === 1 ? hand : 'thumb_0' + (j - 1) + f,
        around(pointing, s * (-32 + 30 * curling))
          .multiply(around(across, 16 * j * curling))
          .multiply(q),
      )
    }
    if (grip.dumbbell) {
      const center = wrist.p
        .clone()
        .addScaledVector(pointing.clone().normalize(), 8)
        .addScaledVector(palm.clone().normalize(), 3)
      this.stage.weights.push({ center, axis: grip.bar?.clone().normalize() ?? across })
    }
  }
  leg(s: number, u: V, v: V, angle = 0, toe = angle, turn = 0) {
    const { a } = this,
      f = suffix(s)
    a.aim('thigh' + f, 'calf' + f, 'pelvis', u)
    a.aim('calf' + f, 'foot' + f, 'thigh' + f, v)
    a.set('foot' + f, 'calf' + f, ry(s * turn).multiply(rx(angle)))
    a.set('ball' + f, 'foot' + f, ry(s * turn).multiply(rx(toe)))
  }
  step(s: number, ankle: V, pole: V, angle = 0, toe = angle, turn = 0) {
    const f = suffix(s),
      { a } = this
    const [u, v] = solve(
      this.hip(s),
      ankle,
      pole,
      a.len('thigh' + f, 'calf' + f),
      a.len('calf' + f, 'foot' + f),
    )
    this.leg(s, u, v, angle, toe, turn)
  }
  neutralLegs() {
    for (const s of sides) this.leg(s, vec(0.047 * s, -1, 0.026), vec(0.04 * s, -1, -0.026), 0, 0, 4)
  }
  neutralArms(open = false) {
    for (const s of sides) {
      this.arm(s, vec((open ? 0.265 : 0.12) * s, -1, -0.025), vec((open ? 0.25 : 0.075) * s, -1, 0.13), {
        palm: vec(-s, 0, open ? 0.5 : 0),
        curl: open ? 0.02 : 0.18,
      })
    }
  }
  anchor(bone: string, offset: number) {
    this.stage.floor = this.a.bones[bone].p.y - offset
  }
}
export function ready(a: Athlete) {
  a.reset()
  const rig = new Rig(a)
  rig.torso()
  rig.neutralLegs()
  rig.neutralArms(true)
  rig.anchor('foot_l', 7)
  a.skin()
  // Soft relief for the panels on the atlas suit. Shape follows the rest
  // coordinates so seams stay in place across all frame and build settings.
  const p = a.positions,
    c = a.base.reference
  for (let j = 0; j < p.length; j += 3) {
    const x = Math.abs(c[j]),
      y = c[j + 1],
      z = c[j + 2]
    const mound = (u: number, v: number) => Math.max(0, 1 - u * u - v * v) ** 2
    const front = clamp((z - 4) * 0.36)
    let d = 0
    if (y > 94 && y < 145 && x < 20) {
      d += 2.35 * mound((x - 8.3) / 11.1, (y - 132 - 0.13 * x) / 9.3)
      for (let k = 0; k < 4; k++) d += 2.35 * mound((x - 3.8) / 5.7, (y - 121.8 + 6.6 * k + 0.05 * x) / 5.34)
      d += 1.25 * mound((x - 11.8 + 0.12 * (114 - y)) / 4.3, (y - 114) / 12)
      p[j + 2] += a.tone * (front * d - 2.23 * clamp(-z * 0.4) * mound((x - 9) / 8, (y - 128) / 14))
      p[j] *= 1 + a.tone * 0.09 * mound((x - 11) / 12, (y - 132) / 14)
    }
    if (y > 54 && y < 86) p[j + 2] += a.tone * front * 1.4 * mound((x - 12) / 9, (y - 71) / 18)
    if (x > 18 && y > 89 && y < 146) {
      const swelling = mound((x - 24) / 10, (y - 133) / 14) + 0.74 * mound((x - 30) / 9, (y - 125) / 8)
      p[j + 2] += (z - 1.6) * swelling * a.tone * 0.24
      p[j] += Math.sign(c[j]) * swelling * a.tone * 1.95
    }
  }
  return rig.stage
}
export const direction = (degrees: number, x = 0) => vec(x, -Math.cos(degrees * rad), Math.sin(degrees * rad))
export const out = (degrees: number, s: number, z = 0) =>
  vec(s * Math.sin(degrees * rad), -Math.cos(degrees * rad), z)
export const local = (r: Rig, x: number, y: number, z: number) => transform(r.shoulder, x, y, z)
