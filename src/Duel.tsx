import { useEffect, useRef, useState } from 'react'
import { RotateCcw, Volume2 } from 'lucide-react'
import type { Studio } from './anatomy'

type Frame = { art: HTMLCanvasElement; x: number; y: number }
const colors = ['#58f8ff', '#ff955b']
function impact(c: AudioContext) {
  const start = c.currentTime
  for (const [pitch, end, duration, level] of [
    [176, 36, 0.61, 0.18],
    [740, 93, 0.086, 0.06],
    [440, 220, 0.9, 0.028],
    [659, 330, 1.12, 0.025],
  ]) {
    const osc = c.createOscillator(),
      gain = c.createGain()
    osc.frequency.setValueAtTime(pitch, start)
    osc.frequency.exponentialRampToValueAtTime(end, start + duration)
    gain.gain.setValueAtTime(0.001, start)
    gain.gain.exponentialRampToValueAtTime(level, start + 0.009)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain).connect(c.destination)
    osc.start()
    osc.stop(start + duration)
  }
}
function scene(g: CanvasRenderingContext2D, frames: Frame[], ms: number) {
  const t = Math.min(1, ms / 1550),
    delta = Math.max(0, (ms - 1550) / 1000),
    hit = ms >= 1550
  const frame = frames[Math.round(t * 32)]
  const pulse = hit ? Math.exp(-delta * 6) : 0
  g.save()
  g.fillStyle = '#0b0920'
  g.fillRect(0, 0, 1080, 540)
  g.translate(540 + Math.sin(ms * 0.12) * pulse * 9, 266 + Math.cos(ms * 0.12) * pulse * 5)
  const retreat = 78 * (1 - Math.exp(-delta * 4))
  for (let k = 0; k < 2; k++) {
    g.save()
    if (k) g.scale(-1, 1)
    const color = colors[k]
    const glow = g.createRadialGradient(-218, -20, 5, -218, -20, 430)
    glow.addColorStop(0, color + 'bb')
    glow.addColorStop(0.62, color + '41')
    glow.addColorStop(1, color + '00')
    g.fillStyle = glow
    g.fillRect(-560, -300, 820, 600)
    g.lineWidth = 1.4
    for (let j = 0; j < 50; j++) {
      const x = -(j * 79 + 1400 - ms * 0.45) % 760,
        y = ((j * 109) % 580) - 290
      g.strokeStyle = color + (j % 3 ? '42' : '90')
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x - 34 - (j % 6) * 21, y * 1.12)
      g.stroke()
    }
    const gap = hit ? retreat : 170 * Math.min(1, (1 - t) * 3.9)
    const zoom = 1 + 0.12 * (1 - t) + pulse * 0.09
    g.translate(-gap, 0)
    g.scale(zoom, zoom)
    g.shadowColor = color
    g.shadowBlur = 18
    g.drawImage(frame.art, -frame.x, -frame.y)
    g.shadowBlur = 0
    g.restore()
  }
  g.globalCompositeOperation = 'lighter'
  if (hit) {
    const wave = 1 - Math.exp(-delta * 3.6)
    g.lineWidth = 3 * (1 - wave)
    g.strokeStyle = 'rgba(178,225,255,' + (1 - wave) + ')'
    g.beginPath()
    g.arc(0, 0, 620 * wave, 0, Math.PI * 2)
    g.stroke()
    const burst = g.createRadialGradient(0, 0, 0, 0, 0, 40 + pulse * 380)
    burst.addColorStop(0, '#fff')
    burst.addColorStop(0.45, '#b090ff60')
    burst.addColorStop(1, '#8056fe00')
    g.fillStyle = burst
    g.fillRect(-460, -460, 920, 920)
    for (let j = 0; j < 148; j++) {
      const angle = j * 2.4,
        d = (60 + ((j * 83) % 710)) * wave
      const x = Math.cos(angle) * d,
        y = Math.sin(angle) * d + delta * delta * 37
      g.strokeStyle = colors[+(x > 0)]
      g.globalAlpha = Math.max(0, 1 - delta * 0.64)
      g.lineWidth = 1 + (j % 4)
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x * (1.22 - 0.13 * wave), y * (1.22 - 0.13 * wave))
      g.stroke()
    }
  }
  g.restore()
  const vignette = g.createLinearGradient(0, 320, 0, 540)
  vignette.addColorStop(0, '#09061e00')
  vignette.addColorStop(1, '#07031bfc')
  g.fillStyle = vignette
  g.fillRect(0, 320, 1080, 220)
  g.textAlign = 'center'
  g.font = 'italic 900 50px Arial'
  g.fillStyle = colors[0]
  g.fillText('YOU', 246, 486)
  g.fillStyle = colors[1]
  g.fillText('GHOST', 834, 486)
  if (delta > 0.12) {
    g.save()
    g.globalAlpha = Math.min(1, (delta - 0.12) * 5)
    g.fillStyle = 'white'
    g.shadowBlur = 22
    g.shadowColor = '#611fe6'
    g.font = 'italic 900 89px Arial'
    g.fillText('VS', 534, 294)
    g.restore()
  }
}

export function Duel({ studio }: { studio: Studio }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    play = useRef<() => void>(() => {})
  const [ready, set] = useState(false),
    [failed, fail] = useState(false)
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!
    const worker = new Worker(new URL('./model/duel.worker.ts', import.meta.url), { type: 'module' })
    const frames: Frame[] = []
    let id = 0,
      sound: AudioContext | undefined
    function run(replay = false) {
      cancelAnimationFrame(id)
      if (replay && typeof AudioContext !== 'undefined') {
        sound ??= new AudioContext()
        void sound.resume()
      }
      let start = 0,
        played = false
      function draw(now: number) {
        start ||= now
        const ms = now - start
        scene(ctx, frames, ms)
        if (ms >= 1550 && !played && sound) {
          impact(sound)
          played = true
        }
        if (ms < 3300) id = requestAnimationFrame(draw)
      }
      id = requestAnimationFrame(draw)
    }
    worker.onerror = () => fail(true)
    worker.onmessage = ({ data }) => {
      if (data.failed) {
        fail(true)
        return
      }
      const { k, x, y, buffer } = data
      const art = document.createElement('canvas')
      art.width = 600
      art.height = 540
      art.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(buffer), 600, 540), 0, 0)
      frames.push({ x, y, art })
      if (k === 0) scene(ctx, frames, 0)
      if (k === 32) {
        worker.terminate()
        set(true)
        play.current = () => run(true)
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) scene(ctx, frames, 3300)
        else run()
      }
    }
    worker.postMessage(studio)
    return () => {
      worker.terminate()
      cancelAnimationFrame(id)
      void sound?.close()
    }
  }, [studio])
  return (
    <div className="clash">
      {failed ? (
        <strong>YOU × GHOST</strong>
      ) : (
        <canvas
          ref={canvas}
          data-ready={ready || undefined}
          width="1080"
          height="540"
          aria-label="Your coach and Ghost meet in a fist bump"
        />
      )}
      {ready ? (
        <button aria-label="Replay clash with sound" onClick={() => play.current()}>
          <RotateCcw size={15} />
          <Volume2 size={15} />
        </button>
      ) : (
        !failed && <span>Calling Ghost…</span>
      )}
    </div>
  )
}
