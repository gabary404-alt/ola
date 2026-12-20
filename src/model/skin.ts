import { Quaternion, Vector3 } from 'three'
import { defaultLook, type Look } from '../anatomy.ts'

export const vec = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export type V = Vector3
export const rad = Math.PI / 180
export const rx = (a: number) => new Quaternion().setFromAxisAngle(vec(1), a * rad)
export const ry = (a: number) => new Quaternion().setFromAxisAngle(vec(0, 1), a * rad)
export const rz = (a: number) => new Quaternion().setFromAxisAngle(vec(0, 0, 1), a * rad)
export const around = (v: V, a: number) => new Quaternion().setFromAxisAngle(v.clone().normalize(), a * rad)
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const sides = [-1, 1] as const
export const suffix = (s: number) => (s > 0 ? '_l' : '_r')
export const transform = (q: Quaternion, x: number, y: number, z: number) => vec(x, y, z).applyQuaternion(q)
export const delta = (to: V, from: V) => to.clone().sub(from)
export type Base = {
  count: number
  bones: string[]
  index: Uint16Array
  weights: Uint8Array
  shapes: Int16Array[]
  reference: Float32Array
  ids: Record<string, number>
}

export function parseBase(buffer: ArrayBuffer): Base {
  const end = new Uint8Array(buffer).indexOf(10)
  if (end < 0 || end > 4000) throw Error('Missing athlete model')
  const { count, bones, indices } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 0, end))) as {
    count: number
    bones: string[]
    indices: number
  }
  const index = new Uint16Array(buffer, end + 4, indices)
  const weights = new Uint8Array(buffer, end + 4 + index.byteLength, count * 8)
  const offset = weights.byteOffset + weights.byteLength
  const n = (count + bones.length) * 3
  const shapes = Array.from({ length: 6 }, (_, i) => new Int16Array(buffer, offset + 2 * i * n, n))
  const reference = new Float32Array(n)
  for (let i = 0; i < n; i++)
    reference[i] = (shapes[3][i] + 0.68 * shapes[4][i]) * 0.01 + (i % 3 === 1 ? 82 : 0)
  return {
    count,
    bones,
    index,
    weights,
    shapes,
    reference,
    ids: Object.fromEntries(bones.map((v, k) => [v, k])),
  }
}

let pending: Promise<Base> | undefined
export function loadBase() {
  return (pending ??= fetch('/ola-athlete.bin')
    .then((r) => r.arrayBuffer())
    .then(parseBase)
    .catch((e) => {
      pending = undefined
      throw e
    }))
}
type Transform = { q: Quaternion; p: V }

export class Athlete {
  base: Base
  rest: Float32Array
  joints: Record<string, V> = {}
  bones: Record<string, Transform> = {}
  private palette: Float32Array
  positions: Float32Array
  height: number
  tone: number
  constructor(base: Base, look: Look = defaultLook) {
    this.base = base
    const rest = new Float32Array(base.shapes[0].length)
    const [a, b, c, d, e, f] = base.shapes
    let lo = Infinity,
      hi = -Infinity
    const tone = look.definition * 0.011,
      bulk = look.build * 0.011,
      form = look.frame * 0.01
    this.tone = tone * (1 - 0.5 * bulk)
    for (let i = 0; i < rest.length; i++) {
      rest[i] = mix(a[i] + b[i] * tone + c[i] * bulk, d[i] + e[i] * tone + f[i] * bulk, form) * 0.01
      if (i % 3 === 1 && i < base.count * 3) {
        lo = Math.min(lo, rest[i])
        hi = Math.max(hi, rest[i])
      }
    }
    for (let i = 1; i < rest.length; i += 3) rest[i] -= lo
    this.height = hi - lo
    this.rest = rest
    this.positions = new Float32Array(base.count * 3)
    this.palette = new Float32Array(base.bones.length * 8)
    base.bones.forEach((name, k) => {
      const p = vec().fromArray(rest, (base.count + k) * 3)
      this.joints[name] = p
      this.bones[name] = { q: new Quaternion(), p: p.clone() }
    })
  }
  reset() {
    for (const name of this.base.bones) {
      this.bones[name].p.copy(this.joints[name])
      this.bones[name].q.identity()
    }
  }
  point(name: string, p: V) {
    const bone = this.bones[name]
    return delta(p, this.joints[name]).applyQuaternion(bone.q).add(bone.p)
  }
  // Connect the pivot to its transformed parent, then apply an absolute orientation.
  set(name: string, parent: string, q?: Quaternion) {
    const b = this.bones[name]
    b.p.copy(this.point(parent, this.joints[name]))
    b.q.copy(q ?? this.bones[parent].q)
    return b
  }
  aim(name: string, tip: string, parent: string, dir: V, twist = 0) {
    const old = delta(this.joints[tip], this.joints[name]).normalize()
    const q = new Quaternion().setFromUnitVectors(old, dir.clone().normalize())
    if (twist) q.premultiply(around(dir, twist))
    return this.set(name, parent, q)
  }
  next(name: string, tip: string) {
    return this.point(name, this.joints[tip])
  }
  len(a: string, b: string) {
    return this.joints[a].distanceTo(this.joints[b])
  }
  // Dual-quaternion skinning keeps volume at the elbows, shoulders and knees.
  skin() {
    const { base, palette, positions, rest } = this
    for (let i = 0; i < base.bones.length; i++) {
      const name = base.bones[i],
        b = this.bones[name],
        j = i * 8
      const { x, y, z, w } = b.q
      const t = b.p.clone().sub(this.joints[name].clone().applyQuaternion(b.q))
      palette[j] = x
      palette[j + 1] = y
      palette[j + 2] = z
      palette[j + 3] = w
      palette[j + 4] = t.x * w + t.y * z - t.z * y
      palette[j + 5] = -t.x * z + t.y * w + t.z * x
      palette[j + 6] = t.x * y - t.y * x + t.z * w
      palette[j + 7] = -t.x * x - t.y * y - t.z * z
    }
    const weights = base.weights
    for (let i = 0, v = 0; i < base.count; i++, v += 3) {
      const start = i * 8
      let x = 0,
        y = 0,
        z = 0,
        w = 0,
        dx = 0,
        dy = 0,
        dz = 0,
        dw = 0
      for (let j = 0; j < 4; j++) {
        let weight = weights[start + 4 + j]
        if (!weight) break
        const off = weights[start + j] * 8
        if (j && x * palette[off] + y * palette[off + 1] + z * palette[off + 2] + w * palette[off + 3] < 0)
          weight = -weight
        x += weight * palette[off]
        y += weight * palette[off + 1]
        z += weight * palette[off + 2]
        w += weight * palette[off + 3]
        dx += weight * palette[off + 4]
        dy += weight * palette[off + 5]
        dz += weight * palette[off + 6]
        dw += weight * palette[off + 7]
      }
      const norm = 1 / (x * x + y * y + z * z + w * w)
      const a = rest[v],
        b = rest[v + 1],
        c = rest[v + 2]
      const u = 2 * (y * c - z * b),
        h = 2 * (z * a - x * c),
        r = 2 * (x * b - y * a)
      positions[v] = a + norm * (w * u + y * r - z * h + w * dx - dw * x + y * dz - z * dy)
      positions[v + 1] = b + norm * (w * h + z * u - x * r + w * dy - dw * y + z * dx - x * dz)
      positions[v + 2] = c + norm * (w * r + x * h - y * u + w * dz - dw * z + x * dy - y * dx)
    }
    return positions
  }
}
