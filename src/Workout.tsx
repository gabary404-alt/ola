import { useEffect, useRef, useState } from 'react'
import { Check, Minus, Plus, RotateCcw, Timer, Trash2, X, PlayCircle, Sparkles, Shirt } from 'lucide-react'
import { Pace } from './Pace'
import { LookEditor } from './Explorer'
import { MovementGuide } from './Guide'
import { areaOf, goalLoad, keyFor, type Focus, type Studio } from './anatomy'
import { feedback, gear, moves, rivals, score, units, validEntry, type Entry } from './training'

function SpokenCue({ text, voice }: { text: string; voice: Studio['voice'] }) {
  const [talking, set] = useState(false)
  const [error, warn] = useState(false)
  const current = useRef<SpeechSynthesisUtterance | null>(null)
  useEffect(
    () => () => {
      if (current.current) {
        current.current = null
        speechSynthesis.cancel()
      }
    },
    [text],
  )
  if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return null
  return (
    <button
      className="textbtn"
      aria-pressed={talking}
      onClick={() => {
        if (talking) {
          current.current = null
          speechSynthesis.cancel()
          set(false)
          return
        }
        const cue = new SpeechSynthesisUtterance(text)
        current.current = cue
        cue.lang = 'en-US'
        cue.rate = voice === 'Gentle' ? 0.86 : voice === 'Direct' ? 1 : 0.94
        cue.pitch = voice === 'Direct' ? 0.91 : 1
        const finish = (failed: boolean) => {
          if (current.current === cue) {
            current.current = null
            set(false)
            warn(failed)
          }
        }
        cue.onend = () => finish(false)
        cue.onerror = () => finish(true)
        warn(false)
        set(true)
        speechSynthesis.speak(cue)
      }}
    >
      {talking ? 'Stop voice' : error ? 'Voice unavailable · Retry' : 'Hear coach'}
    </button>
  )
}
function chime() {
  try {
    const c = new AudioContext()
    for (const [n, f] of [440, 554, 659].entries()) {
      const osc = c.createOscillator(),
        gain = c.createGain(),
        t = c.currentTime + n * 0.11
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(0.06, t + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.52)
      osc.connect(gain)
      gain.connect(c.destination)
      osc.start(t)
      osc.stop(t + 0.6)
    }
    setTimeout(() => c.close(), 1200)
  } catch {}
}

