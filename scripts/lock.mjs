import { artist, hue } from './ink.mjs'
// Stitch the palms across the midline, alternating which fingers overlap.
// The two wrists can resist at different heights without breaking the grip.
export function grip(c, l, r, far) {
  const a = far ? l.far : l.near,
    b = far ? r.far : r.near
  const x = (a[0] - b[0]) / 2,
    y = (a[1] + b[1]) / 2
  c.save()
  c.translate(x, y)
  c.rotate(Math.atan2(b[1] - a[1], -b[0] - a[0]))
  c.scale(Math.max(0.9, (-b[0] - a[0]) / (far ? 32 : 44)), far ? 0.85 : 1)
  const front = far ? -1 : 1
  function hand(side, pass) {
    const { shape, ramp, local } = artist(c, side),
      [ink, shadow, deep, core, lit, flash, rim, white] = hue(side)
    c.save()
    c.scale(side, 1)
    if (pass === 0) {
      shape(
        ramp(-27, -20, 1, 7, lit, core, deep, shadow),
        'M-27 -11 L-23 -22 Q-20 -31 -13 -35 L0 -36 Q8 -26 10 -16 L7 1 -1 10 -10 13 -29 11Z',
        ink,
        1.25,
      )
      shape(deep, 'M-24 -18 L-16 -29 -10 -30 -17 -13 -15 -4 -20 -1Z')
      shape(null, 'M-28 -9 L-22 -24 -14 -33 -6 -34', flash, 1.6)
      shape(null, 'M-19 -4 L-14 -21 -8 -29 M-16 -2 L-8 -18', lit, 0.8)
      shape(shadow, 'M-26 6 L-9 10 -4 3 -7 -10 -1 -4 2 9 -10 14 -27 12Z')
    } else if (pass === 1) {
      // Four foreshortened knuckles wrap around the opposite palm.
      const offsets = side === front ? [0, 1, 2, 3] : [0, 1, 2]
      for (const j of offsets) {
        local([-14 + j * 3.8, -34 + j * 5 + (side === front ? 5 : 0)], 0.09 + j * 0.032, () => {
          c.scale([1, 1.04, 0.94, 0.7][j], 1)
          shape(
            ramp(0, -4, 0, 5, flash, core, deep),
            'M-5 3 Q-4 -3 0 -5 L12 -6 Q16 -6 19 -3 L27 4 27 8 23 9 13 2 3 2Z',
            shadow,
            1,
          )
          shape(null, 'M-3 -2 L0 -5 13 -6 17 -5 24 2', j ? lit : rim, 1.1)
          shape(deep, 'M10 -5 L14 -4 18 -2 14 -2 13 2Z')
        })
      }
    } else {
      shape(
        ramp(-11, -22, 4, 3, lit, core, deep),
        'M-21 -8 L-16 -18 -11 -23 Q-8 -26 -5 -25 L4 -19 Q8 -14 2 -12 L-6 -14 -10 -5 -9 5 -16 8Z',
        shadow,
        1.2,
      )
      shape(null, 'M-20 -12 L-10 -24 -6 -25 3 -19', rim, 1.25)
      shape(ink, 'M-17 -3 L-11 -12 -9 -13 -11 -6 -12 2Z')
    }
    c.restore()
  }
  for (let pass = 0; pass < 3; pass++) {
    hand(-front, pass)
    hand(front, pass)
  }
  c.restore()
}
export function pair(c, l, r) {
  const each = (fn) => {
    for (const p of [l, r]) {
      c.save()
      c.scale(p.side, 1)
      fn(artist(c, p.side), p)
      c.restore()
    }
  }
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  each((art, p) => {
    art.legs(p, 1)
    art.arm(p, true)
  })
  if (l.hold >= 0.89) grip(c, l, r, true)
  each((art, p) => {
    art.chest(p)
    art.legs(p, 0)
    art.head(p)
    art.arm(p, false)
  })
  if (l.hold >= 0.89) grip(c, l, r, false)
  c.restore()
}
