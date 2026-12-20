import type { Chapter } from '../journal.ts'
import { moves } from '../training.ts'

// A four-second phrase for each round. The body section supplies the root
// note heard in Replay. All the voices are synthesized here, without samples.
export const seconds = 4
export const rate = 48000
export function scoreFilm(chapters: Chapter[]) {
  const pcm = new Float32Array(chapters.length * seconds * rate)
  const tau = Math.PI * 2
  function voice(at: number, f: number, length: number, amplitude: number, kind: 'bell' | 'pad' | 'pulse') {
    const offset = Math.round(at * rate),
      n = Math.min(Math.round(length * rate), pcm.length - offset)
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        x = i / n
      const phase = tau * f * t
      let v = 0
      if (kind === 'pad') {
        const env = Math.sin(Math.PI * x) ** 1.5
        v = env * (0.69 * Math.sin(phase) + 0.31 * Math.sin(phase * 1.004))
      } else if (kind === 'bell') {
        const env = (1 - Math.exp(-195 * t)) * Math.exp(-3.7 * x) * (1 - x * x)
        v = env * (0.78 * Math.sin(phase) + 0.17 * Math.sin(phase * 2.006) + 0.05 * Math.sin(phase * 3.01))
      } else {
        const env = Math.min(1, t * 205) * Math.exp(-7 * x) * (1 - x)
        v = env * Math.sin(phase + 4.8 * (1 - Math.exp(-56 * t)))
      }
      pcm[i + offset] += amplitude * v
    }
  }
  chapters.forEach(({ area, entry, record, sound: f }, index) => {
    const start = index * seconds,
      quiet = moves[entry.move].mobility
    voice(start, f / 2, 4.52, 0.14, 'pad')
    voice(start + 0.12, f * 0.75, 4.2, 0.076, 'pad')
    voice(start + 0.56, f, 3.6, 0.048, 'pad')
    const pattern = quiet
      ? [1, 0, 1.5, 0, 0, 2, 1.5, 0]
      : record
        ? [1, 1.5, 2, 0, 1.5, 2, 3, 2]
        : [1, 0, 1.5, 2, 0, 1.5, 1, 0]
    for (let j = 0; j < 8; j++) {
      const ratio = pattern[j]
      if (ratio)
        voice(start + 0.035 + j * 0.5, ratio * f, j === 0 ? 2.1 : 1.32, j === 0 ? 0.236 : 0.148, 'bell')
      if (!quiet && (j === 0 || j === 4 || (j === 7 && area !== 'Core')))
        voice(start + 0.005 + j * 0.5, f / 4, 0.37, 0.14, 'pulse')
    }
  })
  for (let k = 0; k < pcm.length; k++) {
    const fade = Math.min(1, k / (0.02 * rate), (pcm.length - k) / (0.33 * rate))
    pcm[k] = Math.tanh(pcm[k] * 1.45) * fade
  }
  return pcm
}
