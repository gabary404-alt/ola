import { BoxGeometry, CylinderGeometry, Quaternion, SphereGeometry, type BufferGeometry } from 'three'
import { areas, focusColor, skinColors, type Focus, type Look } from '../anatomy.ts'
import { Athlete, clamp, vec, type V } from './skin.ts'
import { outfit, atlasFabric, classify, id, kit, panelShade, personalKit } from './material.ts'
import type { Stage } from './rig.ts'
export type Camera = { yaw: number; pitch: number; center: V; height: number; dx?: number; dy?: number }
export type Layers = {
  // The offline portrait renderer shades the same skinned mesh at film resolution.
  portrait?: {
    look: number
    shade: (
      data: Uint8ClampedArray,
      index: number,
      x: number,
      y: number,
      z: number,
      nx: number,
      ny: number,
      nz: number,
      material?: number,
    ) => void
  }
  scene?: Look['scene']
  scanner?: boolean
  selected?: Focus
  week?: Set<Focus>
  accent?: number
  coach?: boolean
  nova?: boolean
  trace?: Focus
  hair?: Look['hair']
  journey?: 'session' | 'record'
  planning?: boolean
  personal?: Look
}
export type Surface = { width: number; height: number; rgba: Uint8ClampedArray; ids: Uint8Array }
const visor = new SphereGeometry(1, 64, 40)
// Shape a continuous, tapered jaw and a smooth brow for the Echo shell.
const shell = visor.attributes.position
for (let k = 0; k < shell.count; k++) {
  const y = shell.getY(k),
    jaw = Math.max(0, -y)
  shell.setXYZ(
    k,
    shell.getX(k) * (1 - 0.23 * jaw ** 1.65),
    y - 0.12 * jaw * jaw,
    shell.getZ(k) * (1 - 0.15 * jaw * jaw) + 0.295 * jaw ** 2,
  )
}
visor.computeVertexNormals()
const visorTint = 0x111428
const sphere = new SphereGeometry(1, 16, 12),
  block = new BoxGeometry(1, 1, 1),
  cylinder = new CylinderGeometry(1, 1, 1, 18)