export function Workout({
  move: i,
  log,
  save,
  close,
  history,
  sound,
  weight,
  focus = areaOf(i),
  studio = {},
  route,
  replay,
  saveStudio,
}: {
  focus?: Focus
  studio?: Studio
  move: number
  log: Entry[]
  save: (r: Entry) => Promise<void>
  close: () => void
  history: () => void
  sound: boolean
  weight?: number
  route?: { label: string; next?: Focus; go: () => void }
  replay: () => void
  saveStudio: (value: Studio) => Promise<void>
}) {
  const move = moves[i],
    dialog = useRef<HTMLDialogElement>(null)
  const [kg, setKg] = useState(weight ?? log.find((x) => x.move === i)?.kg ?? goalLoad(studio, i))
  const [sets, setSets] = useState<number[]>([]),
    [n, setN] = useState(0),
    [start, setStart] = useState(0)
  const [error, warn] = useState(''),
    [busy, wait] = useState(false),
    [confirm, ask] = useState(false)
  const [done, finish] = useState<Entry>()
  const [follow, together] = useState(false)
  const [compact, logOnly] = useState(false)
  const [partner, switchPartner] = useState<'coach' | 'self' | 'future'>('coach')
  const [customize, edit] = useState<'self' | 'future'>()
  const personal = partner === 'future' ? studio.future : partner === 'self' ? studio.look : studio.trainer
  const partnerName =
    partner === 'coach' ? studio.coach || 'Kai' : partner === 'future' ? 'Future me' : 'My avatar'
  const [id] = useState(() => crypto.randomUUID())
  const goal = studio.goals?.[keyFor(i, kg)]
  const gentle = studio.voice === 'Gentle',
    direct = studio.voice === 'Direct'
  const other = log.filter((r) => r.id !== id)
  const { last, best } = rivals(other, i, kg)
  const target = last?.sets[sets.length]
  const reference = target ?? (last ? score(last) : 0)
  const unit = move.timed ? 'seconds' : 'reps'
  useEffect(() => {
    dialog.current?.showModal()
    return () => dialog.current?.close()
  }, [])
  useEffect(() => {
    if (!start) return
    const interval = setInterval(() => setN(Math.floor((Date.now() - start) / 1000)), 150)
    return () => clearInterval(interval)
  }, [start])
  function exit() {
    if (busy) return
    if (follow) {
      together(false)
      return
    }
    if (!done && (sets.length || start || n)) {
      setStart(0)
      ask(true)
    } else close()
  }
  function change(x: number) {
    setStart(0)
    setN(Math.max(0, Math.min(86400, Math.floor(x))))
    warn('')
  }
  function add() {
    if (!n || !validEntry({ id, move: i, kg, date: Date.now(), sets: [...sets, n] }))
      return warn('Enter a set and check the weight first.')
    setSets([...sets, n])
    change(0)
  }
  async function complete() {
    if (busy) return
    const entry = {
      id,
      move: i,
      focus,
      kg,
      date: Date.now(),
      sets: move.mobility ? [1] : n ? [...sets, n] : sets,
    }
    if (!validEntry(entry)) return warn('Enter your result first. Use up to 50 sets and a valid weight.')
    setStart(0)
    wait(true)
    warn('')
    try {
      await save(entry)
      if (sound) chime()
      finish(entry)
      dialog.current?.scrollTo(0, 0)
    } catch {
      warn('Couldn’t save. Your sets are still here. Please try again.')
    } finally {
      wait(false)
    }
  }
  const [heading, message] = done ? feedback(other, done) : ['', '']
  return (
    <dialog
      className={confirm || done ? '' : 'training-dialog'}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        exit()
      }}
      aria-label="Workout"
    >
      <button className="round close" aria-label="Close" onClick={exit}>
        <X />
      </button>
      {follow ? (
        <Pace
          i={i}
          coach={studio.coach || 'Kai'}
          personal={personal}
          future={partner === 'future'}
          focus={focus}
          sound={sound}
          reference={reference || undefined}
          returnToSet={(count) => {
            together(false)
            if (count) {
              change(count)
              logOnly(true)
            }
            dialog.current?.scrollTo(0, 0)
          }}
        />
      ) : confirm ? (
        <div className="stack">
          <h2>Leave this workout?</h2>
          <p>Your current sets haven’t been saved yet.</p>
          <button className="primary" onClick={() => ask(false)}>
            Keep training
          </button>
          <button className="secondary" onClick={close}>
            Discard workout
          </button>
        </div>
      ) : done ? (
        <div className="success stack">
          <img src="/ghost.svg" alt="" />
          <h2>{heading}</h2>
          <p>{message}</p>
          <div className="strip">
            <b>{move.name}</b> · {focus}
            {!move.mobility && (
              <>
                <h2>{units(i, score(done))}</h2>Best of {done.sets.length}{' '}
                {done.sets.length === 1 ? 'set' : 'sets'} · {gear(i, kg)}
                {goal && (
                  <p>
                    {score(done) >= goal ? 'You reached your goal!' : 'Your goal is ' + units(i, goal) + '.'}
                  </p>
                )}
              </>
            )}
          </div>
          {route ? (
            <>
              <p>
                {route.next
                  ? route.label + ' saved. Rest as long as you like.'
                  : 'Route complete. See your stops come together.'}
              </p>
              <button className="primary" onClick={route.go}>
                {route.next ? 'Next · ' + route.next : 'Replay route'}
              </button>
              <button className="textbtn" onClick={close}>
                {route.next ? 'Pause route' : 'Back to training'}
              </button>
            </>
          ) : (
            <>
              <button className="primary" onClick={close}>
                Back to training
              </button>
              <div className="pair">
                <button className="textbtn" onClick={history}>
                  View history
                </button>
                <button className="textbtn" onClick={replay}>
                  Body replay
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          <small className="eyebrow">
            {focus} / {route ? route.label : 'Train with ' + partnerName}
          </small>
          <h2 className="title">{move.name}</h2>
          {!move.mobility && (
            <button className="textbtn log-toggle" aria-pressed={compact} onClick={() => logOnly(!compact)}>
              {compact ? 'Show movement guide' : 'Quick log'}
            </button>
          )}
          <div
            className={'training-layout' + (move.mobility ? ' mobility' : '') + (compact ? ' log-only' : '')}
          >
            <div className="coach-column">
              <MovementGuide
                i={i}
                coach={studio.coach || 'Kai'}
                focus={focus}
                personal={personal}
                future={partner === 'future'}
              />
              <div className="partner-choice" role="group" aria-label="Training partner">
                <div className="segmented">
                  <button aria-pressed={partner === 'coach'} onClick={() => switchPartner('coach')}>
                    {studio.coach || 'Kai'}
                  </button>
                  <button aria-pressed={partner === 'self'} onClick={() => switchPartner('self')}>
                    My avatar
                  </button>
                  <button
                    aria-pressed={partner === 'future'}
                    onClick={() => (studio.future ? switchPartner('future') : edit('future'))}
                  >
                    <Sparkles size={14} />
                    Future me
                  </button>
                </div>
                {partner !== 'coach' && (
                  <button
                    className="round"
                    title="Change training outfit"
                    aria-label="Change training outfit"
                    onClick={() => edit(partner)}
                  >
                    <Shirt size={17} />
                  </button>
                )}
              </div>
              {customize && (
                <LookEditor
                  zone={focus}
                  initialFuture={customize === 'future'}
                  studio={studio}
                  close={() => edit(undefined)}
                  save={async (v) => {
                    await saveStudio(v)
                    switchPartner(customize)
                  }}
                />
              )}
              <p className="cue">{move.cue}</p>
              <SpokenCue text={move.name + '. ' + move.cue} voice={studio.voice} />
              <small className="caution">
                {move.mobility
                  ? 'Keep it gentle. Stop if you feel pain or dizziness.'
                  : 'Move at your own pace. Rest when you need to and stop if it hurts.'}
              </small>
              {!move.mobility && !move.timed && !n && (
                <button
                  className="secondary follow-btn"
                  disabled={busy || (move.weight && !kg)}
                  onClick={() => {
                    together(true)
                    dialog.current?.scrollTo(0, 0)
                  }}
                >
                  <PlayCircle size={18} />
                  {move.weight && !kg ? 'Enter weight to follow along' : 'Follow along'}
                </button>
              )}
            </div>
            <div className="stack">
              {move.mobility ? (
                <>
                  <div className="strip rivalLine">
                    <img src="/ghost.svg" alt="" />
                    <div>
                      <b>
                        {direct
                          ? 'Move comfortably'
                          : gentle
                            ? 'Let’s take this slowly.'
                            : 'I’ll slow down with you.'}
                      </b>
                      <p>Take as much time as you like. This round is about moving comfortably.</p>
                    </div>
                  </div>
                  <h3>A little space to move</h3>
                  <p>
                    Mark this session complete when you’re done. It counts toward your training week without a
                    rep target or a score.
                  </p>
                  {error && <p role="alert">{error}</p>}
                  <button className="primary" disabled={busy} onClick={complete}>
                    <Check />
                    {busy ? 'Saving…' : 'Complete mobility'}
                  </button>
                </>
              ) : (
                <>
                  {move.weight && (
                    <label className="pair">
                      Weight per dumbbell (kg)
                      <input
                        type="number"
                        step=".01"
                        min=".01"
                        max="500"
                        placeholder="kg"
                        inputMode="decimal"
                        disabled={!!sets.length || busy}
                        value={kg || ''}
                        onChange={(e) => setKg(+e.target.value)}
                      />
                    </label>
                  )}
                  <div className="strip rivalLine">
                    <img src="/ghost.svg" alt="" />
                    <div>
                      <b>
                        {last
                          ? 'Last time · ' + units(i, score(last)) + ' best set'
                          : direct
                            ? 'Record your first set'
                            : gentle
                              ? 'There’s no rush.'
                              : 'Let’s set your first benchmark'}
                      </b>
                      <p>
                        {last
                          ? 'Personal best · ' +
                            units(i, best) +
                            (target ? '  /  Set ' + (sets.length + 1) + ' · ' + units(i, target) : '')
                          : move.weight && !kg
                            ? 'Enter the weight you’re using per hand.'
                            : direct
                              ? 'Your highest single set will be saved.'
                              : 'Go at your pace. I’ll remember your best set.'}
                      </p>
                      {goal && <small>My goal · {units(i, goal)}</small>}
                    </div>
                  </div>
                  {sets.length > 0 && (
                    <div>
                      {sets.map((x, j) => (
                        <div className="pair set" key={j}>
                          Set {j + 1} {last?.sets[j] ? ' · Ghost ' + last.sets[j] : ''}
                          <b>{units(i, x)}</b>
                          <button
                            disabled={busy}
                            title="Remove set"
                            onClick={() => setSets(sets.filter((_, k) => k !== j))}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {last && (
                    <div className="duel" aria-label="Live set comparison">
                      {[
                        [target ? 'Ghost' : 'Last best', reference],
                        ['You', n],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <b>{label}</b>
                          <div>
                            <i style={{ width: (100 * Number(value)) / Math.max(reference, n) + '%' }} />
                          </div>
                          <b>{value}</b>
                        </div>
                      ))}
                      <small>
                        {!n
                          ? 'Same exercise, same load. Go at your pace.'
                          : n === reference
                            ? 'Side by side!'
                            : n > reference
                              ? 'You’re ahead by ' + units(i, n - reference) + '!'
                              : 'Your round, your pace.'}
                      </small>
                    </div>
                  )}
                  <label className="center" htmlFor="count">
                    Set {sets.length + 1} · {unit}
                  </label>
                  <div className="stepper">
                    <button aria-label="Decrease" disabled={busy} onClick={() => change(n - 1)}>
                      <Minus />
                    </button>
                    <input
                      id="count"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      max="86400"
                      placeholder="0"
                      disabled={busy}
                      value={n || ''}
                      onChange={(e) => change(+e.target.value)}
                    />
                    <button aria-label="Increase" disabled={busy} onClick={() => change(n + 1)}>
                      <Plus />
                    </button>
                  </div>
                  {move.timed && (
                    <div className="pair">
                      <button
                        className="secondary grow"
                        onClick={() => setStart(start ? 0 : Date.now() - n * 1000)}
                      >
                        <Timer />
                        {start ? 'Pause' : n ? 'Resume' : 'Start timer'}
                      </button>
                      <button className="round" title="Reset timer" onClick={() => change(0)}>
                        <RotateCcw />
                      </button>
                    </div>
                  )}
                  {error && <p role="alert">{error}</p>}
                  <div className="pair actions">
                    <button className="secondary" disabled={busy || !n || sets.length >= 49} onClick={add}>
                      <Plus /> Add set
                    </button>
                    <button
                      className="primary grow"
                      disabled={busy || (!sets.length && !n)}
                      onClick={complete}
                    >
                      <Check />
                      {busy ? 'Saving…' : 'Finish workout'}
                    </button>
                  </div>
                  <small className="center">Finish saves all sets, including the current result.</small>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </dialog>
  )
}
