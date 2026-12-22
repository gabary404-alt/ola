// One continuous take. Joint destinations in stage units, left fighter local space.
// Time, hip, spine lean, chin pitch, lead and trailing heels, front and far wrist
// relative to the shoulder, finger opening. Heels stay in place between plants.
const keys = [
  [0, -546, 397, 8, 8, -474, 628, -626, 628, 17, 175, 114, 118, 0.12],
  [0.44, -546, 394, 7, 5, -474, 628, -626, 628, 10, 174, 109, 117, 0.06],
  [0.85, -540, 399, 10, -2, -474, 628, -626, 628, 22, 168, 120, 100, 0],
  [1.12, -560, 415, 14, 1, -474, 628, -636, 594, -6, 170, 144, 74, 0.1],
  [1.39, -591, 432, 19, 3, -474, 628, -734, 628, -37, 167, 142, 25, 0.56],
  [1.54, -601, 452, 25, 9, -474, 628, -734, 628, -56, 158, 126, 16, 0.65],
  [1.85, -600, 445, 23, 7, -474, 628, -734, 628, -68, 151, 94, -6, 0.23],
  [2.17, -626, 468, 30, 10, -485, 592, -755, 604, -98, 130, 131, 9, 0.06],
  [2.38, -630, 480, 43, 18, -502, 628, -777, 628, -157, 38, 165, 42, 0.8],
  [2.51, -623, 488, 53, 21, -502, 628, -792, 628, -170, 18, 145, 93, 0.9],
  [2.8, -638, 485, 50, 6, -502, 628, -792, 628, -173, 17, 134, 85, 0.35],
  [2.99, -647, 483, 49, 3, -502, 628, -792, 628, -170, 20, 129, 69, 0.24],
  [3.12, -605, 480, 57, 5, -502, 628, -792, 628, -179, 29, 116, 23, 0.32],
  [3.23, -533, 444, 59, 6, -502, 628, -707, 580, -73, 115, 34, 95, 0.1],
  [3.32, -465, 434, 55, 4, -502, 624, -509, 534, 76, 88, -125, 70, 0],
  [3.41, -411, 453, 53, 1, -565, 572, -298, 628, 147, 16, -134, 71, 0.13],
  [3.51, -383, 438, 47, 0, -536, 557, -298, 628, 139, 29, -21, 137, 0.47],
  [3.62, -358, 430, 47, 2, -487, 598, -270, 614, 141, 38, 120, -22, 1],
  [3.74, -321, 420, 38, 6, -416, 628, -172, 628, 155, 48, 161, -22, 1],
  [3.8, -274, 417, 35, 9, -411, 628, -158, 628, 169, 44, 172, -25, 1],
  [3.89, -284, 432, 43, 21, -433, 628, -165, 628, 169, 44, 172, -25, 1],
  [4.11, -277, 421, 40, 13, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [4.58, -282, 420, 38, 6, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [4.87, -281, 431, 43, 14, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [5.13, -277, 417, 38, 2, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [5.51, -281, 418, 38, 1, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [5.84, -284, 433, 45, 16, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [6.03, -280, 438, 47, 18, -435, 628, -165, 628, 169, 44, 172, -25, 1],
  [6.135, -270, 404, 32, -4, -428, 628, -165, 628, 161, 51, 169, -17, 1],
  [6.25, -322, 369, 15, -13, -338, 524, -270, 591, 149, 64, 157, -10, 1],
  [6.43, -442, 344, -6, -9, -550, 542, -308, 524, 106, 132, 153, 9, 0.93],
  [6.62, -551, 422, 2, 5, -626, 628, -411, 565, 49, 161, 165, 49, 0.66],
  [6.79, -576, 481, 36, 24, -717, 628, -449, 628, -91, 148, 157, 98, 1],
  [6.97, -566, 473, 34, 18, -717, 628, -449, 628, -76, 137, 148, 76, 0.86],
  [7.23, -553, 449, 26, 15, -714, 628, -449, 628, -37, 157, 127, 52, 0.19],
  [7.51, -552, 424, 16, 11, -700, 601, -474, 628, 4, 163, 128, 89, 0.08],
  [7.71, -546, 411, 10, 8, -636, 611, -474, 628, 32, 165, 128, 109, 0.07],
  [7.85, -546, 400, 9, 9, -626, 628, -474, 628, 21, 178, 119, 116, 0.14],
  [8, -546, 397, 8, 8, -626, 628, -474, 628, 17, 175, 114, 118, 0.12],
]
export const clamp = (x) => Math.max(0, Math.min(x, 1))
export const ease = (a, b, t) => {
  const v = clamp((t - a) / (b - a))
  return v * v * (3 - 2 * v)
}
export const bell = (t, centre, duration) => Math.exp(-(((t - centre) / duration) ** 2))
// Monotone cubics keep the feet still and carry velocity between moving poses.
function curve(table, t) {
  let k = 1
  while (k < table.length - 1 && table[k][0] < t) k++
  const a = table[k - 1],
    b = table[k],
    before = table[k - 2] || a,
    after = table[k + 1] || b
  const dt = b[0] - a[0],
    u = clamp((t - a[0]) / dt)
  return a.map((v, i) => {
    const delta = b[i] - v
    if (!delta) return v
    const slope = (l, m, r) => {
      const x = (m[i] - l[i]) / (m[0] - l[0]),
        y = (r[i] - m[i]) / (r[0] - m[0])
      return x * y > 0 ? (2 * x * y) / (x + y) : 0
    }
    return (
      v +
      delta * u * u * (3 - 2 * u) +
      dt * u * (1 - u) * ((1 - u) * slope(before, a, b) - u * slope(a, b, after))
    )
  })
}
export const contact = 3.8,
  release = 6.135,
  // Lock both pairs of hands just as the spray clears their eyes.
  // This timestamp lands on the same frame in both the 24 and 48 fps renders.
  holdAt = 97 / 24,
  duration = 5
export function pose(time, side) {
  const shift =
    0.115 * bell(time, 1.4, 0.48) -
    0.085 * bell(time, 2.5, 0.31) +
    0.04 * bell(time, 3.28, 0.13) +
    0.034 * bell(time, 6.7, 0.2)
  const t = time + (side < 0 ? shift : 0)
  const [, x, y, lean, angle, px, py, qx, qy, wx, wy, fx, fy, open] = curve(keys, t)
  const hold = ease(contact - 0.055, contact, time) * (1 - ease(release, release + 0.065, time))
  const strain = hold * (1 - ease(5.99, release, time))
  const jitter = strain * (0.52 * Math.sin(48 * t) + 0.33 * Math.sin(81 * t))
  const drive =
    strain * (17 * bell(t, 4.47, 0.31) - 19 * bell(t, 4.97, 0.19) + 9 * bell(t, 5.51, 0.24) + jitter)
  // The red athlete commits first. In the lock, each loads their own
  // shoulder and the shared point of leverage moves between them.
  const test =
    (side < 0 ? bell(t, 0.66, 0.47) + 0.56 * bell(t, 2.05, 0.52) : bell(t, 1.92, 0.39)) * ease(0, 0.45, time)
  const gather = bell(t, 2.72, 0.3)
  const exert =
    strain *
    (side > 0
      ? bell(t, 4.36, 0.31) - 0.53 * bell(t, 4.93, 0.17)
      : bell(t, 4.91, 0.21) - 0.54 * bell(t, 4.45, 0.36))
  const impact = bell(t, 3.91, 0.11),
    twist = bell(t, 6.46, 0.18) * side
  const a =
    ((lean + drive * side * 0.19 + jitter * 0.62 + exert * 3.2 + 3.8 * test + twist * 8) * Math.PI) / 180
  const hip = [x + drive * side * 0.31 + test * 7, y + jitter * side + exert * 5 + test * 5],
    sh = [hip[0] + Math.sin(a) * 153, hip[1] - Math.cos(a) * 153]
  const lockX = drive * side,
    lockY = y - 153 * Math.cos((lean * Math.PI) / 180) + jitter * 1.5
  const wrench = strain * (12 * bell(t, 4.31, 0.31) - 9 * bell(t, 4.92, 0.24) + 6 * bell(t, 5.55, 0.18))
  const near = [
    sh[0] + wx * (1 - hold) + (lockX - 22 - sh[0]) * hold,
    sh[1] + wy * (1 - hold) + (lockY + 52 + drive * 0.29 - sh[1]) * hold,
  ]
  const far = [
    sh[0] + fx * (1 - hold) + (lockX - 14 - sh[0]) * hold,
    sh[1] + fy * (1 - hold) + (lockY - 25 - drive * 0.24 - sh[1]) * hold,
  ]
  near[0] += test * 46 + twist * 27 + wrench * side
  near[1] -= test * 36 + twist * 20 + strain * (2 + drive * 0.26) - side * wrench * 0.38
  far[0] += test * 6 - twist * 33 - wrench * 0.55 * side
  far[1] += -test * 35 + twist * 21 + strain * (6 + wrench * 0.4) - side * wrench * 0.31
  const pitch =
    ((angle +
      drive * side * 0.24 +
      jitter * 0.65 +
      exert * 7 +
      4.1 * test +
      twist * 9 +
      (side < 0 ? 6 : -2) * bell(t, 4.4, 0.39) -
      gather * side * 4) *
      Math.PI) /
    180
  return {
    time,
    side,
    hip,
    sh,
    a,
    pitch,
    feet: [
      [px, py],
      [qx, qy],
    ],
    open: clamp(open + 0.6 * bell(t, side < 0 ? 1.02 : 0.67, 0.22)),
    near,
    far,
    hold,
    drive,
    exert,
    impact,
  }
}
// The landing restores the original lead foot.
for (const row of keys) if (row[0] >= 6.43) row.splice(5, 4, ...row.slice(7, 9), ...row.slice(5, 7))
const camera = [
  [0, 1.045, 399, 0],
  [0.93, 1.105, 380, -0.012],
  [1.6, 0.954, 396, 0.011],
  [2.42, 0.907, 421, 0.025],
  [2.95, 0.863, 433, 0.016],
  [3.13, 0.85, 440, 0.013],
  [3.44, 1.25, 393, -0.016],
  [3.69, 1.68, 349, -0.028],
  [3.8, 2.37, 301, -0.041],
  [3.92, 2.69, 330, -0.016],
  [4.19, 2.55, 306, 0.006],
  [4.83, 2.78, 324, 0.032],
  [5.26, 2.91, 300, 0.008],
  [5.68, 3, 313, -0.025],
  [6.02, 2.66, 344, -0.03],
  [6.135, 2.24, 281, -0.008],
  [6.37, 1.23, 317, 0.033],
  [6.82, 0.956, 432, 0.008],
  [7.23, 0.963, 418, 0],
  [8, 1.045, 399, 0],
]
export function lens(t) {
  const [, zoom, y, roll] = curve(camera, t)
  const kick = (at) => Math.exp(-Math.max(0, t - at) * 15) * (t > at ? 1 : 0) * Math.sin((t - at) * 72)
  const vibration = kick(contact) + kick(release) * 0.66 + kick(6.79) * 0.54
  return { zoom, y: y + vibration * 9, x: pose(t, 1).drive * 0.57 + vibration * 3, roll }
}
