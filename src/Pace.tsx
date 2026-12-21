import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Pause, Play, Square } from 'lucide-react'
import { type Coach, type Focus, type Look } from './anatomy'
import { MovementGuide } from './Guide'
import { alternating, speedOf } from './model/poses'
import { moves, units } from './training'

type PacingProps = {
  i: number
  coach: Coach
  focus: Focus
  reference?: number
  sound: boolean
  returnToSet: (n?: number) => void
  personal?: Look
  future?: boolean
}
type Phase = 'setup' | 'running' | 'paused' | 'done'
const leadIn = 3000
const maxRound = 100
function beat(c: AudioContext | undefined, f: number) {
  if (!c || c.state !== 'running') return
  const gain = c.createGain(),
    osc = c.createOscillator(),
    t = c.currentTime
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.042, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
  osc.frequency.value = f
  osc.connect(gain)
  gain.connect(c.destination)
  osc.start(t)
  osc.stop(t + 0.25)
}
export function Pace({ i, coach, focus, reference, sound, returnToSet, personal, future }: PacingProps) {
  const [phase, setPhase] = useState<Phase>('setup')
  const [goal, choose] = useState(() => Math.min(maxRound, reference || 3))
  const [slow, pace] = useState(false)
  const [ready, loaded] = useState(false)
  const [elapsed, show] = useState(0)
  const clock = useRef(0),
    lastBeat = useRef(-4),
    playhead = useRef(0)
  const audio = useRef<AudioContext | undefined>(undefined)
  const perLoop = alternating.includes(i) ? 2 : 1
  const perRep = (1000 * speedOf(i) * (slow ? 2 : 1)) / perLoop
  const duration = leadIn + goal * perRep
  const done = Math.floor(Math.max(0, elapsed - leadIn) / perRep)
  const prep = Math.ceil(Math.max(0, leadIn - elapsed) / 1000)
  const inMotion = phase === 'running'
  function start() {
    if (!goal || goal > maxRound || !ready) return
    if (sound)
      try {
        audio.current ??= new AudioContext()
        void audio.current.resume().catch(() => {})
      } catch {}
    setPhase('running')
  }
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {})
    },
    [],
  )
  useEffect(() => {
    if (!inMotion) return
    let raf = 0,
      last = performance.now(),
      update = 0
    function loop(now: number) {
      const delta = now - last
      last = now
      if (delta > 500) {
        setPhase('paused')
        return
      }
      clock.current = Math.min(duration, clock.current + Math.max(0, delta))
      const t = clock.current
      const reps = Math.max(0, t - leadIn) / perRep
      playhead.current = (reps / perLoop) % 1
      const tick = t < leadIn ? -Math.ceil((leadIn - t) / 1000) : Math.floor(reps)
      if (tick !== lastBeat.current) {
        lastBeat.current = tick
        beat(audio.current, tick < 0 ? 366 : tick >= goal ? 784 : 554)
      }
      if (t >= duration) {
        show(duration)
        setPhase('done')
        return
      }
      if (now - update > 65) {
        show(t)
        update = now
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    const pause = () => {
      if (document.hidden) setPhase('paused')
    }
    document.addEventListener('visibilitychange', pause)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [inMotion, perRep, perLoop, duration, goal])
  const step = Math.max(0, elapsed - leadIn) / perRep
  const total = Math.max(goal, reference || 0, 1)
  return (
    <div className="follow">
      <small className="eyebrow">
        Pace with {future ? 'Future me' : personal && !personal.fit ? 'My avatar' : coach}
      </small>
      <h2 className="title">{moves[i].name}</h2>
      <div className="training-layout">
        <div className="coach-column">
          <MovementGuide
            focus={focus}
            i={i}
            coach={coach}
            playhead={playhead}
            onLoad={loaded}
            personal={personal}
            future={future}
          />
          <p className="cue">{moves[i].cue}</p>
        </div>
        <div className="stack pace-tools">
          {phase === 'setup' ? (
            <>
              <h3>Move together</h3>
              <p>Pick a pace that feels comfortable. You can pause or stop at any point.</p>
              {reference && (
                <div className="strip rivalLine">
                  <img src="/ghost.svg" alt="" />
                  <b>Last time · {units(i, reference)}</b>
                </div>
              )}
              <label className="pair">
                Guide reps
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max={maxRound}
                  step="1"
                  value={goal || ''}
                  onChange={(e) => choose(Math.min(maxRound, Math.max(0, Math.floor(+e.target.value))))}
                />
              </label>
              <div className="segmented">
                {['Normal', 'Half speed'].map((name, k) => (
                  <button key={name} onClick={() => pace(!!k)} aria-pressed={slow === !!k}>
                    {name}
                  </button>
                ))}
              </div>
              <button className="primary" disabled={!goal || !ready} onClick={start}>
                <Play size={18} />
                {ready ? 'Start together' : 'Opening guide…'}
              </button>
              <small className="center">3-second countdown · {perRep / 1000} seconds per rep</small>
            </>
          ) : (
            <>
              <div className="pace-readout" role="status" aria-live="polite">
                <img src="/ghost.svg" alt="" />
                <b>
                  {phase === 'done'
                    ? 'Round complete'
                    : phase === 'paused'
                      ? 'Paused'
                      : prep
                        ? 'Get ready'
                        : 'Guide reps'}
                </b>
                <h2>{prep && phase !== 'done' ? prep : done + ' / ' + goal}</h2>
              </div>
              <div className="pace-track">
                <div style={{ width: 100 * Math.min(1, step / total) + '%' }} />
                {reference !== undefined && <i style={{ left: (100 * reference) / total + '%' }} />}
              </div>
              {!!reference && <small>Ghost marks your previous {units(i, reference)}.</small>}
              {phase !== 'done' ? (
                <>
                  <button className="primary" onClick={() => setPhase(inMotion ? 'paused' : 'running')}>
                    {inMotion ? (
                      <>
                        <Pause />
                        Pause round
                      </>
                    ) : (
                      <>
                        <Play />
                        Resume round
                      </>
                    )}
                  </button>
                  <button
                    className="secondary"
                    onClick={() => {
                      show(clock.current)
                      setPhase('done')
                    }}
                  >
                    <Square size={15} />
                    End round
                  </button>
                </>
              ) : (
                <>
                  <p>The guide finished {units(i, done)}. Confirm your reps or enter your own count.</p>
                  {done > 0 && (
                    <button className="primary" onClick={() => returnToSet(done)}>
                      <Check size={18} />
                      Use {units(i, done)}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          <button className="textbtn" onClick={() => returnToSet()}>
            <ArrowLeft size={16} />
            {phase === 'done' ? 'Enter my own count' : 'Back to workout'}
          </button>
        </div>
      </div>
    </div>
  )
}