const up = vec(0, 1)
const num = (c: string) => parseInt(c.slice(1), 16)
const palette = focusColor.map(num)
const complexions = skinColors.map(num)
export const project = (x: number, y: number, z: number, view: Camera, w: number, h: number) => {
  const s = h / view.height,
    ca = Math.cos(view.yaw),
    sa = Math.sin(view.yaw),
    cp = Math.cos(view.pitch),
    sp = Math.sin(view.pitch)
  const a = x - view.center.x,
    b = y - view.center.y,
    c = z - view.center.z,
    d = c * ca - a * sa
  return [
    w / 2 + s * (a * ca + c * sa + (view.dx || 0)),
    h / 2 - s * (b * cp - d * sp + (view.dy || 0)),
    s * (b * sp + d * cp),
  ]
}
const normalCache = new WeakMap<Athlete, Float32Array>()
// Compute smooth, area-weighted normals from the deformed triangles. The model
// can be viewed completely from below, above, behind or inside a close crop.
function normals(a: Athlete) {
  const p = a.positions,
    idx = a.base.index
  const values = normalCache.get(a) ?? new Float32Array(p.length)
  normalCache.set(a, values)
  values.fill(0)
  for (let i = 0; i < idx.length; i += 3) {
    const u = idx[i] * 3,
      v = idx[i + 1] * 3,
      w = idx[i + 2] * 3
    const x = p[v] - p[u],
      y = p[v + 1] - p[u + 1],
      z = p[v + 2] - p[u + 2],
      x2 = p[w] - p[u],
      y2 = p[w + 1] - p[u + 1],
      z2 = p[w + 2] - p[u + 2]
    const nx = y * z2 - z * y2,
      ny = z * x2 - x * z2,
      nz = x * y2 - y * x2
    values[u] += nx
    values[u + 1] += ny
    values[u + 2] += nz
    values[v] += nx
    values[v + 1] += ny
    values[v + 2] += nz
    values[w] += nx
    values[w + 1] += ny
    values[w + 2] += nz
  }
  for (let i = 0; i < values.length; i += 3) {
    const n = 1 / Math.sqrt(values[i] ** 2 + values[i + 1] ** 2 + values[i + 2] ** 2 + 1e-14)
    values[i] *= n
    values[i + 1] *= n
    values[i + 2] *= n
  }
  return values
}
export function render(
  a: Athlete,
  stage: Stage,
  view: Camera,
  w: number,
  h: number,
  style: Layers = {},
  quick = false,
): Surface {
  const selected = style.selected ? areas.indexOf(style.selected) + 1 : -1
  const week = style.week && new Set([...style.week].map((z) => areas.indexOf(z) + 1))
  const isCoach = !!style.coach
  const nova = !!style.nova
  const echo = isCoach && !style.personal?.human && (!style.personal || !!style.personal.fit)
  const visorPoint = vec()
  const inverse = a.bones.head.q.clone().invert()
  const trace = style.trace ? id[style.trace] : 0
  const accent = palette[style.personal?.accent ?? style.accent ?? 0] || palette[0]
  const secondary = style.planning && accent === palette[1] ? 0x8863f7 : 0x13b7a3
  const tone = echo
    ? nova || style.personal?.fit === 'Flare'
      ? 0xaf1835
      : 0x1562ca
    : complexions[style.personal?.skin ?? 2]
  const ca = Math.cos(view.yaw),
    sa = Math.sin(view.yaw),
    cp = Math.cos(view.pitch),
    sp = Math.sin(view.pitch)
  const s = h / view.height
  const pixels = new Uint8ClampedArray(w * h * 4),
    ids = new Uint8Array(w * h)
  const depth = new Float32Array(w * h).fill(-1e8)
  const { reference, index } = a.base
  const cx = w / 2 + s * (view.dx || 0),
    cy = h / 2 - s * (view.dy || 0)
  const center = view.center
  function surface(
    pos: Float32Array,
    norm: Float32Array,
    indices: ArrayLike<number>,
    color?: number,
    solidId = 0,
  ) {
    const p = new Float32Array(pos.length),
      lum = new Float32Array(pos.length / 3)
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i] - center.x,
        y = pos[i + 1] - center.y,
        z = pos[i + 2] - center.z,
        d = z * ca - x * sa
      p[i] = cx + s * (x * ca + z * sa)
      p[i + 1] = cy - s * (y * cp - d * sp)
      p[i + 2] = s * (d * cp + y * sp)
      const nz0 = norm[i + 2] * ca - norm[i] * sa
      const nx = norm[i] * ca + norm[i + 2] * sa,
        ny = norm[i + 1] * cp - nz0 * sp,
        nz = nz0 * cp + norm[i + 1] * sp
      const diffuse = -0.49 * nx + 0.61 * ny + 0.62 * nz
      const spec = Math.max(0, -0.28 * nx + 0.36 * ny + 0.89 * nz)
      const rim = 1 - clamp(nz)
      lum[i / 3] = isCoach
        ? 0.57 + 0.41 * Math.max(-0.38, diffuse) + 0.15 * nz + 0.4 * rim ** 3 + 0.075 * spec ** 18
        : 0.668 + 0.294 * diffuse + 0.195 * nz + 0.27 * rim ** 3 + 0.053 * spec ** 16
    }
    for (let f = 0; f < indices.length; f += 3) {
      const a0 = indices[f] * 3,
        b = indices[f + 1] * 3,
        c = indices[f + 2] * 3
      if (
        echo &&
        color === undefined &&
        reference[a0 + 1] > 150 &&
        reference[b + 1] > 150 &&
        reference[c + 1] > 150
      )
        continue
      const x = p[a0],
        y = p[a0 + 1],
        u = p[b] - x,
        v = p[b + 1] - y,
        m = p[c] - x,
        n = p[c + 1] - y,
        det = u * n - v * m
      if (det >= -1e-6) continue
      const x0 = Math.max(0, Math.ceil(Math.min(x, p[b], p[c]))),
        x1 = Math.min(w - 1, Math.max(x, p[b], p[c]))
      const y0 = Math.max(0, Math.ceil(Math.min(y, p[b + 1], p[c + 1]))),
        y1 = Math.min(h - 1, Math.max(y, p[b + 1], p[c + 1]))
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const t = ((i - x) * n - (j - y) * m) / det,
            r = ((j - y) * u - (i - x) * v) / det,
            q = 1 - r - t
          if (t < -0.00001 || r < -0.00001 || q < -0.00001) continue
          const z = q * p[a0 + 2] + t * p[b + 2] + r * p[c + 2],
            idx = j * w + i
          if (z <= depth[idx]) continue
          depth[idx] = z
          if (color === visorTint) {
            const component = (k: number) => q * norm[a0 + k] + t * norm[b + k] + r * norm[c + k]
            const m = visorPoint.set(component(0), component(1), component(2)).applyQuaternion(inverse)
            const left = m.x < 0 ? -1 : 1
            const gaze = style.portrait?.look ?? 0
            const ex = m.x - 0.395 * left - gaze
            const ey = m.y + 0.038 - left * ex * 0.42
            const size = style.portrait ? 0.212 : 0.29
            const distance =
              (ex / size) ** 2 +
              (ey / (size * (style.portrait ? 0.245 : 0.337 - (0.14 * left * ex) / size))) ** 2
            if (m.z > 0.42 && distance < 10) {
              const light = Math.exp(-distance * 0.5)
              if (distance < 1 || style.portrait) {
                const v = 0.92 + 0.08 * light
                if (distance < 1) {
                  pixels[idx * 4] = style.portrait ? 44 + v * 230 : 169
                  pixels[idx * 4 + 1] = style.portrait ? v * 248 : 248
                  pixels[idx * 4 + 2] = style.portrait ? 75 + v * 175 : 255
                  pixels[idx * 4 + 3] = 255
                  continue
                }
              }
            }
          }
          if (style.portrait) {
            const normal = (k: number) => q * norm[a0 + k] + t * norm[b + k] + r * norm[c + k]
            const ref = (k: number) =>
              color === undefined ? q * reference[a0 + k] + t * reference[b + k] + r * reference[c + k] : 0
            const xx = normal(0),
              yy = normal(1),
              zz = normal(2),
              d = zz * ca - xx * sa
            style.portrait.shade(
              pixels,
              idx * 4,
              ref(0),
              ref(1),
              ref(2),
              xx * ca + zz * sa,
              yy * cp - d * sp,
              d * cp + yy * sp,
              color,
            )
            continue
          }
          let base = color,
            area = solidId,
            tailoring = 1
          if (base === undefined) {
            const x0 = q * reference[a0] + t * reference[b] + r * reference[c]
            const y0 = q * reference[a0 + 1] + t * reference[b + 1] + r * reference[c + 1]
            const z0 = q * reference[a0 + 2] + t * reference[b + 2] + r * reference[c + 2]
            if (isCoach) {
              base = style.personal?.fit
                ? outfit(x0, y0, z0, tone, style.personal.fit)
                : style.personal
                  ? personalKit(x0, y0, z0, tone, accent)
                  : echo
                    ? outfit(x0, y0, z0, tone, nova ? 'Flare' : 'Midnight')
                    : kit(x0, y0, z0, nova)
              if ((!style.personal || style.personal.fit) && y0 > 103 && y0 < 119 && Math.abs(x0) < 15) {
                const fold = y0 - 0.22 * x0 * Math.sign(z0) - 0.012 * x0 * x0
                tailoring *= 1 + 0.057 * Math.sin(1.56 * fold + 0.14 * z0) * Math.min(1, (119 - y0) / 7)
              }
              if (
                !echo &&
                style.hair === 'Shaved' &&
                y0 > 151 &&
                Math.abs(x0) < 9 &&
                (base === 0x221f2c ||
                  base === 0x201b31 ||
                  base === 0x2d2525 ||
                  base === 0x1b181c ||
                  base === 0x241e21 ||
                  y0 > 165 ||
                  z0 < 9)
              )
                base = tone
              if (trace && y0 < 150 && classify(x0, y0, z0) === trace) {
                area = trace
                base = style.personal ? 0xffb234 : 0x5d42fa
              }
            } else {
              area = classify(x0, y0, z0)
              base = atlasFabric(x0, y0, z0, area)
              if (area === id.Neck && y0 > 149) {
                if (style.hair === 'Shaved' && (base === 0x59557b || base === 0x8e88ce)) base = 0xc8c9df
                else if (base === 0x8e88ce) base = 0xc8c9df
                else if (base === 0x59557b) base = 0x233253
              }
              tailoring = panelShade(x0, y0, z0, area)
              if (area !== id.Neck || y0 < 150) {
                if (style.journey && area === selected)
                  base = style.journey === 'record' ? 0xffb638 : 0x39f7d2
                else if (style.planning && area === selected) base = accent
                else if (week?.has(area)) base = style.journey ? 0x9679fa : secondary
                else if (area === selected && !week) base = accent
                else if (style.journey) {
                  base = y0 < 103 && y0 > 74 && Math.abs(x0) < 21 ? 0x424074 : 0x8583b3
                  const angle = Math.min(1, Math.abs(x0) * 0.045)
                  tailoring *= 0.93 + 0.09 * angle
                }
              }
            }
          }
          ids[idx] = area
          const l = (q * lum[a0 / 3] + t * lum[b / 3] + r * lum[c / 3]) * tailoring
          const spec = Math.max(0, l - 1) * 65
          if (color === visorTint) {
            const shine = Math.max(0, (l - 0.61) * 2.02)
            const red = nova || style.personal?.fit === 'Flare'
            pixels[idx * 4] = 11 + shine * (red ? 152 : 31)
            pixels[idx * 4 + 1] = 16 + shine * (red ? 48 : 94)
            pixels[idx * 4 + 2] = 41 + shine * (red ? 69 : 163)
            pixels[idx * 4 + 3] = 255
            continue
          }
          pixels[idx * 4] = (base >> 16) * l + spec
          pixels[idx * 4 + 1] = ((base >> 8) & 255) * l + spec
          pixels[idx * 4 + 2] = (base & 255) * (0.91 * l + 0.09) + spec
          pixels[idx * 4 + 3] = 255
        }
    }
  }
  function solid(g: BufferGeometry, point: V, size: V, rot: Quaternion, color: number, solidId = 0) {
    const pos = g.attributes.position.array,
      norm = g.attributes.normal.array
    const p = new Float32Array(pos.length),
      n = new Float32Array(pos.length),
      v = vec()
    for (let i = 0; i < pos.length; i += 3) {
      v.fromArray(pos, i).multiply(size).applyQuaternion(rot).add(point).toArray(p, i)
      v.fromArray(norm, i).divide(size).normalize().applyQuaternion(rot).toArray(n, i)
    }
    surface(p, n, g.index!.array, color, solidId)
  }
  if (isCoach) {
    if (stage.seat) {
      const seat = stage.seat,
        q = new Quaternion()
      solid(block, seat, vec(48, 5, 39), q, 0x646583)
      const leg = seat.y - stage.floor
      for (const x of [-19, 19])
        for (const z of [-14, 14])
          solid(block, seat.clone().add(vec(x, -leg / 2, z)), vec(3, leg, 3), q, 0x4c4a6c)
    }
    for (const weight of stage.weights) {
      const { axis, center } = weight,
        q = new Quaternion().setFromUnitVectors(up, axis)
      solid(cylinder, center, vec(1.7, 21, 1.7), q, 0x585673)
      for (const side of [-1, 1]) {
        solid(cylinder, center.clone().addScaledVector(axis, 9 * side), vec(5.5, 4, 5.5), q, 0x282641)
        solid(cylinder, center.clone().addScaledVector(axis, 11.1 * side), vec(3.2, 0.4, 3.2), q, 0x27d5c6)
      }
    }
  }
  surface(a.positions, normals(a), index)
  {
    const q = a.bones.head.q,
      eyes = a.joints
    const headId = isCoach ? 0 : id.Neck
    if (echo) {
      const center = a.bones.head.p.clone().add(vec(0, 2, 0.26).applyQuaternion(q))
      solid(
        visor,
        a.bones.neck_01.p.clone().lerp(a.bones.head.p, 0.48),
        vec(5.38, 8.1, 5.64),
        a.bones.neck_01.q,
        echo ? tone : visorTint,
        headId,
      )
      solid(visor, center, vec(7.86, 10.28, 9.58), q, visorTint, headId)
    } else {
      for (const side of ['eye_r', 'eye_l']) {
        const pt = a.point('head', eyes[side])
        const look = style.portrait?.look ?? 0
        solid(sphere, pt, vec(1.31, 1.23, 1.31), q, isCoach ? 0xf6e6db : 0xf0f0ff, headId)
        solid(
          sphere,
          pt.clone().add(vec(look, 0.035, Math.sqrt(1.19 ** 2 - look ** 2)).applyQuaternion(q)),
          vec(0.6, 0.59, 0.22),
          q,
          isCoach ? 0x2c1c25 : 0x504b76,
          headId,
        )
        solid(
          sphere,
          pt.clone().add(vec(look - 0.21, 0.19, Math.sqrt(1.39 ** 2 - look ** 2)).applyQuaternion(q)),
          vec(0.1, 0.1, 0.05),
          q,
          0xfffcf8,
          headId,
        )
      }
      const scalp = vec(0, a.height - 5.8, a.joints.head.z + 0.18)
      const head = a.point('head', scalp)
      const bun = nova || style.hair === 'Bun'
      if (!bun && style.hair === 'Crop') {
        solid(
          sphere,
          head.clone().add(vec(0, 0.86, -0.68).applyQuaternion(q)),
          vec(7.57, 6.82, 9.2),
          q,
          isCoach ? 0x221c20 : 0x233253,
          headId,
        )
        solid(
          sphere,
          head.clone().add(vec(-0.82, 3.4, 3.14).applyQuaternion(q)),
          vec(6.51, 4.7, 6.13),
          q,
          isCoach ? 0x2a2020 : 0x344565,
          headId,
        )
      }
      if (bun)
        solid(
          sphere,
          head,
          nova ? vec(8.42, 7.47, 10.05) : vec(7.76, 7.4, 9.3),
          q,
          isCoach ? 0x292234 : 0x59557b,
          headId,
        )
      if (bun) {
        solid(
          sphere,
          head.clone().add(vec(0, -1.7, -0.85).applyQuaternion(q)),
          vec(8.6, 1.9, 10.12),
          q,
          nova ? 0xffcb70 : style.personal ? 0x97f5e2 : 0x9286c7,
          headId,
        )
        solid(
          sphere,
          head.clone().add(vec(0, 2.1, -7.8).applyQuaternion(q)),
          vec(4.55, 4.55, 4.4),
          q,
          nova ? 0xba4975 : style.personal ? accent : 0x9186c7,
          headId,
        )
        solid(
          sphere,
          head.clone().add(vec(0, 4.6, -10.65).applyQuaternion(q)),
          vec(5.35, 5.5, 5.51),
          q,
          isCoach ? 0x211c2b : 0x59557b,
          headId,
        )
      }
    }
    for (const f of ['_l', '_r']) {
      const foot = a.bones['foot' + f],
        toe = a.bones['ball' + f]
      const shoe =
        trace === id.Feet
          ? style.personal
            ? 0xffb234
            : 0x5d42fa
          : style.journey && selected === id.Feet
            ? style.journey === 'record'
              ? 0xffb638
              : 0x39f7d2
            : !isCoach && (!week || style.planning) && selected === id.Feet
              ? accent
              : !isCoach && style.week?.has('Feet')
                ? style.journey
                  ? 0x9679fa
                  : secondary
                : 0
      const paint = (bone: typeof foot, y: number, z: number, size: V, tint: number) => {
        if (isCoach) {
          size.multiply(vec(0.91, 0.88, 0.95))
          if (tint === 0x38baa8 || tint === 0x47d7bb) tint = 0x27293a
          if (tint === 0xf2f5ff) tint = 0x42465a
        }
        if (nova && (tint === 0x38baa8 || tint === 0x47d7bb)) tint = 0xf78267
        if (style.personal && (tint === 0x38baa8 || tint === 0x47d7bb)) tint = accent
        solid(
          sphere,
          bone.p.clone().add(vec(0, y, z).applyQuaternion(bone.q)),
          size,
          bone.q,
          shoe || tint,
          isCoach ? (trace === id.Feet ? trace : 0) : id.Feet,
        )
      }
      paint(foot, -1, 2.3, vec(5, 5.2, 9), isCoach ? 0x38baa8 : 0x8183a9)
      paint(foot, -5.7, 2.7, vec(5.18, 2, 10.6), isCoach ? 0x292847 : 0x626183)
      paint(foot, -2.83, 6.8, vec(5.14, 4.24, 10.5), isCoach ? 0xf2f5ff : 0x9898b7)
      paint(toe, 1.9, 1.7, vec(5.6, 3.8, 8.35), isCoach ? 0x47d7bb : 0x898baa)
      paint(toe, -0.2, 1.6, vec(5.73, 1.63, 8.85), isCoach ? 0x2f2c51 : 0x626183)
      paint(toe, 0.68, 1.8, vec(5.81, 1.75, 8.95), isCoach ? 0xe7eaf6 : 0x8586a8)
    }
  }
  // Screen-space contact shading with a fine seam around regions.
  const radius = Math.max(1, Math.round(s * 0.48)),
    wide = Math.max(2, Math.round(s * 1.76))
  const offsets = [
    -radius,
    radius,
    -radius * w,
    radius * w,
    wide,
    -wide,
    -wide * w,
    wide * w,
    wide + wide * w,
    -wide - wide * w,
    -wide + wide * w,
    wide - wide * w,
  ]
  for (let i = 0; i < w * h; i++) {
    if (depth[i] < -1e7) continue
    let ao = 0
    if (!quick)
      for (let k = 0; k < offsets.length; k++) {
        const diff = (depth[i + offsets[k]] - depth[i]) / s
        if (diff > 0.3) ao += Math.min(1, (diff - 0.3) / (k < 4 ? 0.45 : 1.55)) * Math.max(0, 1 - diff / 12)
      }
    const seam = ids[i] && (ids[i - 1] !== ids[i] || ids[i - w] !== ids[i])
    const mult = clamp(1 - ao * 0.042 - (seam ? 0.27 : 0), 0.48)
    pixels[i * 4] *= mult
    pixels[i * 4 + 1] *= mult
    pixels[i * 4 + 2] *= 0.84 * mult + 0.16
    if (style.scene && !trace) {
      const night = style.scene === 'Rain' || style.scene === 'Space'
      const cold = night || style.scene === 'Snow'
      const offset = Math.max(1, Math.round(s * 1.06))
      const left = depth[i - offset] < -1e7 ? 1 : 0,
        right = depth[i + offset] < -1e7 ? 1 : 0
      const light = depth[i - offset * w] < -1e7 ? 0.42 : 0
      const sunset = style.scene === 'Coast'
      const key = (sunset ? 0.78 : 0.47) * left + 0.41 * light
      pixels[4 * i] =
        pixels[4 * i] * (night ? 0.8 : sunset ? 1.13 : 1.036) +
        key * (style.scene === 'Space' ? 72 : 116) +
        right * 14
      pixels[4 * i + 1] = pixels[4 * i + 1] * (night ? 0.94 : 1) + key * 72 + right * (cold ? 78 : 32)
      pixels[4 * i + 2] =
        pixels[4 * i + 2] * (cold ? 1.06 : sunset ? 0.81 : 0.92) +
        key * (style.scene === 'Space' ? 143 : 34) +
        right * (cold ? 87 : 40)
    }
    if (style.scanner) {
      const distance = Math.max(1, Math.round(s * 0.92))
      const edge =
        depth[i - distance] < -1e7 || depth[i - distance * w] < -1e7
          ? 1
          : depth[i + distance] < -1e7
            ? 0.62
            : 0
      const shine = ids[i] === selected ? 0.19 : 0
      pixels[i * 4] = pixels[i * 4] * 0.81 + edge * 48
      pixels[i * 4 + 1] = pixels[i * 4 + 1] * 0.94 + edge * 115 + shine * 170
      pixels[i * 4 + 2] = pixels[i * 4 + 2] * 1.06 + edge * 139 + shine * 130
    }
    if (style.journey) {
      const edge = depth[i + 1] < -1e7 || depth[i - 1] < -1e7 || depth[i + w] < -1e7 || depth[i - w] < -1e7
      const shine = edge ? 0.78 : seam ? 0.23 : 0
      if (shine) {
        pixels[i * 4] += shine * 122
        pixels[i * 4 + 1] += shine * 118
        pixels[i * 4 + 2] += shine * 170
      }
    }
  }
  return { width: w, height: h, rgba: pixels, ids }
}

export function paintSurface(canvas: HTMLCanvasElement, surface: Surface) {
  const { width: w, height: h, rgba } = surface
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  const ctx = canvas.getContext('2d')!
  const frame = ctx.createImageData(w, h)
  frame.data.set(rgba)
  ctx.putImageData(frame, 0, 0)
}

export function fitCamera(
  a: Athlete,
  stage: Stage,
  aspect: number,
  yaw: number,
  pitch: number,
  focus?: V,
  span?: number,
) {
  const view: Camera = { yaw, pitch, center: vec(), height: 1 }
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
  for (let j = 0; j < a.positions.length; j += 3)
    add(a.positions[j], a.positions[j + 1], a.positions[j + 2], 0)
  for (const weight of stage.weights) add(...weight.center.toArray(), 11)
  if (focus) {
    view.center = focus
    view.height = span ?? 75
  } else {
    view.dx = -(x0 + x1) / 2
    view.dy = -(y0 + y1) / 2 - 1
    view.height = Math.max((x1 - x0) / aspect, y1 - y0) * 1.17
  }
  return view
}
