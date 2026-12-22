import { useEffect, useRef, useState } from 'react'
import {
  Volume2,
  VolumeX,
  Expand,
  Focus,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Rotate3D,
  RotateCcw,
  ScanLine,
  Spline,
} from 'lucide-react'
import { type Coach, type Focus as BodyFocus, type Look } from './anatomy'
import { moves } from './training'
import { clamp, loadBase } from './model/skin'
import { mainAngle, muscleAngle } from './model/camera'
import { pauseMoves, posterTime, speedOf } from './model/poses'
import { guidePainter, paintScene, type Scene, type RequestFrame } from './model/guide'
import { descriptions, soundscape } from './model/ambience'
import './player.css'

export function Demo({ i }: { i: number }) {
  return (
    <span
      aria-hidden="true"
      className="still"
      style={{ backgroundPosition: (i % 5) * 25 + '% ' + Math.floor(i / 5) * 10 + '%' }}
    />
  )
}

type GuideProps = {
  i: number
  coach: Coach
  focus: BodyFocus
  playhead?: { current: number }
  onLoad?: (loaded: boolean) => void
  personal?: Look
  future?: boolean
}
export function MovementGuide({ i, coach, focus, playhead, onLoad, personal, future }: GuideProps) {
  const frame = useRef<HTMLCanvasElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [running, play] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [slow, pace] = useState(false),
    [close, crop] = useState(true),
    [big, expand] = useState(false)
  const [ready, show] = useState(false),
    [error, fail] = useState(false)
  const world = personal?.scene || 'Studio'
  const audio = useRef<AudioContext | null>(null)
  const [listen, listenTo] = useState(false)
  const [silent, unavailable] = useState(false)
  function toggleSpace() {
    if (listen) {
      listenTo(false)
      return
    }
    try {
      const ctx = (audio.current ??= new AudioContext())
      void ctx.resume().catch(() => {
        unavailable(true)
        listenTo(false)
      })
      listenTo(true)
    } catch {
      unavailable(true)
    }
  }
  useEffect(() => {
    const ctx = audio.current
    if (!listen || !ctx) return
    const stop = soundscape(ctx, world)
    const hide = () => {
      if (document.hidden) listenTo(false)
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [listen, world])
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {})
      audio.current = null
    },
    [],
  )
  const [trace, highlight] = useState(false)
  const [track, trackMotion] = useState(false)
  const [yaw, pitch] = mainAngle(i)
  const angle = useRef({ yaw, pitch })
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const time = useRef(playhead?.current ?? posterTime(i))
  const redraw = useRef(true)
  const controls = useRef({ running, slow, close, trace, track })
  const closeUp = [
    3, 5, 6, 7, 15, 16, 17, 26, 27, 28, 29, 30, 33, 34, 35, 36, 44, 45, 46, 47, 50, 51, 52, 54,
  ].includes(i)
  useEffect(() => {
    controls.current = { running, slow, close, trace, track }
    redraw.current = true
  }, [running, slow, close, big, trace, track])
  useEffect(() => {
    let live = true,
      worker: Worker | undefined,
      raf = 0,
      pending = false,
      visible = true
    let local: ReturnType<typeof guidePainter> | undefined
    const canvas = frame.current!
    const image = new Image()
    image.onload = () => {
      redraw.current = true
    }
    image.src = '/scenes/' + world.toLowerCase() + '.jpg'
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    let weatherTime = 0
    const resize = new ResizeObserver(() => {
      redraw.current = true
    })
    const observe = new IntersectionObserver((entries) => {
      visible = !!entries[0]?.isIntersecting
      redraw.current = true
    })
    resize.observe(canvas)
    observe.observe(canvas)
    function receive(s: Scene) {
      pending = false
      if (!live) return
      paintScene(canvas, s, { world, image, time: weatherTime })
      show(true)
      onLoad?.(true)
      canvas.dataset.ready = 'true'
    }
    loadBase()
      .then((base) => {
        if (!live) return
        function fallback() {
          worker?.terminate()
          worker = undefined
          pending = false
          local = guidePainter(base, i, coach, personal)
          redraw.current = true
        }
        try {
          worker = new Worker(new URL('./model/guide.worker.ts', import.meta.url), { type: 'module' })
          worker.onmessage = (e) => receive(e.data)
          worker.onerror = (e) => {
            e.preventDefault()
            fallback()
          }
          worker.postMessage({ base, i, coach, personal })
        } catch {
          fallback()
        }
        let last = 0,
          painted = 0
        function animate(now: number) {
          if (!live) return
          raf = requestAnimationFrame(animate)
          const delta = last ? Math.min(now - last, 110) : 0
          last = now
          const { running, slow, close, trace, track } = controls.current
          if (!visible || document.hidden) return
          const advancing = playhead ? playhead.current !== time.current : running
          if (!playhead && running)
            time.current = (time.current + delta / (1000 * speedOf(i) * (slow ? 2 : 1))) % 1
          if (!still.matches && advancing) weatherTime += delta / 1000
          if (pending || (!redraw.current && (!advancing || now - painted < 32))) return
          if (playhead) time.current = playhead.current
          const w = canvas.clientWidth,
            h = canvas.clientHeight
          if (!w || !h) return
          const quick = advancing || !!drag.current
          const scale = Math.min(quick ? 1.42 : 2.1, Math.sqrt((quick ? 215000 : 780000) / (w * h)))
          const request: RequestFrame = {
            width: Math.round(w * scale),
            height: Math.round(h * scale),
            t: time.current,
            ...angle.current,
            quick,
            close,
            trace: trace ? focus : undefined,
            track,
          }
          painted = now
          pending = true
          redraw.current = false
          if (range.current) range.current.value = String(Math.round(time.current * 1000))
          if (worker) worker.postMessage(request)
          else if (local) receive(local(request))
        }
        redraw.current = true
        raf = requestAnimationFrame(animate)
      })
      .catch(() => {
        if (live) fail(true)
      })
    return () => {
      live = false
      worker?.terminate()
      resize.disconnect()
      observe.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [
    i,
    coach,
    focus,
    playhead,
    onLoad,
    personal?.frame,
    personal?.definition,
    personal?.build,
    personal?.accent,
    personal?.hair,
    personal?.skin,
    personal?.fit,
    personal?.human,
    world,
  ])
  useEffect(() => {
    if (!big) return
    const dialog = root.current?.closest('dialog')
    const escape = (e: Event) => {
      e.preventDefault()
      e.stopImmediatePropagation()
      expand(false)
    }
    dialog?.addEventListener('cancel', escape, { capture: true })
    return () => dialog?.removeEventListener('cancel', escape, { capture: true })
  }, [big])
  function reset() {
    angle.current = { yaw, pitch }
    redraw.current = true
    crop(true)
    highlight(false)
  }
  function toggleTrace() {
    if (!trace) {
      trackMotion(false)
      const [y, p] = muscleAngle(i, focus)
      angle.current = { yaw: y, pitch: p }
    } else angle.current = { yaw, pitch }
    crop(true)
    highlight(!trace)
  }
  return (
    <div
      ref={root}
      data-scene={personal?.scene || 'Studio'}
      data-coach={coach}
      data-partner={future ? 'future' : personal && !personal.fit ? 'self' : 'coach'}
      className={'player' + (big ? ' theater' : '')}
      role="group"
      aria-label="Movement guide"
    >
      <div className="stage">
        {!ready && <Demo i={i} />}
        <canvas
          ref={frame}
          tabIndex={0}
          role="img"
          aria-label={moves[i].name + ' movement. Drag or use arrow keys to view from another angle.'}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, y: e.clientY, ...angle.current }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            const held = drag.current
            if (!held) return
            angle.current = {
              yaw: held.yaw + ((e.clientX - held.x) * 4.7) / e.currentTarget.clientWidth,
              pitch: clamp(
                held.pitch + ((e.clientY - held.y) * 2.7) / e.currentTarget.clientHeight,
                -1.47,
                1.52,
              ),
            }
            redraw.current = true
          }}
          onLostPointerCapture={() => {
            drag.current = null
            redraw.current = true
          }}
          onKeyDown={(e) => {
            if (!playhead && e.key === ' ') {
              e.preventDefault()
              play(!running)
            }
            if (!e.key.startsWith('Arrow')) return
            e.preventDefault()
            const a = angle.current
            a.yaw += e.key === 'ArrowRight' ? 0.35 : e.key === 'ArrowLeft' ? -0.35 : 0
            a.pitch = clamp(
              a.pitch + (e.key === 'ArrowDown' ? 0.26 : e.key === 'ArrowUp' ? -0.26 : 0),
              -1.47,
              1.52,
            )
            redraw.current = true
          }}
        />
      </div>
      {!error ? (
        <>
          <div className="player-tag">
            <Rotate3D size={15} />
            {pauseMoves.includes(i) ? 'Hold · breathe' : 'Drag to rotate'}
          </div>
          <button
            className="trace-btn"
            onClick={toggleTrace}
            aria-pressed={trace}
            aria-label={'Highlight ' + focus}
            title="Highlight your training area"
          >
            <ScanLine size={16} />
            {trace ? focus : 'Show focus'}
          </button>
          {!pauseMoves.includes(i) && (
            <button
              className="trace-btn path-btn"
              aria-label="Motion path"
              aria-pressed={track}
              title="Trace the movement through one repetition"
              onClick={() => {
                if (trace) {
                  angle.current = { yaw, pitch }
                  crop(true)
                  highlight(false)
                }
                trackMotion(!track)
              }}
            >
              <Spline size={16} />
              {track ? 'Path on' : 'Motion path'}
            </button>
          )}
          <div className="player-view">
            <button className="round" aria-label="Reset camera" title="Reset camera" onClick={reset}>
              <RotateCcw />
            </button>
            {(closeUp || trace) && (
              <button
                className="round"
                aria-label={close ? 'Show full body' : 'Show close-up'}
                title={close ? 'Show full body' : 'Show close-up'}
                onClick={() => crop(!close)}
              >
                {close ? <Expand /> : <Focus />}
              </button>
            )}
            {!playhead && (
              <button
                className="round"
                aria-label={big ? 'Exit enlarged view' : 'Enlarge guide'}
                title={big ? 'Exit enlarged view' : 'Enlarge guide'}
                onClick={() => expand(!big)}
              >
                {big ? <Minimize2 /> : <Maximize2 />}
              </button>
            )}
          </div>
          {!playhead && (
            <div className="player-controls">
              <button
                className="round"
                aria-label={running ? 'Pause guide' : 'Play guide'}
                title={running ? 'Pause guide' : 'Play guide'}
                onClick={() => play(!running)}
              >
                {running ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </button>
              <input
                type="range"
                aria-label="Movement timeline"
                min={0}
                max={1000}
                defaultValue={Math.round(time.current * 1000)}
                ref={range}
                onInput={(e) => {
                  play(false)
                  time.current = +e.currentTarget.value / 1000
                  redraw.current = true
                }}
              />
              <button
                type="button"
                className="ambient-toggle"
                aria-label={silent ? 'Ambience unavailable' : listen ? 'Mute ambience' : 'Play ambience'}
                aria-pressed={listen}
                disabled={silent}
                title={
                  silent ? 'Ambience unavailable' : (listen ? 'Mute ' : 'Listen to ') + descriptions[world]
                }
                onClick={toggleSpace}
              >
                {listen ? <Volume2 size={17} /> : <VolumeX size={17} />}
                {big && <span>{descriptions[world]}</span>}
              </button>
              <button
                aria-pressed={slow}
                aria-label="Slow motion"
                title="Slow motion"
                onClick={() => pace(!slow)}
              >
                {slow ? '0.5×' : '1×'}
              </button>
            </div>
          )}
        </>
      ) : (
        <small>Showing a still preview. The 3D guide couldn’t load.</small>
      )}
    </div>
  )
}
