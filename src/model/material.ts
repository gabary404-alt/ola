import { areas, type Focus } from '../anatomy.ts'
export const id = Object.fromEntries(areas.map((a, i) => [a, i + 1])) as Record<Focus, number>
// Distances in a canonical adult pose. The same coordinates travel with the
// weighted skin, so a change of body shape never shifts a target onto another limb.
export function classify(xx: number, y: number, z: number) {
  const x = Math.abs(xx)
  if (y > 148.7) return id.Neck
  if (y > 89 && x > 18.6 && x + 0.72 * (139 - y) > 19.5) {
    const elbow = (x - 35.2) * 0.49 + (119 - y) * 0.51 + (z - 1.6) * 0.68
    if (elbow > 29.3) return id.Hands
    if (elbow > 21.3) return id.Wrists
    if (elbow > 4.6) return id.Forearms
    if (elbow > -3.4 && x > 28 && y < 121.5 + 0.09 * (x - 35) ** 2) return id.Elbows
    const shoulder = (x - 19) * 0.64 + (138 - y) * 0.76
    if (shoulder < 8.5 + Math.max(0, x - 19) * 0.45 - 0.077 * (z - 2) ** 2) {
      if (z < -1.2) return id['Rear delts']
      if (z > 4.8) return id['Front delts']
      return id['Side delts']
    }
    return z > 1 + 0.019 * (x - 31) ** 2 ? id.Biceps : id.Triceps
  }
  if (y >= 101.5) {
    if (y > 143.2 + 0.102 * (x - 2) ** 2 && x < 6.35) return id.Neck
    if (x > 14.1 + 0.102 * (y - 139) ** 2 && y > 131.5 && z > 2.5) return id['Front delts']
    if (y > 143.6 - 0.23 * x && z < 5.5) return id['Upper traps']
    if (z < 1.6) {
      if (y > 136 + 0.072 * x * x - 0.21 * x) return id['Upper traps']
      if (((x - 15) / 5.7) ** 2 + ((y - 135 + 0.06 * (x - 13) ** 2) / 6.7) ** 2 < 1) return id['Rotator cuff']
      if (y > 125 + 0.061 * x * x && x < 12.5) return id['Mid back']
      if (y > 111 + x * 1.35 + 0.03 * x * x && x < 10.5) return id['Lower traps']
      if (y > 105.6 + 0.06 * (x - 11) ** 2 && x > 3 + 0.038 * (y - 117) ** 2) return id.Lats
      return id['Lower back']
    }
    if (y > 136.4 + 0.49 * x - 0.009 * x * x) return id['Upper chest']
    if (y > 124.25 + 0.049 * (x - 6.3) ** 2 + Math.max(0, x - 12) * 0.48) return id.Chest
    if (x > 10.1 - 0.12 * (y - 118) && y > 117.5 - 0.53 * (x - 10)) return id.Serratus
    return x > 7.8 - 0.012 * (y - 114) ** 2 ? id.Obliques : id.Core
  }
  if (y > 80) {
    if (x > 11.8 + 0.05 * (y - 93) ** 2 && y > 82) return id['Outer hips']
    if (z < 1 && y > 81 + 0.045 * (x - 8) ** 2) return id.Glutes
    if (y > 93 + 0.128 * x * x && x < 9) return id.Core
    if (y > 87 - x * 0.2 && z >= 1) return id['Hip flexors']
  }
  if (y > 54.4) {
    const center = 14.8 - (y - 51) * 0.11
    if (x < center - 3.1 - 0.015 * (y - 77) ** 2 && y > 61 && z > -2.25 && z < 9.2) return id['Inner thighs']
    return z > 1.3 ? id.Quads : id.Hamstrings
  }
  if (y > 46 + 0.05 * (x - 15) ** 2) return id.Knees
  if (y > 14.1) {
    if (z > 1.8) return id.Shins
    return y > 26 + 0.17 * (x - 17) ** 2 ? id.Calves : id.Soleus
  }
  if (y > 6 && z < 9) return id.Ankles
  return id.Feet
}
const ink = 0x202245,
  band = 0x383569,
  blue = 0x09656b,
  mint = 0x4af0c8,
  orange = 0xff843b,
  ivory = 0xfff9eb,
  skin = 0xc37d54
