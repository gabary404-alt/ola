import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
  canEncodeAudio,
  canEncodeVideo,
} from 'mediabunny'
import { width, height, makeDesign, type FilmOptions } from './design'
import { rate, scoreFilm, seconds } from './sound'
import type { Chapter } from '../journal'

const fps = 24
const framesPerRound = fps * seconds
const formats = [
  { ext: 'mp4', video: 'avc', audio: 'aac' },
  { ext: 'webm', video: 'vp9', audio: 'opus' },
  { ext: 'webm', video: 'vp8', audio: 'opus' },
] as const

async function compatibleFormat(music: boolean) {
  if (typeof VideoEncoder === 'undefined') return
  for (const candidate of formats) {
    try {
      if (!(await canEncodeVideo(candidate.video, { width, height, bitrate: 3200000 }))) continue
      if (
        music &&
        (!globalThis.AudioEncoder ||
          !(await canEncodeAudio(candidate.audio, { sampleRate: rate, numberOfChannels: 1, bitrate: 96000 })))
      )
        continue
      return candidate
    } catch {
      continue
    }
  }
}

export async function renderFilm(
  chapters: Chapter[],
  opts: FilmOptions,
  music: boolean,
  signal: AbortSignal,
  progress: (p: number) => void,
) {
  const format = await compatibleFormat(music)
  if (!format)
    throw new Error(
      music
        ? 'Video with sound isn’t available here. Try turning off music or save a picture.'
        : 'This browser can’t make video here. You can still save a picture.',
    )
  signal.throwIfAborted()
  const canvas = document.createElement('canvas')
  const paint = await makeDesign(canvas, opts)
  const target = new BufferTarget()
  const output = new Output({
    format: format.ext === 'mp4' ? new Mp4OutputFormat() : new WebMOutputFormat(),
    target,
  })
  const video = new CanvasSource(canvas, { codec: format.video, bitrate: 3200000, keyFrameInterval: 2 })
  output.addVideoTrack(video, { frameRate: fps })
  const audio = music ? new AudioBufferSource({ codec: format.audio, bitrate: 96000 }) : undefined
  if (audio) output.addAudioTrack(audio)
  try {
    await output.start()
    signal.throwIfAborted()
    if (audio) {
      const samples = scoreFilm(chapters)
      const buffer = new AudioBuffer({ length: samples.length, numberOfChannels: 1, sampleRate: rate })
      buffer.getChannelData(0).set(samples)
      await audio.add(buffer)
      audio.close()
    }
    let last = performance.now()
    const total = chapters.length * framesPerRound
    for (let f = 0; f < total; f++) {
      signal.throwIfAborted()
      const i = Math.floor(f / framesPerRound)
      paint(chapters[i], i, chapters.length, (f % framesPerRound) / framesPerRound)
      await video.add(f / fps, 1 / fps, { keyFrame: f % framesPerRound === 0 })
      if (performance.now() - last > 80) {
        progress(Math.floor((99 * (f + 1)) / total))
        await new Promise((resolve) => setTimeout(resolve, 0))
        last = performance.now()
      }
    }
    video.close()
    await output.finalize()
    if (!target.buffer?.byteLength) throw new Error('Empty video')
    return { ext: format.ext, blob: new Blob([target.buffer], { type: 'video/' + format.ext }) }
  } catch (error) {
    await output.cancel().catch(() => {})
    throw error
  }
}
