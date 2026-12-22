import type { Look } from '../anatomy'

export type Location = NonNullable<Look['scene']>

export const descriptions: Record<Location, string> = {
  Studio: 'Sunlit loft',
  Rain: 'Midnight rooftop',
  Coast: 'Sunset surf',
  Snow: 'Alpine drift',
  Mountains: 'Dawn ridge',
  Space: 'Low orbit',
}

// Two independent channels, with a short crossfade wrapped around the loop.
// A small local buffer keeps playback independent of the network and renderer.
export function soundscape(ctx: AudioContext, world: Location) {
  const hz = 24000,
    seconds = 12,
    count = seconds * hz,
    overlap = hz / 2
  const buffer = ctx.createBuffer(2, count, hz)
  const tau = 2 * Math.PI
  for (let side = 0; side < 2; side++) {
    const channel = buffer.getChannelData(side)
    let fast = 0,
      slow = 0,
      bass = 0,
      low = 0,
      drop = 0,
      pitch = 0
    for (let n = 0; n < count + overlap; n++) {
      const t = n / hz,
        noise = Math.random() * 2 - 1
      fast += 0.46 * (noise - fast)
      slow += 0.12 * (noise - slow)
      bass += 0.025 * (noise - bass)
      low += 0.007 * (noise - low)
      const gust = 0.5 + 0.35 * Math.sin(t * 1.03 + side * 0.41) + 0.15 * Math.sin(t * 2.09 + side)
      const wind = bass - low
      const surf = 0.5 - 0.5 * Math.cos(t * 1.26 + 0.35 * side)
      let value: number
      switch (world) {
        case 'Coast':
          value = 0.32 * wind + 0.17 * slow * (0.27 + surf) + 0.072 * fast * surf ** 2
          break
        case 'Rain':
          if (Math.random() < 0.00083) {
            drop = 0.026 + Math.random() * 0.038
            pitch = 1150 + Math.random() * 2000
          }
          drop *= 0.996
          value =
            0.26 * wind +
            0.098 * fast +
            0.032 * noise +
            0.066 * gust * slow +
            drop * Math.sin(t * tau * pitch)
          break
        case 'Snow':
          value =
            (0.12 + 0.61 * gust) * wind +
            0.039 * fast * gust ** 2 +
            0.024 * Math.sin(t * tau * (178 + side) + 2 * gust) * gust
          break
        case 'Space':
          value =
            0.16 * low +
            0.042 * Math.sin(t * tau * 55) +
            0.022 * Math.sin(t * tau * (82.5 + side / 6)) +
            0.011 * Math.sin(t * tau * 220 + gust) * gust
          break
        case 'Mountains':
          value =
            (0.17 + 0.29 * gust) * wind +
            0.039 * slow +
            0.013 * Math.sin(t * tau * (294 + side / 3)) * surf ** 2
          break
        default:
          value =
            0.14 * low +
            0.04 * slow +
            0.017 * Math.sin(t * tau * (110 + side / 6)) +
            0.01 * Math.sin(t * tau * 165) * gust
      }
      const fade = n < overlap ? n / overlap : n < count ? 1 : 1 - (n - count) / overlap
      channel[n % count] += value * fade
    }
  }
  const source = ctx.createBufferSource(),
    volume = ctx.createGain()
  source.buffer = buffer
  source.loop = true
  source.connect(volume).connect(ctx.destination)
  volume.gain.setValueAtTime(0, ctx.currentTime)
  volume.gain.linearRampToValueAtTime(0.68, ctx.currentTime + 0.42)
  source.start()
  return () => {
    volume.gain.cancelScheduledValues(ctx.currentTime)
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.048)
    source.stop(ctx.currentTime + 0.26)
    source.onended = () => {
      source.disconnect()
      volume.disconnect()
    }
  }
}
