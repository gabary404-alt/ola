// A dry, close breath and shoes on wet concrete give way to the reflection
// off distant buildings. All audio is synthesized. No source clip or sample pack.
import { contact, duration, release, clamp, ease } from './choreography.mjs'
const rate = 48000,
  tau = 2 * Math.PI
export function soundtrack() {
  const length = rate * duration
  const tracks = [new Float32Array(length), new Float32Array(length)]
  let seed = 43214
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const noise = () => rand() * 2 - 1
  const pink = (freq, band = 1) => {
    // Energy-normalized biquad bandpass
    const a = Math.sin((tau * freq) / rate) / (2 * band),
      b = 1 / (1 + a),
      f = 2 * Math.cos((tau * freq) / rate) * b,
      k = (1 - a) * b
    let m = 0,
      n = 0,
      y = 0,
      z = 0
    return (x) => {
      const w = a * b * (x - n) + f * y - k * z
      n = m
      m = x
      z = y
      y = w
      return w * Math.sqrt(1 / a)
    }
  }
  const sine = Math.sin,
    fall = (x, seconds) => Math.exp(-x / seconds)
  function event(start, d, pan, sample) {
    const left = Math.sqrt((1 - pan) / 2),
      right = Math.sqrt((1 + pan) / 2)
    const begin = Math.floor(start * rate)
    for (let i = 0; i < d * rate && i + begin < length; i++) {
      const t = i / rate
      const value = sample(t, t / d) * clamp(i / 26) * clamp((d - t) * 240)
      tracks[0][begin + i] += value * left
      tracks[1][begin + i] += value * right
    }
  }
  function breath(start, d, pan, volume, pitch, exhale) {
    const throat = pink(((exhale ? 490 : 720) * pitch) / 119, 2.8),
      mouth = pink(((exhale ? 1100 : 1630) * pitch) / 118, 2.6),
      air = pink(3720, 1.2)
    let phase = 0
    event(start, d, pan, (t, u) => {
      const strength = exhale ? ease(0, 0.07, u) * (1 - ease(0.19, 1, u)) : Math.sin(pi * u) ** 1.3
      const q = noise(),
        f = pitch * (exhale ? 1 - 0.23 * u : 0.89 + 0.14 * u)
      phase += (tau * f * (1 + 0.015 * sine(t * 34) + 0.013 * q)) / rate
      const grained = exhale
        ? 0.41 * (sine(phase) + 0.47 * sine(2 * phase) + 0.33 * sine(3 * phase)) * (1 - u) ** 2
        : 0
      const gate = 1 + 0.08 * sine(43 * t) + 0.06 * sine(73 * t)
      return (grained + 0.47 * throat(q) + 0.295 * mouth(q) + 0.107 * air(q)) * volume * strength * gate
    })
  }
  function sole(at, strength, pan) {
    const grit = pink(1950, 1.3),
      slap = pink(370, 0.84),
      body = pink(128, 1.8)
    event(at, 0.41, pan, (t, u) => {
      const q = noise()
      return (
        strength *
        (0.53 * sine(tau * (68 * t + 1.71 * (1 - fall(t, 0.012)))) * fall(t, 0.046) +
          0.24 * body(q) * fall(t, 0.058) +
          0.25 * slap(q) * fall(t, 0.027) +
          0.205 * grit(q) * fall(t, 0.018))
      )
    })
    for (let j = 0; j < 54; j++) {
      const freq = 650 + rand() ** 2 * 3900
      const drop = pink(freq, rand() * 4 + 1.4)
      event(
        at + rand() ** 2 * 0.18,
        0.067,
        clamp(0.5 + pan / 2 + noise() * 0.14) * 2 - 1,
        (t) => strength * 0.047 * drop(noise()) * fall(t, 0.012),
      )
    }
  }
  function swoop(at, d, pan, gain, up) {
    const low = pink(153, 0.86),
      air = pink(927, 1.25),
      top = pink(4330, 1.73)
    event(at, d, pan, (t, u) => {
      const w = up ? u : 1 - u,
        a = noise(),
        p = Math.sin(pi * u) ** 1.7
      return (
        gain *
        p *
        (0.47 * low(a) +
          0.19 * air(a) * w +
          0.08 * w ** 2 * top(a) +
          0.42 * sine(tau * (up ? 37 + 79 * u : 142 - 61 * u) * t))
      )
    })
  }
  function thud(at, level, pan, tail) {
    const skin = pink(413, 1.7),
      spray = pink(2470, 1.4),
      room = pink(91, 2.4),
      bottom = pink(58, 3)
    event(at, tail, pan, (t, u) => {
      const q = noise()
      const drop = sine(tau * (42 * t + 2.35 * (1 - fall(t, 0.017)) + 4.4 * (1 - fall(t, 0.123))))
      const overtone = sine(tau * (87 * t + 2 * (1 - fall(t, 0.029))))
      const sub = drop * fall(t, 0.33) + 0.52 * overtone * fall(t, 0.23)
      const crack = (0.49 * skin(q) + 0.38 * spray(q)) * fall(t, 0.049) + 0.34 * q * fall(t, 0.012)
      const weight = 0.56 * room(q) * fall(t, 0.165) + 0.27 * bottom(q) * fall(t, 0.42)
      return level * (sub + weight + crack) * (1 - u ** 3)
    })
  }
  const pi = Math.PI
  for (const side of [-1, 1]) {
    const bed = pink(1130, 0.42),
      hiss = pink(6200, 1.4),
      wind = pink(144, 0.74)
    event(0, 8, 0.88 * side, (t) => {
      const q = noise(),
        a = 1 + 0.27 * sine((tau * t) / 4 + side)
      return 0.026 * wind(q) + a * (0.016 * bed(q) + 0.015 * hiss(q))
    })
  }
  // A faint, detuned city hum ducks under both bodies.
  event(
    0,
    8,
    0,
    (t) => 0.039 * sine(tau * 55 * t) + 0.026 * sine(tau * 82.5 * t) + 0.014 * sine(tau * 110.25 * t),
  )
  for (let j = 0; j < 123; j++) {
    const freq = 2300 + rand() * 4900,
      noiseBand = pink(freq, 2.4)
    event(
      rand() * 7.95,
      0.035,
      noise() * 0.95,
      (t) => 0.046 * (noiseBand(noise()) + 0.39 * sine(tau * freq * t)) * fall(t, 0.006),
    )
  }
  breath(0.035, 0.79, -0.49, 0.154, 97, true)
  breath(0.52, 0.65, 0.48, 0.102, 119, false)
  swoop(1.03, 0.44, 0.34, 0.09, false)
  sole(1.284, 0.41, 0.61)
  sole(1.39, 0.47, -0.63)
  breath(1.52, 0.47, 0.4, 0.106, 131, true)
  breath(1.68, 0.74, -0.33, 0.12, 117, false)
  sole(2.38, 0.52, -0.5)
  sole(2.465, 0.4, 0.49)
  swoop(2.21, 0.37, 0, 0.13, false)
  thud(2.68, 0.16, 0, 0.33)
  thud(2.934, 0.115, 0, 0.22)
  breath(2.78, 0.39, 0.31, 0.129, 113, false)
  sole(3.12, 0.62, -0.6)
  sole(3.175, 0.58, 0.54)
  sole(3.317, 0.56, -0.29)
  sole(3.414, 0.52, 0.27)
  swoop(3.02, 0.55, -0.59, 0.34, true)
  swoop(3.1, 0.54, 0.59, 0.36, true)
  thud(contact, 1.08, 0, 1.66)
  thud(contact + 0.037, 0.53, 0.12, 0.81)
  for (const [delay, vol, pan] of [
    [0.178, 0.28, -0.72],
    [0.276, 0.18, 0.7],
    [0.456, 0.105, -0.35],
    [0.68, 0.047, 0.5],
  ])
    thud(contact + delay, vol, pan, 0.75)
  for (const side of [-1, 1]) {
    swoop(contact + 0.047, 0.63, 0.82 * side, 0.205, false)
    // Sparse, pitched rain beads after the first wave of spray.
    for (let j = 0; j < 60; j++) {
      const freq = 810 + rand() ** 2 * 5100,
        d = 0.036 + 0.08 * rand()
      event(
        contact + 0.06 + rand() ** 2 * 0.82,
        d,
        side * rand(),
        (t) => 0.019 * sine(tau * freq * t * (1 + (0.009 * t) / d)) * fall(t, d * 0.25),
      )
    }
    event(
      contact + 0.011,
      1.43,
      0.6 * side,
      (t, u) => 0.04 * sine(tau * (1318 + side * 2) * t) * fall(t, 0.43),
    )
  }
  breath(4.18, 0.47, -0.31, 0.105, 130, true)
  breath(4.61, 0.49, 0.34, 0.123, 134, true)
  sole(4.82, 0.26, -0.1)
  breath(5.08, 0.72, -0.21, 0.145, 123, false)
  swoop(5.21, 0.93, 0.15, 0.2, true)
  thud(5.84, 0.19, 0.16, 0.2)
  thud(release, 0.69, 0, 1.08)
  swoop(6.123, 0.52, -0.47, 0.33, false)
  swoop(6.127, 0.53, 0.48, 0.31, false)
  sole(6.59, 0.56, 0.61)
  sole(6.62, 0.58, -0.62)
  sole(6.76, 0.51, 0.54)
  sole(6.79, 0.61, -0.61)
  breath(6.93, 0.82, 0.55, 0.141, 112, true)
  breath(7.21, 0.7, -0.5, 0.097, 108, false)
  sole(7.846, 0.13, -0.5)
  const buffer = new AudioBuffer({ sampleRate: rate, length, numberOfChannels: 2 })
  for (let k = 0; k < 2; k++) {
    const channel = buffer.getChannelData(k)
    let avg = 0
    for (let i = 0; i < length; i++) {
      const t = i / rate
      const pause = 1 - ease(3.455, 3.568, t) + ease(contact - 0.002, contact + 0.001, t)
      const end = ease(0, 0.014, t) * (1 - ease(7.985, 8, t))
      avg += 0.0019 * (tracks[k][i] - avg)
      channel[i] = Math.tanh((tracks[k][i] - avg) * 1.35) * 0.91 * pause * end
    }
  }
  return buffer
}
