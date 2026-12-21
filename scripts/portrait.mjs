import { Athlete, clamp, smooth, vec } from '../src/model/skin.ts'
import { Rig } from '../src/model/rig.ts'
import { render } from '../src/model/renderer.ts'
const pi = Math.PI
export function timing(seconds) {
  const t = seconds % 5
  const breath = (1 - Math.cos(t * pi * 0.4)) * 0.5
  const move = (a, b, c, d) => smooth((t - a) / (b - a)) * (1 - smooth((t - c) / (d - c)))
  return {
    breath,
    eyes: move(2, 2.23, 3.71, 4.07),
    turn: move(2.08, 2.88, 3.44, 4.94),
    pulse: move(2.31, 2.71, 2.75, 3.58),
  }
}
export function actor(base, side = 720) {
  const a = new Athlete(base, { frame: 99, definition: 94, build: 24, accent: 0 })
  const rest = a.rest.slice(),
    ref = base.reference
  for (let k = 0; k < base.count * 3; k += 3) {
    const x = ref[k],
      ax = Math.abs(x),
      y = ref[k + 1],
      z = ref[k + 2]
    if (y > 105) {
      rest[k] *= 1 + 0.015 * smooth((y - 105) / 20) * smooth((151 - y) / 9)
      rest[k + 2] *= 1.04
    }
  }
  return function portrait(seconds) {
    const { eyes, breath, turn, pulse } = timing(seconds)
    const r = new Rig(a)
    a.reset()
    a.rest.set(rest)
    for (let j = 0; j < base.count * 3; j += 3) {
      const x = ref[j],
        y = ref[j + 1],
        z = ref[j + 2]
      if (y > 98 && y < 144 && Math.abs(x) < 18 && z > 3) {
        const weight =
          smooth((18 - Math.abs(x)) / 7) * smooth((y - 98) / 20) * smooth((144 - y) / 9) * smooth((z - 3) / 7)
        a.rest[j + 2] +=
          weight * (0.8 * breath + 0.13 * Math.sin(y * 1.35 + 0.34 * x + (seconds * 2 * pi) / 5))
      }
    }
    r.torso(3 - breath, 1, 0, -1 + turn * 22, -3 + turn * 4, 9 + turn * 2 - breath * 3.4, breath * 2, 4)
    r.neutralLegs()
    r.neutralArms()
    a.skin()
    const center = a.bones.head.p.clone().add(vec(0, -10.8, 0))
    const view = { yaw: 0.28 + breath * 0.014, pitch: -0.045, center, height: 60 - 3.6 * breath }
    const look = -0.065 + 0.19 * eyes
    const shade = (data, j, x, y, z, nx, ny, nz, material) => {
      const abs = Math.abs(x)
      const eye = material !== undefined
      const top =
        (y < 141.2 + 0.087 * x * x && abs < 14.2 + 0.037 * (y - 136) ** 2) || (y < 143 && abs < 9 && z < 3)
      const key = clamp(0.68 * nx + 0.62 * ny + 0.39 * nz)
      const edge = clamp(-0.87 * nx + 0.46 * ny - 0.13 * nz)
      const cool = clamp(0.97 * nx + 0.1 * ny - 0.18 * nz)
      const fresnel = (1 - clamp(nz)) ** 3
      const spec = clamp(0.55 * nx + 0.424 * ny + 0.72 * nz)
      let v = 0.026 + 0.56 * key + 0.055 * (ny + 1) + 0.35 * edge + 0.29 * cool
      let shine = 0.47 * spec ** 32 + 0.97 * edge ** 4 + 0.36 * cool ** 5 + 0.66 * fresnel
      if (eye) {
        v = 0.037 + 0.19 * key ** 2 + 0.48 * edge ** 3 + 0.19 * cool ** 3
        shine = 0.18 * spec ** 28 + 1.06 * edge ** 7 + 0.64 * cool ** 7 + 0.63 * fresnel
      } else if (top) {
        const seam = Math.min(141.2 + 0.087 * x * x - y, 14.2 + 0.037 * (y - 136) ** 2 - abs)
        v *= seam < 0.58 ? 0.5 : 0.27
        shine *= 0.6
        if (abs > 12 && seam > 1.05 && seam < 1.21) v += 0.1
        const panel = Math.abs(y - 123 - abs * 0.81)
        if (panel < 0.12 && abs > 3) v += 0.065
        if (abs > 10 && panel > 1 && y < 122 + 0.81 * abs) v *= 0.74
        if (abs < 13 && Math.abs(seam - 1.12) < 0.085) v += 0.08
      }
      const light = 1 + 0.084 * breath + 0.16 * pulse * cool
      data[j] = (v + shine * 0.67) * 226 * light
      data[j + 1] = shine * 221
      data[j + 2] = Math.max(0.18 * key, 0.84 * cool + 0.5 * fresnel) * 208
      data[j + 3] = 255
    }
    return render(a, r.stage, view, side, side, { coach: true, hair: 'Short', portrait: { look, shade } })
      .rgba
  }
}
// Convert the radiance passes to matching ruby and blue costumes.
export function grade(source, blue, pulse) {
  const out = new Uint8ClampedArray(source.length)
  for (let j = 0; j < source.length; j += 4) {
    if (!source[j + 3]) continue
    const v = source[j],
      s = source[j + 1],
      c = source[j + 2]
    const rim = c * pulse * 0.44
    if (blue) {
      out[j] = 0.038 * v + 0.68 * s + 0.0017 * v * v + 0.24 * rim
      out[j + 1] = 0.69 * v + 0.61 * s + 0.0018 * v * v + 0.72 * rim
      out[j + 2] = 17 + 1.52 * v + 0.66 * s + rim
    } else {
      out[j] = 9 + 1.51 * v + 0.41 * s
      out[j + 1] = 0.22 * v + 0.71 * s + 0.00172 * v * v + 0.65 * rim
      out[j + 2] = 15 + 0.66 * v + 0.87 * s + rim
    }
    out[j + 3] = 255
  }
  return out
}
