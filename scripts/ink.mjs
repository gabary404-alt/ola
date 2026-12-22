// Original two-tone athletes. Paths are drawn in a bone's local frame.
// Both sides use the same anatomy, with different timing and a reversed rim light.
import { bell, ease } from './choreography.mjs'
const palettes = [
  ['#070d22', '#061643', '#082977', '#0644b4', '#007cef', '#12c1ff', '#83faff', '#ebffff'],
  ['#200714', '#47091c', '#830d26', '#be102c', '#f32241', '#ff5466', '#ffa89b', '#fff6e7'],
]
export const hue = (side) => palettes[side === 1 ? 0 : 1]
const pi = Math.PI
const paths = new Map()
export function artist(c, side) {
  const [ink, shadow, deep, core, lit, flash, rim, white] = hue(side)
  const shape = (color, d, line, width = 1.35) => {
    if (!paths.has(d)) paths.set(d, new Path2D(d))
    const p = paths.get(d)
    if (color) {
      c.fillStyle = color
      c.fill(p)
    }
    if (line) {
      c.strokeStyle = line
      c.lineWidth = width
      c.stroke(p)
    }
  }
  const ramp = (x, y, u, v, ...colors) => {
    const g = c.createLinearGradient(x, y, u, v)
    colors.forEach((a, i) => g.addColorStop(i / (colors.length - 1), a))
    return g
  }
  function local([x, y], angle, draw) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    draw()
    c.restore()
  }
  function stroke(x, y, u, v, col, w) {
    c.lineWidth = w
    c.strokeStyle = col
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  function shine(x, y, w, h, col) {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, col)
    g.addColorStop(1, col.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  function head(p) {
    const [x, y] = p.sh,
      a = p.a
    const centre = [x + 24 * Math.cos(a) + 75 * Math.sin(a), y + 24 * Math.sin(a) - 75 * Math.cos(a)]
    local(centre, p.pitch, () => {
      const shadowline =
        'M-37 16 C-41 0 -42 -12 -34 -26 Q-23 -47 3 -46 C23 -46 37 -32 39 -13 L38 1 40 9 36 17 34 28 23 45 Q18 52 13 51 L-12 39 Q-30 32 -37 16Z'
      shape(ramp(-6, -45, 6, 45, flash, lit, core, deep, shadow), shadowline, ink, 1.8)
      shape(deep, 'M-37 -17 Q-29 3 -15 4 L6 3 20 12 35 1 39 10 35 18 34 28 23 46 16 51 -10 39 -28 24 -37 14Z')
      shape(
        shadow,
        'M-25 9 Q-15 19 4 17 L25 14 15 22 -3 24 17 27 30 22 21 32 22 42 34 28 23 46 16 51 -10 39 -29 22Z',
      )
      shape(core, 'M-28 19 Q-14 31 8 35 L-6 32 Q4 42 15 45 L23 44 16 49 -9 37Z')
      shape(core, 'M7 -30 Q31 -29 38 -13 L38 -1 31 4 14 -1 4 -13 16 -8 32 -5 19 -10Z')
      shape(flash, 'M-38 -5 C-40 -29 -23 -46 4 -46 Q26 -46 36 -25 Q13 -46 -10 -35 Q-27 -31 -38 -5Z')
      shape(rim, 'M-35 -20 Q-20 -52 12 -44 L19 -42 C-8 -47 -23 -36 -35 -20Z')
      shape(null, 'M-36 -20 Q-16 -58 19 -42', rim, 1.65)
      shape(lit, 'M38 -12 L38 1 35 5 36 -11 32 -21Z M38 9 L33 16 34 26 28 37 35 28 36 17 40 10Z')
      shape(ink, 'M-4 -6 Q10 3 37 5 L30 14 18 13 10 10Z')
      shape(null, 'M0 -5 L22 2 35 3', lit, 1.25)
      // Brow tightens before the start. The eyes open a frame before the push.
      const power = 0.51 + 0.39 * bell(p.time, 2.93, 0.26) + 0.43 * bell(p.time, 5.28, 0.43)
      c.save()
      c.translate(24, 8)
      c.scale(
        1,
        1 -
          0.22 * p.exert -
          0.77 * bell(p.time, 2.53, 0.12) -
          0.56 * bell(p.time, 3.91, 0.07) +
          0.29 * bell(p.time, 5.18, 0.29),
      )
      c.globalCompositeOperation = 'lighter'
      shine(0, 0, 32, 16, flash + '82')
      const gleam = bell(p.time, side > 0 ? 2.83 : 2.95, 0.146) + bell(p.time, side > 0 ? 5.18 : 5.39, 0.16)
      if (gleam > 0.03) {
        c.save()
        c.globalAlpha = gleam
        shine(0, 0, 138, 1.7, white + 'e6')
        shine(2, 1, 68, 7, flash + 'a9')
        c.restore()
      }
      shine(0, 0, 47 + 40 * power, 1.15, flash + 'be')
      c.shadowColor = flash
      c.shadowBlur = 9
      shape(white, 'M-18 -10 Q-9 -6 13 -2 L6 3 Q-5 7 -18 -10Z')
      c.shadowBlur = 0
      shape('#ffffff', 'M-14 -7 L10 -1 4 2 Q-5 5 -14 -7Z')
      c.restore()
      shape(
        null,
        'M-24 -19 L-23 -22 M-20 -25 L-17 -28 M-16 -23 L-15 -24 M17 -31 L19 -30 M-29 -4 L-29 -2',
        rim + 'ae',
        0.85,
      )
      shape(null, 'M13 48 L17 50 23 45', flash, 1.25)
    })
  }
  function chest(p) {
    local(p.sh, p.a, () => {
      shape(
        ramp(-65, -35, 44, 113, lit, deep, shadow, ink),
        'M-21 -24 Q-7 -33 -3 -69 L33 -53 Q27 -17 50 0 Q68 17 51 57 L34 89 32 148 Q5 176 -37 155 L-37 112 C-58 78 -78 26 -50 -6Z',
        ink,
        2.5,
      )
      shape(
        core,
        'M-56 12 Q-56 -7 -19 -27 Q-7 -34 -3 -70 L15 -52 3 -23 34 -11 39 6 13 3 -25 18 -43 62 -54 41Z',
      )
      shape(lit, 'M-58 23 Q-63 -8 -21 -28 Q-9 -36 -3 -65 L7 -61 -1 -30 -18 -18 -36 -13Z')
      shape(flash, 'M-58 19 Q-62 -10 -20 -29 Q-9 -36 -3 -65 L0 -63 -4 -37 -10 -28 -38 -13Z')
      shape(null, 'M-57 4 Q-53 -11 -19 -28 Q-8 -35 -3 -62', rim, 2)
      shape(shadow, 'M8 -57 L33 -51 Q29 -25 45 -7 L20 -24Z')
      shape(lit, 'M9 -53 L19 -24 4 -19 18 -27Z')
      shape(
        ramp(-30, 8, 47, 52, deep, core, lit, core),
        'M-29 19 Q-4 -6 23 -2 C48 0 63 13 59 35 Q57 54 38 59 Q13 56 -9 47Z',
        shadow,
        1.5,
      )
      shape(shadow, 'M11 14 Q27 5 42 7 L55 14 44 4 25 1Z M-8 44 L19 51 44 53 55 43 51 55 35 61 9 58Z')
      shape(flash, 'M15 2 Q47 -2 57 21 L43 12Z')
      shape(core, 'M-54 35 L-20 63 -27 79 -13 84 -22 92 -11 112 -28 106 -43 77Z')
      shape(lit, 'M-59 17 L-41 64 -36 82 -23 104 -33 99 -51 67Z')
      shape(null, 'M-60 17 Q-59 47 -41 88 L-34 105 -36 135', flash, 2)
      shape(deep, 'M13 66 L45 59 39 74 13 81 6 78Z M10 86 L35 78 32 93 7 100Z M7 105 L31 97 29 116 7 127Z')
      shape(ink, 'M-16 60 L9 74 -8 71 7 85 -9 80 5 99 -20 80 -11 77Z')
      // Flexible waist folds follow the pelvis.
      shape(shadow, 'M-36 124 Q-6 139 33 128 C47 145 23 190 -1 192 Q-58 198 -36 124Z', ink, 2)
      shape(core, 'M-37 123 L8 134 30 129 -3 138 -35 132Z M-43 153 L4 144 -28 157 -14 161 -41 165Z')
    })
  }
  function piece(a, b, span, draw) {
    local(a, Math.atan2(b[1] - a[1], b[0] - a[0]), () => {
      c.scale(Math.hypot(b[0] - a[0], b[1] - a[1]) / span, 1)
      draw()
    })
  }
  // Planar two-link IK with fixed elbow/knee pole. Intersect the two reach circles.
  function joint(a, b, l, r, sign) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      m = Math.max(1, Math.hypot(dx, dy))
    const d = Math.min(m, l + r - 0.1),
      x = (l * l - r * r + d * d) / (2 * d),
      y = sign * Math.sqrt(Math.max(0, l * l - x * x))
    return [a[0] + (dx * x) / d - (dy * y) / m, a[1] + (dy * x) / d + (dx * y) / m]
  }
  function legs(p, index) {
    const [x, y] = p.hip,
      foot = p.feet[index],
      h = [x + (index ? 8 : -7), y]
    const knee = joint(h, foot, 126, 127, -1)
    piece(h, knee, 125, () => {
      shape(
        ramp(0, -36, 0, 35, lit, core, deep, shadow, ink),
        'M-14 -32 Q3 -44 36 -36 C66 -38 99 -21 107 -21 L130 -19 Q150 -6 136 16 L98 20 Q71 34 38 33 C-26 46 -45 8 -14 -32Z',
        ink,
        2.6,
      )
      shape(core, 'M-5 -31 L36 -31 83 -24 106 -16 65 -17 80 -7 11 -18 33 -8Z')
      shape(shadow, 'M33 -14 L105 -12 120 -18 96 -5 64 7 95 -5Z')
      shape(flash, 'M10 -37 Q49 -40 95 -25 L48 -31Z')
      shape(null, 'M28 -37 Q64 -37 104 -22 L128 -19', rim, 1.4)
      shape(deep, 'M60 20 Q83 15 100 -2 L96 12 116 11 89 19Z')
    })
    piece(knee, foot, 125, () => {
      shape(
        ramp(0, -19, 0, 21, lit, deep, shadow, ink),
        'M-9 -19 L11 -20 Q20 -18 33 -14 L88 -11 126 -10 131 11 96 13 Q82 13 64 21 C43 28 30 24 18 19 Q-25 21 -9 -19Z',
        ink,
        1.6,
      )
      shape(deep, 'M-7 -17 L10 -19 22 -10 9 -2Z')
      shape(core, 'M20 -10 L46 -8 109 -7 66 -4Z M34 5 L45 2 82 9 55 9 38 16Z')
      shape(null, 'M-9 -18 L10 -20 30 -14 109 -10', flash, 1.7)
      shape(null, 'M92 13 L110 11 126 10', core, 1.35)
    })
    const flying = ease(6.14, 6.37, p.time) * (1 - ease(6.44, 6.63, p.time))
    local(foot, Math.min(0.94, (628 - foot[1]) * 0.009) + flying * (index === 1 ? 0.56 : -0.96), () => {
      shape(ink, 'M-12 -11 L11 -11 Q19 4 39 8 L48 12 49 21 -16 21 Q-20 12 -12 -11Z', ink, 2)
      shape(deep, 'M-12 -8 L9 -8 20 3 43 11 -10 9 -16 16Z')
      shape(null, 'M-15 16 L13 17 47 16', lit, 2)
      shape(flash, 'M9 -9 L22 1 45 11 19 5Z')
    })
  }
  function fingers(wrist, elbow, open) {
    local(wrist, Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) - 0.17, () => {
      shape(
        ramp(-4, -12, 3, 15, lit, core, shadow),
        'M-5 -12 Q6 -13 13 -15 L23 -15 25 2 17 14 3 12 -5 10Z',
        shadow,
        1.25,
      )
      for (let j = 3; j >= 0; j--) {
        const len = [15, 17, 14, 11][j]
        local([16, -12 + 6 * j], (j - 1) * 0.13 * open + 0.11 * (1 - open), () => {
          piece([0, 0], [7 + len * 0.43 * open, 0], 12, () => {
            shape(j === 0 ? lit : core, 'M-3 -3 L10 -3 13 -2 13 3 -2 3Z', shadow, 0.75)
          })
          local([7 + len * 0.43 * open, 0], 1.41 - 1.24 * open, () => {
            c.scale(len / 16, 1)
            shape(j < 2 ? core : deep, 'M-2 -3 L7 -3 13 -2 15 1 14 2 4 3 -1 3Z', shadow, 0.85)
          })
        })
      }
      shape(core, 'M4 6 Q11 1 17 5 L25 6 30 10 Q30 14 26 14 L18 12 Q10 17 4 12Z', shadow, 1)
      shape(null, 'M-2 -11 L12 -14 21 -14', flash, 1.15)
    })
  }
  function arm(p, far) {
    const [x, y] = p.sh,
      wrist = far ? p.far : p.near
    const shoulder = far ? [x + 30, y - 2] : [x - 17, y + 9]
    const elbow = joint(shoulder, wrist, 101, 98, 1)
    if (!far) {
      const bend = ease(1.69, 2.48, p.time) * (1 - ease(3.04, 3.23, p.time))
      elbow[0] -= bend * 12
      elbow[1] += bend * 42
    }
    if (far) {
      // Extend the far arm in depth. The bent elbow remains below the shoulder.
      const reach = ease(3.4, 3.69, p.time) * (1 - ease(6.15, 6.46, p.time))
      elbow[0] += (shoulder[0] * 0.58 + wrist[0] * 0.42 - elbow[0]) * reach
      elbow[1] += (y - 19 - elbow[1]) * reach
    }
    piece(shoulder, elbow, 100, () => {
      shape(
        ramp(0, -30, 0, 33, lit, core, core, shadow, ink),
        'M-18 -22 Q-7 -37 26 -27 L40 -27 C61 -35 76 -23 86 -16 L103 -14 Q120 -7 110 13 L97 20 84 18 C68 28 57 37 29 30 L3 26 -17 17Z',
        ink,
        2.1,
      )
      shape(deep, 'M3 -21 L49 -20 36 -13 14 -7 44 -8 70 3 83 -4 99 -13 93 1 75 11 47 5 18 15Z')
      shape(ramp(58, -27, 60, 4, flash, lit, core), 'M26 -9 Q41 -38 71 -23 L88 -12 Q81 0 58 1 L40 -4Z')
      shape(shadow, 'M21 16 Q38 5 74 13 L88 9 77 18 47 24Z')
      shape(core, 'M22 13 L43 7 63 9 79 13 53 13 44 16Z')
      shape(null, 'M23 -22 Q56 -38 84 -16 L100 -13', rim, 1.5)
      shape(null, 'M20 25 Q39 32 62 25', lit, 1.4)
    })
    local(shoulder, p.a * 0.61, () => {
      c.scale(1.08, 1.1)
      shape(
        ramp(-18, -39, 11, 28, flash, core, deep, shadow),
        'M33 -8 Q21 -37 0 -38 C-27 -41 -47 -16 -39 13 Q-32 34 -9 39 L12 28 23 12 14 19 Q33 4 33 -8Z',
      )
      shape(deep, 'M-38 -14 Q-36 18 -6 24 L-22 12 4 22 -5 37 Q-29 33 -38 9Z')
      shape(lit, 'M-32 -16 Q-23 -38 -3 -36 L13 -31 -3 -30 16 -26 28 -13 3 -20 -14 -17 -24 -9 -14 -21Z')
      shape(null, 'M-41 3 Q-44 -27 -14 -37 Q9 -43 25 -23', rim, 2)
      shape(null, 'M-34 -6 L-32 -12 M-25 -17 L-22 -20 M-26 -21 L-23 -23 M4 -28 L11 -26', white + 'a8', 1.15)
    })
    piece(elbow, wrist, 100, () => {
      shape(
        ramp(0, -19, 0, 19, flash, lit, deep, deep, shadow),
        'M-9 -12 Q7 -24 29 -23 C56 -23 58 -15 84 -13 L104 -11 104 11 79 12 Q61 13 33 20 L6 20 Q-19 18 -9 -12Z',
      )
      shape(
        null,
        'M-4 -14 Q7 -24 29 -23 C56 -23 58 -15 84 -13 L102 -11 M102 11 L79 12 Q61 13 33 20 L6 20 Q-9 20 -11 11',
        ink,
        1.9,
      )
      shape(deep, 'M-11 5 Q13 -9 30 -9 L59 -7 15 -4 2 4 24 0 80 8 43 10 9 13Z')
      shape(core, 'M25 -18 Q54 -19 74 -10 L46 -11 9 -9Z')
      shape(null, 'M-2 -16 Q19 -28 56 -18 L86 -12 99 -11', rim, 1.5)
      shape(null, 'M58 -6 L92 -5 M13 -15 L18 -17 M24 -15 L27 -15', rim + '91', 1)
      shape(null, 'M-7 15 L7 20 35 19 63 13', lit, 1.15)
    })
    if (p.hold < 0.89) fingers(wrist, elbow, p.open)
  }
  return { shape, ramp, shine, local, stroke, arm, head, chest, legs }
}
