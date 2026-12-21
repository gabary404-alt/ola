import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import {
  Check,
  Crosshair,
  Hand,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Rotate3D,
  RotateCcw,
  ScanSearch,
  Search,
  Shirt,
  X,
} from 'lucide-react'
import {
  areas,
  betweenLooks,
  body,
  defaultLook,
  focusColor,
  hairStyles,
  sections,
  skinColors,
  type Focus,
  type Look,
  type Studio,
} from './anatomy'
import { loadBase, clamp, type Base } from './model/skin'
import { paintSurface, render, type Surface } from './model/renderer'
import {
  assemble,
  cameraFor,
  facing,
  markers,
  pick,
  straight,
  zoomAt,
  type Orbit,
  type Pin,
} from './model/map'
import { areaMatches, maxStops } from './journal'
import './atlas.css'

type Select = (z: Focus) => void
type ViewProps = {
  base: Base
  look: Look
  zone: Focus
  select?: Select
  week?: Set<Focus>
  route?: Focus[]
  compact?: boolean
  kit?: boolean
}
type Point = { x: number; y: number }
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Explorer({ base, look, zone, select, week, compact, route, kit }: ViewProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const model = useMemo(() => assemble(base, look), [base, look.frame, look.definition, look.build])
  const [orbit, update] = useState<Orbit>(() => straight(facing(zone)))
  const [drag, dragging] = useState(false),
    [pan, setPan] = useState(false)
  const [size, measure] = useState({ w: 0, h: 0 })
  const [pins, label] = useState<Pin[]>([])
  const [hover, hint] = useState<Point & { zone: Focus }>()
  const frame = useRef<Surface | null>(null),
    animation = useRef(0),
    wheelTimer = useRef(0)
  const pointers = useRef(new Map<number, Point>()),
    anchor = useRef({ x: 0, y: 0, moved: false, pan: false })
  const { w, h } = size
  const view = cameraFor(model, orbit, w && h ? w / h : 1)
  const top = useRef({ orbit, span: view.height })
  top.current = { orbit, span: view.height }
  function stop() {
    cancelAnimationFrame(animation.current)
    clearTimeout(wheelTimer.current)
  }
  function fly(target: Orbit) {
    stop()
    hint(undefined)
    setPan(false)
    const start = performance.now()
    const yaw = Math.atan2(Math.sin(target.yaw - orbit.yaw), Math.cos(target.yaw - orbit.yaw))
    if (reduced() || target.pivot || orbit.pivot || Math.abs(yaw) + Math.abs(orbit.pitch) < 0.01) {
      update(target)
      dragging(false)
      return
    }
    dragging(true)
    const step = (now: number) => {
      const u = clamp((now - start) / 430),
        p = u * u * (3 - 2 * u)
      if (u === 1) {
        update(target)
        dragging(false)
        return
      }
      update({
        yaw: orbit.yaw + yaw * p,
        pitch: orbit.pitch * (1 - p),
        dx: orbit.dx * (1 - p),
        dy: orbit.dy * (1 - p),
        zoom: orbit.zoom + (1 - orbit.zoom) * p,
      })
      animation.current = requestAnimationFrame(step)
    }
    animation.current = requestAnimationFrame(step)
  }
  useLayoutEffect(() => {
    const el = canvas.current!
    const resize = () => measure({ w: el.clientWidth, h: el.clientHeight })
    const observer = new ResizeObserver(resize)
    observer.observe(el)
    resize()
    function wheel(e: WheelEvent) {
      const { orbit: o, span } = top.current
      const rect = el.getBoundingClientRect()
      const x = e.clientX - rect.left,
        y = e.clientY - rect.top
      // Leave the page scrollable beside the figure at normal scale.
      if (o.zoom === 1 && !pickAt(x / rect.width, y / rect.height, 6) && !e.ctrlKey) return
      if (o.zoom === 1 && e.deltaY > 0) return
      e.preventDefault()
      stop()
      hint(undefined)
      const z = zoomAt(
        o,
        Math.exp(-clamp(e.deltaY, -150, 150) * 0.0028),
        span,
        (x - rect.width * 0.5) / rect.height,
        0.5 - y / rect.height,
      )
      top.current = { orbit: z, span: (span * o.zoom) / z.zoom }
      update(z)
      dragging(true)
      wheelTimer.current = window.setTimeout(() => dragging(false), 125)
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      stop()
      observer.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  const stamp = week ? [...week].join('|') : route ? 'route-' + route.join('|') : undefined
  useLayoutEffect(() => {
    if (!w || !h) return
    let raf = requestAnimationFrame(() => {
      const pixels = drag ? 160000 : compact ? 540000 : 1010000
      const scale = Math.min(drag ? 1 : Math.max(1.7, devicePixelRatio), Math.sqrt(pixels / (w * h)))
      const s = render(
        model.athlete,
        model.stage,
        view,
        Math.max(1, Math.round(w * scale)),
        Math.max(1, Math.round(h * scale)),
        {
          scanner: !compact,
          selected: zone,
          week: week ?? (route ? new Set(route) : undefined),
          planning: !!route,
          accent: look.accent,
          hair: look.hair,
          coach: kit,
          personal: kit ? look : undefined,
        },
        drag,
      )
      frame.current = s
      if (!canvas.current) return
      paintSurface(canvas.current, s)
      canvas.current.dataset.ready = 'true'
      if (!compact && !drag) label(markers(s, orbit, zone, w, h))
    })
    return () => cancelAnimationFrame(raf)
  }, [model, w, h, look.accent, look.hair, look.skin, orbit, drag, zone, stamp, compact, kit])
  function pickAt(u: number, v: number, tolerance = 0) {
    const s = frame.current
    return s
      ? pick(s, u, v, Math.round((tolerance * s.height) / (canvas.current?.clientHeight || 1)))
      : undefined
  }
  function zoom(factor: number) {
    stop()
    dragging(false)
    hint(undefined)
    if (orbit.zoom * factor <= 1 || !orbit.pivot) setPan(false)
    update(zoomAt(orbit, factor, view.height))
  }
  function focus() {
    if (orbit.pivot === zone) {
      fly(straight(facing(zone)))
      return
    }
    const large = ['Lats', 'Calves', 'Quads', 'Hamstrings', 'Core'].includes(zone)
    fly({ ...straight(facing(zone)), zoom: large ? 2.45 : 3.35, pivot: zone })
  }
  function handleMove(e: PointerEvent<HTMLCanvasElement>) {
    const map = pointers.current
    const p = map.get(e.pointerId),
      x = e.clientX,
      y = e.clientY
    if (!p) {
      if (compact || drag || e.pointerType !== 'mouse') return
      const r = e.currentTarget.getBoundingClientRect(),
        u = x - r.left,
        v = y - r.top
      const z = pickAt(u / r.width, v / r.height)
      hint(z ? { x: u, y: v, zone: z } : undefined)
      return
    }
    const motion = anchor.current
    if (!motion.moved && Math.hypot(x - motion.x, y - motion.y) < 5) return
    motion.moved = true
    dragging(true)
    hint(undefined)
    map.set(e.pointerId, { x, y })
    const dx = x - p.x,
      dy = y - p.y
    if (map.size > 1) {
      const q = [...map.entries()].find(([k]) => k !== e.pointerId)![1]
      const ratio = Math.hypot(q.x - x, q.y - y) / Math.max(1, Math.hypot(q.x - p.x, q.y - p.y))
      const r = e.currentTarget.getBoundingClientRect()
      const u = ((x + q.x) / 2 - r.left - w / 2) / h,
        v = (h / 2 - (y + q.y) / 2 + r.top) / h
      update((o) => {
        const span = (view.height * orbit.zoom) / o.zoom
        return zoomAt(
          { ...o, dx: o.dx + (dx * 0.5 * span) / h, dy: o.dy - (dy * 0.5 * span) / h },
          ratio,
          span,
          u,
          v,
        )
      })
    } else if (motion.pan || pan) {
      update((o) => ({
        ...o,
        dx: clamp(o.dx + (dx * view.height) / h, -83, 83),
        dy: clamp(o.dy - (dy * view.height) / h, -132, 132),
      }))
    } else {
      update((o) => ({
        ...o,
        yaw: o.yaw + (dx * 3.93) / w,
        pitch: clamp(o.pitch + (dy * 3.6) / h, -Math.PI / 2, Math.PI / 2),
      }))
    }
  }
  function end(e: PointerEvent<HTMLCanvasElement>) {
    const points = pointers.current
    if (!points.has(e.pointerId)) return
    points.delete(e.pointerId)
    if (points.size) return
    dragging(false)
    const a = anchor.current
    if (e.type === 'pointerup' && !a.moved && !a.pan && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 6) {
      const r = e.currentTarget.getBoundingClientRect()
      const z = pickAt(
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
        e.pointerType === 'touch' ? 8 : 2,
      )
      if (z) {
        hint(undefined)
        select?.(z)
      }
    }
  }
  const rear = Math.cos(orbit.yaw) < 0
  const defaultView = orbit.zoom === 1 && Math.abs(orbit.pitch) < 0.2 && !orbit.dy
  const showPins = !compact && !drag && !week
  const colour = focusColor[look.accent]
  const reset = () => fly(straight())
  return (
    <>
      <div className="flip">
        {['Front', 'Back'].map((v, i) => (
          <button key={v} aria-pressed={rear === !!i} onClick={() => fly(straight(i * Math.PI))}>
            {v}
          </button>
        ))}
      </div>
      <div className="field">
        {!compact && defaultView && (
          <>
            <div className="gantry" aria-hidden="true">
              <i />
              <i />
            </div>
            <div className="plinth" aria-hidden="true">
              <i />
            </div>
          </>
        )}
        {defaultView && <div className="floor" />}
        <canvas
          ref={canvas}
          tabIndex={0}
          role="img"
          aria-label="Interactive 3D body. Drag or use arrow keys to rotate. Use plus and minus to zoom. Choose a muscle with All areas."
          data-zoom={orbit.zoom.toFixed(2)}
          data-pitch={orbit.pitch.toFixed(2)}
          style={{ cursor: pan ? 'move' : hover ? 'pointer' : 'grab' }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            stop()
            hint(undefined)
            e.currentTarget.setPointerCapture(e.pointerId)
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
            anchor.current = {
              x: e.clientX,
              y: e.clientY,
              pan: e.shiftKey || e.button === 2,
              moved: pointers.current.size > 1,
            }
          }}
          onPointerMove={handleMove}
          onPointerLeave={() => hint(undefined)}
          onPointerUp={end}
          onPointerCancel={end}
          onLostPointerCapture={end}
          onKeyDown={(e) => {
            if (e.key === 'Home') reset()
            else if (e.key === '+' || e.key === '=') zoom(1.35)
            else if (e.key === '-') zoom(1 / 1.35)
            else if (e.key.startsWith('Arrow')) {
              stop()
              dragging(false)
              hint(undefined)
              const x = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
              const y = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
              update((o) =>
                e.shiftKey
                  ? {
                      ...o,
                      dx: clamp(o.dx + x * view.height * 0.1, -83, 83),
                      dy: clamp(o.dy - y * view.height * 0.1, -132, 132),
                    }
                  : {
                      ...o,
                      yaw: o.yaw + (x * Math.PI) / 12,
                      pitch: clamp(o.pitch + (y * Math.PI) / 12, -Math.PI / 2, Math.PI / 2),
                    },
              )
            } else return
            e.preventDefault()
          }}
        />
        {!compact && defaultView && !reduced() && (
          <div key={zone + '-' + rear} className="scan-beam" aria-hidden="true" />
        )}
        {showPins &&
          pins.map((p) => {
            const edge = p.right ? w - w * 0.15 : w * 0.15
            const handle = p.right ? Math.max(p.x, edge - 26) : Math.min(p.x, edge + 26)
            const active = zone === p.zone
            const step = route?.indexOf(p.zone) ?? -1
            return (
              <div
                key={p.zone}
                className={'pin ' + (p.right ? 'right' : 'left') + (active ? ' active' : '')}
                style={{ top: p.top, '--mark': colour } as CSSProperties}
              >
                <svg className="map-line" width={w} height={h} style={{ top: -p.top }} aria-hidden="true">
                  <path
                    d={'M ' + edge + ' ' + p.top + ' H ' + handle + ' L ' + p.x + ' ' + p.y}
                    stroke={active ? '#a1fcff' : '#aac5ed99'}
                    strokeWidth={active ? 1.8 : 1}
                    fill="none"
                  />
                  <circle cx={p.x} cy={p.y} r="9" fill={active ? colour : '#9591b3'} opacity=".22" />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="5"
                    stroke="white"
                    strokeWidth="2"
                    fill={active ? colour : '#9993b5'}
                  />
                </svg>
                <button aria-pressed={active} onClick={() => select?.(p.zone)}>
                  {step >= 0 && (
                    <span className="pin-number" aria-hidden="true">
                      {step + 1}
                    </span>
                  )}
                  {p.zone}
                </button>
              </div>
            )
          })}
        {hover && !drag && (
          <div
            className="map-hover"
            style={{ left: clamp(hover.x, 64, w - 64), top: Math.max(28, hover.y - 24) }}
          >
            {hover.zone}
          </div>
        )}
      </div>
      {week && (
        <div className="layer-label">
          {week.size
            ? week.size + (week.size === 1 ? ' area' : ' areas') + ' trained this week'
            : 'Your week starts with one session'}
        </div>
      )}
      {!compact && (
        <div className="view-buttons">
          {orbit.zoom > 1 && (
            <button
              className="round pan"
              aria-label="Pan map"
              title="Pan map"
              aria-pressed={pan}
              onClick={() => setPan(!pan)}
            >
              <Hand />
            </button>
          )}
          <button
            className="round"
            title={'Focus on ' + zone}
            aria-label={'Focus on ' + zone}
            aria-pressed={orbit.pivot === zone}
            onClick={focus}
          >
            <Crosshair />
          </button>
          <div className="zoom">
            <button
              title="Zoom out"
              aria-label="Zoom out"
              disabled={orbit.zoom <= 1}
              onClick={() => zoom(1 / 1.4)}
            >
              <Minus />
            </button>
            <button title="Zoom in" aria-label="Zoom in" disabled={orbit.zoom >= 6} onClick={() => zoom(1.4)}>
              <Plus />
            </button>
          </div>
          <button className="round" title="Reset view" aria-label="Reset view" onClick={reset}>
            <RotateCcw />
          </button>
        </div>
      )}
      <div className="hint">
        <Rotate3D size={17} />
        {pan
          ? 'Drag to pan'
          : drag
            ? 'Explore every angle'
            : orbit.zoom > 1
              ? Math.round(orbit.zoom * 100) + '% · ' + zone
              : 'Drag to rotate'}
      </div>
    </>
  )
}

export function AreaIndex({
  zone,
  select,
  close,
  exclude,
}: {
  zone: Focus
  select: Select
  close: () => void
  exclude?: Focus[]
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [query, search] = useState('')
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const matches = areaMatches(query).filter((z) => !exclude?.includes(z))
  return (
    <dialog className="index-dialog" ref={ref} onCancel={close} aria-label="All training areas">
      <button className="round close" aria-label="Close areas" onClick={close}>
        <X />
      </button>
      <h2>{exclude ? 'Add a stop' : 'All ' + areas.length + ' areas'}</h2>
      <p>{exclude ? 'Choose another area for your route.' : 'Pick a focus and the map turns to it.'}</p>
      <label className="area-search">
        <Search size={18} />
        <input
          autoFocus
          type="search"
          aria-label="Search muscles"
          placeholder="Search muscles or body parts"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {!matches.length && <p>No match yet. Try “traps” or “shoulder”.</p>}
      {sections.map((s) => {
        const f = matches.filter((z) => body[z][0] === s)
        return f.length ? (
          <section key={s}>
            <h3>{s}</h3>
            <div>
              {f.map((z) => (
                <button key={z} aria-label={z} aria-pressed={zone === z} onClick={() => select(z)}>
                  <b>{z}</b>
                  <small>{body[z][1]}</small>
                </button>
              ))}
            </div>
          </section>
        ) : null
      })}
    </dialog>
  )
}

type EditorProps = {
  base?: Base
  zone: Focus
  studio: Studio
  save: (v: Studio) => Promise<void>
  close: () => void
  initialFuture?: boolean
}
export function LookEditor({ base: initial, zone, studio, save, close, initialFuture = false }: EditorProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [current, edit] = useState(studio.look || defaultLook)
  const [base, setBase] = useState(initial)
  const [kit, wear] = useState(true)
  const [next, design] = useState(studio.future ?? (initialFuture ? current : undefined))
  const [future, switchView] = useState(initialFuture)
  const [comparing, compare] = useState(false),
    [slider, slide] = useState(50)
  const look = comparing ? betweenLooks(current, next || current, slider) : future ? next || current : current
  const change = future ? design : edit
  const [error, warn] = useState(''),
    [busy, wait] = useState(false)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  useEffect(() => {
    if (base) return
    let live = true
    loadBase()
      .then((value) => {
        if (live) setBase(value)
      })
      .catch(() => {
        if (live) warn('Preview unavailable. Close and reopen to retry.')
      })
    return () => {
      live = false
    }
  }, [base])
  async function commit() {
    if (busy) return
    wait(true)
    warn('')
    try {
      await save({ ...studio, look: current, future: next })
      close()
    } catch {
      warn('Your look is still here. Try saving again.')
    } finally {
      wait(false)
    }
  }
  return (
    <dialog
      aria-label="Edit avatar"
      className="look-dialog"
      ref={ref}
      onCancel={(e) => {
        if (busy) e.preventDefault()
        else close()
      }}
    >
      <button className="round close" aria-label="Cancel changes" disabled={busy} onClick={close}>
        <X />
      </button>
      <div className="studio-preview atlas">
        {base && <Explorer compact base={base} look={look} zone={zone} kit={kit} />}
        <button
          className="pill switch-kit"
          aria-label="Preview training outfit"
          aria-pressed={kit}
          onClick={() => wear(!kit)}
        >
          {kit ? (
            <>
              <Layers />
              Map suit
            </>
          ) : (
            <>
              <Shirt />
              Training kit
            </>
          )}
        </button>
      </div>
      <div className="stack look-tools">
        <h2>Make it yours</h2>
        <div className="segmented">
          {['Me', 'Future me', 'Compare'].map((v, i) => (
            <button
              key={v}
              aria-pressed={i === 2 ? comparing : !comparing && future === !!i}
              onClick={() => {
                compare(i === 2)
                if (i === 1 && !next) design(current)
                switchView(i === 1)
              }}
            >
              {v}
            </button>
          ))}
        </div>
        {comparing ? (
          <div className="stack comparison">
            <p>
              Slide between your two designs. These are styling choices. Check Progress for your actual
              training results.
            </p>
            <label className="slider">
              <span className="pair">
                Me <small>Future me</small>
              </span>
              <input
                aria-label="Compare avatar designs"
                type="range"
                min={0}
                max={100}
                value={slider}
                onChange={(e) => slide(+e.target.value)}
              />
            </label>
            {(['frame', 'build', 'definition'] as const).map((field, k) => (
              <div className="pair" key={field}>
                <b>{['Frame', 'Build', 'Muscle definition'][k]}</b>
                <span>
                  {current[field]} → {(next || current)[field]}
                </span>
              </div>
            ))}
            <button
              className="secondary"
              onClick={() => {
                compare(false)
                switchView(true)
                if (!next) design(current)
              }}
            >
              Edit future me
            </button>
          </div>
        ) : (
          <>
            <p>
              {future
                ? 'Design a training partner who inspires you. Choose Future me in any exercise to see it move.'
                : 'Choose a look for your map and movement guides. Track your actual results in Progress.'}
            </p>
            {(['frame', 'build', 'definition'] as const).map((field, k) => (
              <label className="slider" key={field}>
                <span className="pair">
                  {['Frame', 'Build', 'Muscle definition'][k]}
                  <small>{look[field]}</small>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={look[field]}
                  aria-label={['Frame', 'Build', 'Muscle definition'][k]}
                  onChange={(e) => change({ ...look, [field]: +e.target.value })}
                />
              </label>
            ))}
            <div className="pair hair">
              <b>Hair</b>
              <div className="segmented">
                {hairStyles.map((hair) => (
                  <button
                    key={hair}
                    aria-pressed={hair === look.hair}
                    onClick={() => change({ ...look, hair })}
                  >
                    {hair}
                  </button>
                ))}
              </div>
            </div>
            <div className="pair colors tones">
              <b>Skin tone</b>
              {skinColors.map((c, k) => (
                <button
                  key={c}
                  aria-pressed={look.skin === k}
                  aria-label={'Skin tone ' + (k + 1)}
                  style={{ background: c }}
                  onClick={() => {
                    wear(true)
                    change({ ...look, skin: k })
                  }}
                >
                  {look.skin === k && <Check size={17} />}
                </button>
              ))}
            </div>
            <div className="pair colors">
              <b>Focus color</b>
              {focusColor.map((c, k) => (
                <button
                  key={c}
                  aria-pressed={look.accent === k}
                  aria-label={['Violet', 'Teal', 'Coral', 'Blue', 'Berry'][k]}
                  style={{ background: c }}
                  onClick={() => change({ ...look, accent: k })}
                >
                  {look.accent === k && <Check size={17} />}
                </button>
              ))}
            </div>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="pair">
          <button
            className="textbtn"
            disabled={busy}
            onClick={() => (comparing ? slide(50) : change(future ? current : defaultLook))}
          >
            Reset
          </button>
          <button className="primary" disabled={busy} onClick={commit}>
            {busy ? 'Saving…' : 'Save avatar'}
          </button>
        </div>
      </div>
    </dialog>
  )
}
type Props = {
  zone: Focus
  select: Select
  studio: Studio
  save: (v: Studio) => Promise<void>
  trained: Set<Focus>
  route?: Focus[]
  started?: boolean
}
export default function Atlas({ zone, select, studio, save, trained, route, started }: Props) {
  const [base, load] = useState<Base>()
  const [error, failed] = useState(false),
    [retry, tick] = useState(0)
  const [big, expand] = useState(false),
    [layer, mark] = useState(false)
  const [panel, show] = useState<'index' | 'edit' | ''>(''),
    [home, move] = useState(0)
  const wrapper = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let mounted = true
    loadBase()
      .then((v) => {
        if (mounted) load(v)
      })
      .catch(() => {
        if (mounted) failed(true)
      })
    return () => {
      mounted = false
    }
  }, [retry])
  useEffect(() => {
    const exit = (e: KeyboardEvent) => {
      if (!big || panel || document.querySelector('dialog[open]')) return
      if (e.key === 'Escape') expand(false)
      if (e.key === 'Tab' && wrapper.current) {
        const focusable = [
          ...wrapper.current.querySelectorAll<HTMLElement>('button:not(:disabled),[tabindex="0"]'),
        ]
        const first = focusable.at(0),
          last = focusable.at(-1)
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault()
          ;(e.shiftKey ? last : first)?.focus()
        }
      }
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [big, panel])
  function choose(z: Focus, indexed = false) {
    select(z)
    show('')
    mark(false)
    if (indexed) move((k) => k + 1)
  }
  return (
    <div
      ref={wrapper}
      className={'atlas card' + (big ? ' expanded' : '')}
      role={big ? 'dialog' : 'region'}
      aria-label="Body world map"
      aria-modal={big || undefined}
    >
      {base ? (
        <Explorer
          key={home}
          base={base}
          look={studio.look || defaultLook}
          zone={zone}
          select={choose}
          week={!route && layer ? trained : undefined}
          route={route}
        />
      ) : (
        <div className="map-loading">
          {error ? (
            <>
              <p>We couldn’t open the 3D model.</p>
              <button
                className="secondary"
                onClick={() => {
                  failed(false)
                  tick((k) => k + 1)
                }}
              >
                Retry
              </button>
            </>
          ) : (
            'Opening your map…'
          )}
        </div>
      )}
      <div className="map-buttons">
        <button
          className="pill"
          aria-label="Edit avatar"
          title="Edit avatar"
          disabled={!base}
          onClick={() => show('edit')}
        >
          <Shirt />
          <span>Edit avatar</span>
        </button>
        {!route && (
          <button
            className="round"
            title="This week’s training map"
            aria-label="This week’s training map"
            aria-pressed={layer}
            onClick={() => mark(!layer)}
          >
            <Layers />
          </button>
        )}
        <button
          className="round"
          title={big ? 'Exit full screen' : 'Expand map'}
          aria-label={big ? 'Exit full screen' : 'Expand map'}
          onClick={() => expand(!big)}
        >
          {big ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <button className="pill all-areas" aria-label="All areas" onClick={() => show('index')}>
        <ScanSearch />
        All areas
      </button>
      {(big || route) && (
        <button
          className={'primary map-cta' + (route ? ' route-count' : '')}
          onClick={() => {
            expand(false)
            requestAnimationFrame(() =>
              document.querySelector('.choose')?.scrollIntoView({ block: 'nearest' }),
            )
          }}
        >
          {route
            ? started
              ? 'View route'
              : route.length === maxStops
                ? 'Review 5 stops'
                : 'Route · ' + route.length + ' / ' + maxStops
            : 'Train ' + zone.toLowerCase()}
        </button>
      )}
      {panel === 'index' && <AreaIndex zone={zone} select={(z) => choose(z, true)} close={() => show('')} />}
      {panel === 'edit' && base && (
        <LookEditor zone={zone} studio={studio} base={base} close={() => show('')} save={save} />
      )}
    </div>
  )
}
