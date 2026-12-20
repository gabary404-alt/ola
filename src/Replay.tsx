import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CloudMoon,
  MapPin,
  Music2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Orbit,
  Route,
} from 'lucide-react'
import { type Look } from './anatomy'
import { timeline, preview, type Chapter } from './journal'
import { moves, score, units, gear, type Entry, type Round } from './training'
import { Demo } from './Guide'
import ReplayStage from './ReplayStage'
import { Clapperboard } from 'lucide-react'
import { Highlight } from './Highlight'
import './replay.css'

const when = (stamp: number) =>
  new Date(stamp).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
const pad = (v: number) => String(v).padStart(2, '0')
function note(context: AudioContext, c: Chapter) {
  if (context.state === 'closed') return
  const now = context.currentTime
  for (const [step, ratio] of (c.record
    ? [1, 1.5, 2]
    : moves[c.entry.move].mobility
      ? [1]
      : [1, 1.5]
  ).entries()) {
    const wave = context.createOscillator(),
      gain = context.createGain()
    const t = now + step * 0.155
    wave.type = 'sine'
    wave.frequency.value = c.sound * ratio
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.045 / (step + 1), t + 0.026)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.4)
    wave.connect(gain)
    gain.connect(context.destination)
    wave.start(t)
    wave.stop(t + 1.5)
  }
}
type Props = {
  log: Entry[]
  look: Look
  future?: Look
  start: (v: Round) => void
  scope?: string[]
  all: () => void
  plan: () => void
}
export function Replay({ log, look, future, start, scope, all, plan }: Props) {
  const real = useMemo(() => timeline(log, scope), [log, scope])
  const demo = !log.length
  if (!demo && !real.length)
    return (
      <section className="empty card">
        <h2>This route has no saved rounds left.</h2>
        <button className="primary" onClick={all}>
          Show all rounds
        </button>
      </section>
    )
  const frames = demo ? preview : real
  return (
    <Player
      key={frames.map((f) => f.entry.id).join('_')}
      frames={frames}
      demo={demo}
      look={look}
      future={future}
      start={start}
      all={all}
      scope={scope}
      plan={plan}
      log={log}
    />
  )
}
function Player({
  frames,
  demo,
  look,
  future,
  start,
  scope,
  all,
  plan,
}: Props & { frames: Chapter[]; demo: boolean }) {
  const [making, open] = useState(false)
  const count = frames.length
  const [index, seek] = useState(count - 1),
    [playing, play] = useState(false),
    [sound, toggle] = useState(false)
  const [error, warn] = useState('')
  const context = useRef<AudioContext | undefined>(undefined)
  const current = frames[index],
    entry = current.entry,
    m = moves[entry.move],
    prior = current.prior
  const reached = frames.slice(0, index + 1)
  const areas = new Set(reached.map((f) => f.area)).size
  const bests = reached.filter((f) => f.record).length
  const next = frames[index + 1]
  const first = index === 0,
    final = index === count - 1
  const delta = prior ? score(entry) - prior : 0
  const detail = m.mobility ? 'Mobility complete' : units(entry.move, score(entry)) + ' best set'
  const verdict = m.mobility
    ? 'A moment to move'
    : current.record
      ? 'Personal best'
      : !prior
        ? 'First mark'
        : delta === 0
          ? 'Matched your last round'
          : delta > 0
            ? 'Ahead of last round'
            : 'Another round in'
  function go(n: number) {
    play(false)
    seek(Math.max(0, Math.min(n, count - 1)))
  }
  function enable() {
    if (sound) {
      toggle(false)
      return
    }
    try {
      const c = (context.current ??= new AudioContext())
      void c.resume().catch(() => {
        warn('Sound is unavailable on this device.')
        toggle(false)
      })
      toggle(true)
    } catch {
      warn('Sound is unavailable on this device.')
    }
  }
  useEffect(
    () => () => {
      const c = context.current
      if (c && c.state !== 'closed') void c.close().catch(() => {})
    },
    [],
  )
  useEffect(() => {
    if (!sound || !context.current) return
    note(context.current, current)
  }, [current, sound])
  useEffect(() => {
    if (!playing) return
    const pause = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener('visibilitychange', pause)
    const id = setTimeout(
      () => {
        if (!next) play(false)
        else seek(index + 1)
      },
      next ? 2250 : 800,
    )
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing, index, next])
  const pause = () => play(false)
  const offset = Math.max(0, Math.min(index - 1, count - 4))
  function launch() {
    pause()
    start({ i: entry.move, kg: entry.kg, focus: current.area })
  }
  return (
    <section className="replay-grid">
      <div className="cosmos">
        <div className="replay-bar">
          <span className="replay-tag">
            <Orbit size={17} />
            {demo ? 'Example replay' : scope ? 'Route replay' : 'My body replay'}
          </span>
          <div className="replay-tools">
            <button
              title="Play a musical note for each area"
              aria-label="Replay sound"
              aria-pressed={sound}
              onClick={enable}
            >
              {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}{' '}
              <span className="sound-state">{sound ? 'Sound on' : 'Sound off'}</span>
            </button>
            <button
              onClick={() => {
                pause()
                open(true)
              }}
            >
              <Clapperboard size={16} />
              Highlight
            </button>
          </div>
        </div>
        <ReplayStage frames={frames} index={index} look={look} go={go} pause={pause} />
        <div className="replay-track">
          <div className="playback">
            <button aria-label="Previous round" disabled={first} onClick={() => go(index - 1)}>
              <ChevronLeft />
            </button>
            <button
              className="play-replay"
              aria-label={playing ? 'Pause replay' : 'Play replay'}
              onClick={() => {
                if (!playing && final && count > 1) seek(0)
                if (count === 1 && sound && context.current) note(context.current, current)
                play(!playing)
              }}
            >
              {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
            </button>
            <button aria-label="Next round" disabled={final} onClick={() => go(index + 1)}>
              <ChevronRight />
            </button>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(1, count - 1)}
            value={index}
            disabled={count === 1}
            onChange={(e) => go(+e.target.value)}
            aria-label="Training timeline"
            aria-valuetext={'Round ' + (index + 1) + ' of ' + count + ' · ' + m.name}
            style={{
              background:
                'linear-gradient(90deg,#a9a1ff ' +
                (count === 1 ? 100 : (index / (count - 1)) * 100) +
                '%,#514872 0)',
            }}
          />
          <span>
            {pad(index + 1)} / {pad(count)}
          </span>
        </div>
      </div>
      <aside className="replay-side">
        <section className="card snapshot">
          <div className="pair">
            <small className="eyebrow">
              <MapPin size={15} />
              {current.area}
            </small>
            <small>{demo ? 'Example · ' + pad(index + 1) : when(entry.date)}</small>
          </div>
          <h2 aria-live="polite">{m.name}</h2>
          <div className="moment">
            <div className="thumb">
              <Demo i={entry.move} />
            </div>
            <div>
              <b>{detail}</b>
              <small>
                {gear(entry.move, entry.kg)}
                {!m.mobility && ' · ' + entry.sets.length + (entry.sets.length === 1 ? ' set' : ' sets')}
              </small>
            </div>
          </div>
          <div className={'moment-result' + (current.record ? ' new-best' : '')}>
            {current.record ? <Trophy size={21} /> : <CloudMoon size={20} />}
            <div>
              <b>{verdict}</b>
              <p>
                {m.mobility
                  ? 'Logged without a score.'
                  : current.record
                    ? units(entry.move, score(entry) - current.previousBest) + ' above your previous best.'
                    : prior
                      ? 'Last time at this load · ' + units(entry.move, prior)
                      : 'The starting point for this movement and load.'}
              </p>
            </div>
          </div>
          <button className="primary" onClick={launch}>
            {demo ? 'Try this exercise' : m.mobility ? 'Move again' : 'Start rematch'}
            <ArrowRight size={18} />
          </button>
          {demo && (
            <p className="example-note">
              This sample plays until you save your first round. It never counts toward your stats.
            </p>
          )}
        </section>
        <section className="card chapter-list">
          <div className="pair">
            <h3>{demo ? 'Sample rounds' : scope ? 'Your route' : 'Recent rounds'}</h3>
            {scope ? (
              <button className="textbtn" onClick={all}>
                <RotateCcw size={15} />
                Full replay
              </button>
            ) : (
              <button className="textbtn" onClick={plan}>
                <Route size={16} />
                Plan route
              </button>
            )}
          </div>
          <p>
            {areas} {areas === 1 ? 'area' : 'areas'} · {bests} {bests === 1 ? 'record' : 'records'} through
            round {index + 1}
          </p>
          <div className="round-list">
            {frames.slice(offset, offset + 4).map((frame, j) => {
              const e = frame.entry,
                num = j + offset
              return (
                <button key={e.id} aria-pressed={index === num} onClick={() => go(num)}>
                  <span>{pad(num + 1)}</span>
                  <b>{moves[e.move].name}</b>
                  {frame.record && <Trophy size={14} />}
                  <small>{frame.area}</small>
                </button>
              )
            })}
          </div>
          <small className="melody-hint">
            <Music2 size={15} />
            {error || 'Turn sound on to hear each area as a note.'}
          </small>
        </section>
      </aside>
      {making && (
        <Highlight chapters={reached} look={look} future={future} demo={demo} close={() => open(false)} />
      )}
    </section>
  )
}
