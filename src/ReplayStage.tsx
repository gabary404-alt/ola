import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Rotate3D, RotateCcw } from 'lucide-react'
import { type Look } from './anatomy'
import { visited, type Chapter } from './journal'
import { clamp, loadBase, type Base } from './model/skin'
import { assemble, cameraFor, facing, pick, straight } from './model/map'
import { render, paintSurface, type Surface } from './model/renderer'
import { starPositions, starPaths, type Star } from './model/stars'

type Props = { frames: Chapter[]; index: number; look: Look; go: (n: number) => void; pause: () => void }
export default function ReplayStage({ frames, index, look, go, pause }: Props) {
  const [base, load] = useState<Base>(),
    [error, fail] = useState(false)
  const [pins, setPins] = useState<Star[]>([])
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [moving, motion] = useState(false)
  const [reset, home] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const model = useMemo(() => base && assemble(base, look), [base, look.build, look.definition, look.frame])
  const active = frames[index]
  const marks = useMemo(() => visited(frames, index), [frames, index])
  const { w, h } = size
  const [orbit, rotate] = useState(() => straight(facing(active.area)))
  const latest = useRef(orbit),
    animation = useRef(0),
    surface = useRef<Surface | undefined>(undefined)
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null)
  function turn(yaw: number, pitch: number) {
    const o = { ...straight(yaw), pitch: clamp(pitch, -1.32, 1.32) }
    latest.current = o
    rotate(o)
  }
  useLayoutEffect(() => {
    const el = canvas.current!
    let live = true
    loadBase()
      .then((r) => {
        if (live) load(r)
      })
      .catch(() => {
        if (live) fail(true)
      })
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    const watch = new ResizeObserver(measure)
    measure()
    watch.observe(el)
    return () => {
      watch.disconnect()
      live = false
    }
  }, [])
  useEffect(() => {
    const from = latest.current
    const target = facing(active.area)
    const delta = Math.atan2(Math.sin(target - from.yaw), Math.cos(target - from.yaw))
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : Math.abs(delta) < 0.02
        ? 0
        : 540
    const start = performance.now()
    function loop(now: number) {
      const t = duration ? clamp((now - start) / duration) : 1
      const u = t * t * (3 - 2 * t)
      turn(from.yaw + delta * u, from.pitch * (1 - u))
      motion(t < 1)
      if (t < 1) animation.current = requestAnimationFrame(loop)
    }
    loop(start)
    return () => cancelAnimationFrame(animation.current)
  }, [active.entry.id, active.area, reset])
  useLayoutEffect(() => {
    if (!model || !w || !h) return
    const el = canvas.current!
    const scale = Math.min(moving ? 1 : 1.85, Math.sqrt((moving ? 143000 : 795000) / (w * h)))
    const view = cameraFor(model, orbit, w / h)
    view.height *= 1.045
    const shot = render(
      model.athlete,
      model.stage,
      view,
      Math.round(w * scale),
      Math.round(h * scale),
      {
        hair: look.hair,
        selected: active.area,
        week: new Set(marks.keys()),
        journey: active.record ? 'record' : 'session',
      },
      moving,
    )
    surface.current = shot
    paintSurface(el, shot)
    el.dataset.ready = 'true'
    setPins(starPositions(shot, marks, w, h))
  }, [model, w, h, orbit, moving, active, marks, look.hair])
  const paths = starPaths(pins, w, h)
  const point = pins.find((p) => p.step === index)
  const left = !!point && point.x >= w / 2
  const tip = point && clamp(point.y, 26, h - 25)
  const lead = point ? clamp((left ? 0.2 : 0.8) * w, 58, w - 58) : 0
  return (
    <div className={'replay-stage' + (active.record ? ' gold' : '')}>
      <div className="stellar-halo" />
      <div className="stellar-ground" />
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label="Your training timeline in 3D. Rotate with the arrow keys or drag. Select a glowing point to revisit a round."
        onKeyDown={(e) => {
          if (!e.key.startsWith('Arrow')) return
          pause()
          e.preventDefault()
          cancelAnimationFrame(animation.current)
          motion(false)
          turn(
            orbit.yaw + (e.key === 'ArrowLeft' ? -0.32 : e.key === 'ArrowRight' ? 0.32 : 0),
            orbit.pitch + (e.key === 'ArrowDown' ? 0.24 : e.key === 'ArrowUp' ? -0.24 : 0),
          )
        }}
        onPointerDown={(e) => {
          pause()
          cancelAnimationFrame(animation.current)
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, y: e.clientY, yaw: orbit.yaw, pitch: orbit.pitch, moved: false }
        }}
        onPointerMove={(e) => {
          const a = drag.current
          if (!a) return
          const dx = e.clientX - a.x,
            dy = e.clientY - a.y
          if (!a.moved && Math.hypot(dx, dy) < 5) return
          a.moved = true
          motion(true)
          turn(a.yaw + (dx * 4.8) / w, a.pitch + (dy * 3.5) / h)
        }}
        onPointerUp={(e) => {
          if (drag.current && !drag.current.moved && surface.current) {
            const r = e.currentTarget.getBoundingClientRect()
            const z = pick(surface.current, (e.clientX - r.left) / w, (e.clientY - r.top) / h, 5)
            if (z && marks.has(z)) go(marks.get(z)!)
          }
          drag.current = null
          motion(false)
        }}
        onLostPointerCapture={() => {
          drag.current = null
          motion(false)
        }}
      />
      {(!base || error) && (
        <div className="stellar-loading">
          {error ? 'The model couldn’t load. The timeline is still available.' : 'Opening your replay…'}
        </div>
      )}
      <svg className="star-links" aria-hidden="true" width={w} height={h}>
        {paths.map((path, k) => (
          <path
            key={k}
            d={path}
            fill="none"
            stroke="#e9dcff"
            opacity=".72"
            strokeWidth="1.3"
            strokeDasharray="2 5"
            strokeLinecap="round"
          />
        ))}
        {point && !moving && (
          <path
            d={'M ' + point.x + ' ' + point.y + ' L ' + lead + ' ' + tip}
            stroke="var(--flash)"
            strokeWidth="1.3"
            opacity=".88"
          />
        )}
      </svg>
      {pins.map((p) => (
        <button
          key={p.zone}
          aria-label={'Revisit ' + p.zone}
          title={p.zone}
          onClick={() => go(p.step)}
          className={'star-btn' + (p.step === index ? ' lit' : '')}
          style={{ left: p.x, top: p.y }}
        >
          <i />
        </button>
      ))}
      {point && !moving && (
        <div className="star-name" style={{ left: lead, top: tip }}>
          {active.area}
        </div>
      )}
      <div className="orbit-legend">
        <Rotate3D size={15} />
        Drag to orbit
      </div>
      <button
        className="stellar-recenter"
        title="Recenter on this round"
        aria-label="Recenter on this round"
        onClick={() => home((v) => v + 1)}
      >
        <RotateCcw size={17} />
      </button>
    </div>
  )
}