// Pattern pieces painted in bind coordinates follow every joint.
export function outfit(xx: number, y: number, z: number, tone: number, fit = 'Midnight') {
  const x = Math.abs(xx),
    drift = fit === 'Drift',
    tank = fit === 'Midnight' || fit === 'Ridge'
  const shirt = drift ? 0x252531 : fit === 'Ridge' ? 0x405541 : fit === 'Flare' ? 0x993348 : 0x194e9b
  const short = drift ? 0xb3b5c4 : 0x191b25
  const c = kitColor(xx, y, z)
  if (y > 146.7 && x < 9) {
    if (c === 0x221f2c) {
      const grain = Math.sin(14 * xx + 2.4 * y + 0.58 * z + Math.sin(y * 1.4)) + 0.35 * Math.cos(z * 11)
      const edge = Math.min(1, Math.max(0, (165 - y) * 0.048))
      if (edge > 0) {
        const c = grain > 0.6 ? 0x2a2020 : 0x1b181b
        const mix = (shift: number) =>
          Math.round(((tone >> shift) & 255) * edge + ((c >> shift) & 255) * (1 - edge))
        return (mix(16) << 16) | (mix(8) << 8) | mix(0)
      }
      return grain > 0.85 ? 0x2d2525 : grain < -0.75 ? 0x1b181c : 0x241e21
    }
    if (c !== skin && c !== ink) return c
    return tone
  }
  if (y > 89 && x > 18.6 && x + 0.72 * (139 - y) > 19.5) {
    const d = (x - 19) * 0.64 + (138 - y) * 0.76
    if (x > 48 && (c === mint || c === orange)) return 0x222333
    if (tank || d > 14) return tone
    return d > 13.4 ? 0x101320 : shirt
  }
  const mark = (a: number, b: number) => {
    const d = (a + b * 0.22) ** 2 + b * b
    return d < 7 && (d > 2.8 || Math.abs(a - b * 1.32) < 0.58)
  }
  if (y > 102) {
    if (y > 141.8 + 0.074 * x * x && x < 9) return tone
    if (tank && x > 16 + 0.043 * (y - 136) ** 2) return tone
    if ((z > 5 && mark(xx - 7.1, y - 133.5)) || (z < 0 && mark(xx, y - 136))) return ivory
    if ((y > 141 + 0.071 * x * x && x < 8) || (tank && x > 15.45 + 0.043 * (y - 136) ** 2)) return 0x101627
    if (y < 103.3 || (x > 14.8 && z < 3 && z > 1.8)) return drift ? ink : 0x17243d
    return shirt
  }
  if (y > (drift ? 15 : 65)) {
    if (z > 3 && mark(xx - 12, y - 77)) return drift ? ink : ivory
    if (y > 98 || (drift && (y < 19 || (z > 6 && Math.abs(xx) < 2 + (99 - y) * 0.13 && y > 86))))
      return 0x212138
    if (x > 15 && z < 2 && z > 1) return drift ? 0x757985 : 0x393f4b
    return short
  }
  if (y > 17) return tone
  return y > 14 ? ivory : 0x252a40
}
export function kit(xx: number, y: number, z: number, nova = false) {
  return outfit(xx, y, z, nova ? 0x9b5942 : skin, nova ? 'Flare' : 'Midnight')
}
export function classicKit(xx: number, y: number, z: number, nova = false) {
  const color = kitColor(xx, y, z)
  if (!nova) return color
  switch (color) {
    case skin:
      return 0x9b5942
    case blue:
      return 0xa94560
    case ink:
      return 0x462343
    case mint:
      return 0xffc767
    case orange:
      return 0xff8463
    case band:
      return 0x743c67
    case 0x292a4d:
      return 0x382a52
    default:
      return color
  }
}
// A second original kit for the player's avatar. A curved, split wave wraps
// the front of the jersey and continues around the back, in the map accent.
export function personalKit(xx: number, y: number, z: number, tone: number, accent: number) {
  const c = kitColor(xx, y, z)
  if (
    y > 71 &&
    y < 82 &&
    z > 4 &&
    (xx - 12 + 0.2 * (y - 76)) ** 2 + (y - 76) ** 2 < 7 &&
    ((xx - 12 + 0.2 * (y - 76)) ** 2 + (y - 76) ** 2 > 3 || Math.abs(xx - 12 - 1.25 * (y - 76)) < 0.62)
  )
    return ivory
  if (c === skin) return tone
  const x = Math.abs(xx)
  if (y > 146.7 && x < 9) return c === 0x221f2c ? 0x201b31 : c
  if (y > 91 && x > 20 && x + 0.72 * (139 - y) > 20) {
    if (c === orange || c === mint) return 0xc8ffef
    if (c === ink) return 0x222041
    return accent
  }
  if (y > 102) {
    if (y < 104.8 || (y > 142 + 0.054 * x * x && x < 10)) return 0x251f42
    if (y > 130 && y < 137 && z > 8 && xx > 2 && xx < 10) {
      const u = xx - 6.5,
        v = y - 133.5,
        d = (u + 0.21 * v) ** 2 + v * v
      if (d < 6.5 && (d > 2.35 || Math.abs(u - 1.35 * v) < 0.65)) return 0xfaf5ea
    }
    const wave = y - 121 + xx * 0.58 + 0.016 * xx * xx
    if (wave > 1.8) return accent
    if (wave > 0.25) return 0xeff5ff
    if (wave > -1.2) return 0x2a2252
    if (wave > -4.9) return 0x78ebd1
    if (wave > -6.8) return 0xafb5eb
    return 0x2b2844
  }
  if (y > 17 && y < 97 && x > 16 - (y - 75) * 0.07 && z < 7) return y < 42 ? 0x8efbd9 : accent
  if (c === orange || c === mint) return 0xb9f9ef
  if (c === blue) return accent
  if (c === band) return 0x66658f
  return c
}
function kitColor(xx: number, y: number, z: number) {
  const x = Math.abs(xx)
  if (y > 146.7 && x < 9) {
    if (y < 148 - 0.18 * x) return ink
    if (
      y > 166.9 - 0.037 * x * x - Math.max(0, 12 - z) * 0.64 ||
      (z < 2.8 && y > 155) ||
      (x > 5 && z < 10.5 && y > 161)
    )
      return 0x221f2c
    const brow = y - 164.24 + 0.089 * (x - 3.1) ** 2
    if (Math.abs(brow) < 0.38 - 0.093 * Math.abs(x - 3) && z > 12.6 && x > 1 && x < 5.55) return 0x41232b
    const lip = y - 154.89 - 0.042 * x * x
    if (x < 2.4 && Math.abs(lip) < 0.63 - 0.081 * x * x && z > 13.4)
      return lip > 0.08 ? 0x994735 : lip > -0.14 ? 0x6d3329 : 0xb15b44
    if (y > 158.1 && y < 158.55 && x > 0.55 && x < 1.38 && z > 15.1) return 0x8e4333
    if (Math.abs(y - 162.29) < 0.68 && x > 1.65 && x < 4.2 && z > 13 && z < 13.73) return 0x412229
    return skin
  }
  if (y > 91 && x > 20 && x + 0.72 * (139 - y) > 20) {
    const r = (x - 19) * 0.64 + (138 - y) * 0.76
    const elbow = (x - 35.2) * 0.49 + (119 - y) * 0.51 + (z - 1.6) * 0.68
    if (elbow > 21 && elbow < 25 && xx < 0) return x > 48.5 ? mint : ink
    if (elbow > 20 && elbow < 23 && xx > 0) return orange
    if (r > 14) return skin
    if (r > 12.6) return xx > 0 ? mint : orange
    if (r > 10) return ink
    return xx < 0 ? blue : ink
  }
  if (y > 102) {
    if (y < 104) return mint
    if (y > 142 + 0.054 * x * x && x < 10) return ink
    const line = y - 124 - 0.53 * xx - 0.009 * xx * xx
    if (line > 0 && line < 3.6) return mint
    if (line > 4.3 && line < 5.9 && xx < 5) return orange
    if (line < 0) return ink
    if (z > 8 && xx < -3 && xx > -11 && y > 130 && y < 137) {
      const logo = (xx + 6.6 + (y - 133.5) * 0.24) ** 2 + (y - 133.5) ** 2
      if ((logo < 6.2 && logo > 2.4) || (logo < 3 && Math.abs(xx + 6.6 - (y - 133.5) * 1.25) < 0.62))
        return ivory
    }
    return xx > 11 && y > 135 ? ink : blue
  }
  if (y > 16.5) {
    const edge = x - 17.5 + (y - 65) * 0.105
    if (y > 98) return 0x151730
    if (y > 68) {
      if (x > 14.6 && y < 94 && z < 7) return edge > 0 ? blue : band
      if (y < 70 + Math.max(0, 13 - x) * 0.24) return xx < 0 ? orange : mint
      return ink
    }
    if (y < 23.2) return y < 21 ? blue : mint
    if (z > 3 && y > 29 && y < 32 + (x - 10) * 0.69) return blue
    if (y > 40 && x > 16.5 && y < 64 && z < 1) return band
    return 0x292a4d
  }
  if (y > 9) return y >= 14 && y < 15.2 ? blue : ivory
  if (y < 1.7) return ink
  if (y < 3.2) return ivory
  if (z < 2 || z > 15) return mint
  if (y < 5 + 0.16 * z && y > 3.9 + 0.16 * z) return orange
  return 0xe9f1fb
}
export function atlasFabric(xx: number, y: number, z: number, area: number) {
  const x = Math.abs(xx)
  if (area === id.Neck && y > 149) {
    if (
      y > 167.9 - 0.04 * x * x - Math.max(0, 12 - z) * 0.59 ||
      (z < 2.8 && y > 155) ||
      (x > 5.5 && z < 10.5 && y > 161)
    )
      return 0x59557b
    if (y > 165.88 - 0.012 * x * x && z > 7.5) return 0x8e88ce
    if (
      Math.abs(y - 164.24 + 0.089 * (x - 3.1) ** 2) < 0.29 - 0.09 * Math.abs(x - 3) &&
      z > 12.6 &&
      x > 1 &&
      x < 5.55
    )
      return 0x757295
    if (x < 2.4 && Math.abs(y - 154.89 - 0.042 * x * x) < 0.37 - 0.05 * x * x && z > 13.4) return 0x9b95b6
    return 0xc8c9df
  }
  const hem = y - 0.023 * (x - 9) ** 2
  if (y < 103 && hem > 74 && x < 21) {
    if (y > 99.9) return 0x4c496e
    if (hem < 75.2 || (x > 15.4 - 0.07 * (y - 80) && z < 3)) return 0x8b8cb5
    if (hem < 76 || y > 99.3) return 0xc0bcee
    return 0x646489
  }
  if ((y < 9 && z > 4) || y < 6.5) return 0x8e92b3
  if (y < 13 && y > 11) return 0xaaa9cd
  if (y > 142.3 + 0.068 * x * x && y < 143.7 + 0.079 * x * x && x < 9) return 0x8889b2
  if (y > 141.5 + 0.067 * x * x && y < 142.2 + 0.07 * x * x && x < 9) return 0xa2a3c6
  if (y > 104 && x < 19 && z < 1.6) {
    if (y < 111 && x > 9 + (y - 104) * 0.7) return 0xb4b6d6
    if (x < 0.3 && y < 141) return 0xadaecc
  }
  if (y > 89 && x > 19 && x + 0.72 * (139 - y) > 19.8) {
    const cuff = (x - 19) * 0.64 + (138 - y) * 0.76
    if (cuff > 13.5 && cuff < 14.25) return 0xb1b1d1
    if (cuff >= 14.25 && cuff < 15.15) return 0x898bb0
    if (cuff >= 15.15) return 0xc3c5df
  }
  if (y > 104 && x < 19 && z > 2.1 && x > 7.5 + 0.55 * (y - 104) && y < 118) return 0xb8bbda
  if (y < 73) return 0xc3c5df
  return 0xd2d3e9
}

// Soft seams separate the paired pectoral, abdominal and spinal panels.
// The fabric shading follows the rest coordinates, just like the tap map.
export function panelShade(x: number, y: number, z: number, area: number) {
  const u = Math.abs(x)
  let shade = 1
  if (y > 103 && y < 143 && u < 10) {
    if (u < 1) shade -= 0.245 * (1 - u) ** 2
    if (z > 4 && area === id.Core) {
      const d = (y + 0.079 * u - 103.2) % 6.6
      shade -= 0.12 * Math.max(0, 1 - Math.min(d, 6.6 - d) / 1.23) ** 2
      shade += 0.025 * Math.sin(d * 0.95)
    }
    if (area === id.Chest && u < 1.1) shade *= 0.84 + (0.16 * u) / 1.1
  }
  if (z < 0 && y > 104 && y < 144 && u < 5) shade *= 0.87 + 0.13 * Math.min(1, u / 2.5)
  return shade
}
