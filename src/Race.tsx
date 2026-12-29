import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Flag, Hand, Pause, Play, RotateCcw, Timer, Undo2 } from 'lucide-react'
import type { Look } from './anatomy'
import { moves, score, units, type Entry, type Round } from './training'
import { Duel } from './Duel'
import { Track } from './Track'
import {
  clockText,
  difference,
  eligibleAmount,
  paceText,
  raceKey,
  readFinish,
  saveFinish,
  type Finish,
  type Snapshot,
} from './raceClock'
import './race.css'

type Props = {
  log: Entry[]
  current: Round
  start: (round: Round) => void
  user: string
  close: () => void
  running: boolean
  scene?: Look['scene']
  direct?: boolean
}

type RoundState = {
  start: number
  initial: Snapshot
  splits: number[]
  result?: Finish
}

export function Race({ log, current, start, user, close, running, scene, direct }: Props) {
  const { i, focus } = current,
    m = moves[i]
  const last = log.find((e) => e.move === i)
  const allow = !running && !m.mobility && !m.timed && !m.weight
  const [mode, choose] = useState(!!direct && allow)
  const timed = running || mode
  const [amount, amountTo] = useState(running ? 1 : Math.min(100, last ? score(last) : 5))
  const [tap, toggle] = useState(!!direct && allow)
  const [round, change] = useState<RoundState>()
  const [elapsed, tick] = useState(0)
  const [status, statusTo] = useState<'new' | 'saving' | 'saved' | 'changed' | 'unavailable'>('new')
  const [revision, refresh] = useState(0)
  const [playback, seek] = useState<number>()
  const action = useRef<HTMLButtonElement>(null)
  const active = !!round && !round.result
  const done = round?.result
  const pending = status === 'saving'
  const valid = eligibleAmount(running, amount)
  const count = running ? 0 : amount
  const key = raceKey(user, i, 0, running, amount)
  // Keep the opponent fixed during the attempt, even if another tab saves.
  const loaded = useMemo<Snapshot>(
    () => (valid && timed ? readFinish(key, count) : { raw: null }),
    [valid, timed, key, count, revision],
  )
  const snapshot = round?.initial ?? loaded
  const rival = snapshot.rival
  const replaying = playback !== undefined
  const [reduced, reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const changed = () => {
      reduce(media.matches)
      seek(undefined)
    }
    const reload = (e: StorageEvent) => {
      if (!e.key || e.key === key) refresh((v) => v + 1)
    }
    window.addEventListener('storage', reload)
    media.addEventListener('change', changed)
    return () => {
      window.removeEventListener('storage', reload)
      media.removeEventListener('change', changed)
    }
  }, [key])

  useEffect(() => {
    if (!active || !round) return
    const origin = round.start
    const update = () => {
      if (!document.hidden) tick(Math.max(0, Math.round(performance.now() - origin)))
    }
    const job = setInterval(update, reduced ? 100 : 43)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(job)
      document.removeEventListener('visibilitychange', update)
    }
  }, [active, round?.start, reduced])

  const duration = Math.max(done?.time ?? 0, rival?.time ?? 0)
  useEffect(() => {
    if (!replaying) return
    const origin = performance.now()
    const length = Math.min(6500, Math.max(2400, duration))
    let frame = 0,
      last = origin - 33
    function step(now: number) {
      const ratio = (now - origin) / length
      if (ratio >= 1 || document.hidden) {
        seek(undefined)
        return
      }
      if (now - last >= 30) {
        seek(duration * Math.max(0, ratio))
        last = now
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [replaying, duration])

  function reset() {
    change(undefined)
    tick(0)
    seek(undefined)
    statusTo('new')
    refresh((v) => v + 1)
  }
  function begin() {
    if (!valid || round) return
    const initial = readFinish(key, count)
    change({ start: performance.now(), initial, splits: [] })
    tick(0)
  }
  function mark() {
    if (!active || !round) return
    const time = Math.max(1, Math.round(performance.now() - round.start))
    const previous = round.splits.at(-1)
    if (tap && time - (previous ?? 0) < 160) return
    const splits = tap ? [...round.splits, time] : []
    const last = !tap || splits.length === amount
    tick(time)
    change({
      ...round,
      splits,
      result: last ? { date: Date.now(), time, ...(tap ? { splits } : {}) } : undefined,
    })
  }
  function undo() {
    if (!round?.splits.length || pending || status === 'saved' || status === 'changed') return
    seek(undefined)
    tick(Math.round(performance.now() - round.start))
    change({ ...round, splits: round.splits.slice(0, -1), result: undefined })
    requestAnimationFrame(() => action.current?.focus({ preventScroll: true }))
  }
  async function save() {
    if (!done || !round || pending || replaying) return
    statusTo('saving')
    statusTo(await saveFinish(key, round.initial, done))
  }
  const feedback = done && (rival ? difference(done.time, rival.time) : 'First finish')
  const actionName = active ? (tap ? 'Mark rep' : 'Finish timer') : 'Start timer'
  return (
    <div className="stack race-panel">
      {!running && (!direct || !mode) && (
        <div hidden={timed}>
          <Duel timed={timed} />
        </div>
      )}
      <div className="race-heading">
        <h3>{running ? 'Run your distance' : m.name}</h3>
        {allow && (
          <div className="segmented">
            <button
              disabled={active || pending}
              aria-pressed={!mode}
              onClick={() => {
                reset()
                choose(false)
              }}
            >
              More reps
            </button>
            <button aria-pressed={mode} onClick={() => choose(true)}>
              Faster finish
            </button>
          </div>
        )}
      </div>
      {timed ? (
        <div className="time-trial">
          <Track
            scene={scene || 'Rain'}
            amount={valid ? amount : 0}
            distance={running}
            rival={rival}
            marks={round?.splits || []}
            tap={tap}
            active={active}
            finish={done}
            at={playback ?? elapsed}
            reduced={reduced}
            replay={replaying}
          />
          {done ? (
            <div className="race-result">
              <div className="race-verdict" role="status">
                <span>
                  <b>{feedback}</b>
                  <small>
                    {running
                      ? paceText(done.time, amount) + ' · ' + amount + ' km'
                      : units(i, amount) + ' · ' + m.name}
                  </small>
                </span>
                {!reduced && tap && (
                  <button
                    type="button"
                    className="race-replay"
                    onClick={() => seek(replaying ? undefined : 0)}
                  >
                    {replaying ? <Pause size={15} /> : <Play size={15} />}
                    {replaying ? 'End replay' : 'Replay race'}
                  </button>
                )}
              </div>
              {tap && (
                <details className="splits">
                  <summary>Rep times · {round.splits.length}</summary>
                  <div className="split-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Rep</th>
                          <th>You</th>
                          {rival?.splits && (
                            <>
                              <th>Ghost</th>
                              <th>Gap</th>
                            </>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {round.splits.map((v, n) => (
                          <tr key={n}>
                            <th scope="row">{n + 1}</th>
                            <td>{clockText(v)}</td>
                            {rival?.splits && (
                              <>
                                <td>{clockText(rival.splits[n])}</td>
                                <td>{difference(v, rival.splits[n])}</td>
                              </>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
              {status === 'changed' ? (
                <p role="alert">
                  Your saved rival changed. This finish stayed separate. Reset to load the latest time.
                </p>
              ) : status === 'saved' ? (
                <p className="race-saved" role="status">
                  <Check size={18} /> Saved for your next round
                </p>
              ) : (
                <>
                  <button
                    className="primary"
                    onClick={save}
                    disabled={pending || replaying || snapshot.unavailable}
                  >
                    {pending ? 'Saving…' : 'Save as next rival'}
                  </button>
                  {status === 'unavailable' && (
                    <p role="alert">Unable to save in this browser. Your result is still here.</p>
                  )}
                </>
              )}
              <div className="race-reset">
                {tap && status !== 'changed' && status !== 'saved' && (
                  <button className="textbtn" disabled={pending || replaying} onClick={undo}>
                    <Undo2 size={16} /> Undo last rep
                  </button>
                )}
                <button className="textbtn" disabled={pending} onClick={reset}>
                  <RotateCcw size={15} />
                  Reset timer
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="target-line">
                <label className="pair">
                  {running ? 'Distance (km)' : 'Fixed reps'}
                  <input
                    type="number"
                    inputMode={running ? 'decimal' : 'numeric'}
                    min={running ? 0.01 : 1}
                    max={running ? 200 : 100}
                    step={running ? 0.01 : 1}
                    value={amount || ''}
                    disabled={active}
                    aria-invalid={!valid}
                    onChange={(e) => amountTo(Number(e.currentTarget.value))}
                  />
                </label>
                {!running && (
                  <div className="rep-mode">
                    <button aria-pressed={!tap} disabled={active} onClick={() => toggle(false)}>
                      <Timer size={15} />
                      Timer only
                    </button>
                    <button aria-pressed={tap} disabled={active} onClick={() => toggle(true)}>
                      <Hand size={15} />
                      Tap each rep
                    </button>
                  </div>
                )}
              </div>
              <p className="race-hint" id="race-hint">
                {!valid
                  ? running
                    ? 'Choose 0.01 to 200 km, in steps of 0.01 km.'
                    : 'Choose 1 to 100 whole reps.'
                  : running
                    ? 'Use a known route. Finish the timer at the end of your run. No GPS is used.'
                    : tap
                      ? active
                        ? 'Tap after each rep. The last tap stops the clock.'
                        : rival?.splits
                          ? 'Your last rep times drive the red runner. Tap after each rep or let a partner count.'
                          : 'Tap after each rep or let a partner count. Save the finish to race this rhythm next time.'
                      : 'Finish the timer after all reps. Take your time and keep your form.'}
              </p>
              <button
                className="primary race-action"
                aria-label={actionName}
                aria-describedby="race-hint"
                ref={action}
                disabled={!valid}
                onKeyDown={(e) => {
                  if (e.repeat) e.preventDefault()
                }}
                onClick={active ? mark : begin}
              >
                {active ? <Flag size={19} /> : <Play size={18} />}
                {actionName}
                {active && tap ? ' · ' + ((round?.splits.length ?? 0) + 1) + ' of ' + amount : ''}
              </button>
              {active && tap && (
                <button className="textbtn undo-mark" disabled={!round.splits.length} onClick={undo}>
                  <Undo2 size={15} /> Undo last rep
                </button>
              )}
            </>
          )}
          <small className="race-note">
            {snapshot.unavailable
              ? 'Saved times are unavailable. You can still time this round.'
              : active
                ? 'Closing stops this round.'
                : status === 'saved'
                  ? 'Only this browser remembers your rival.'
                  : rival
                    ? 'Last finish · ' +
                      clockText(rival.time) +
                      ' · ' +
                      new Date(rival.date).toLocaleDateString()
                    : 'Times stay in this browser. Only saved finishes count.'}
          </small>
        </div>
      ) : (
        <>
          <p>
            {m.mobility
              ? 'Mobility stays unscored. Move at your own pace.'
              : last
                ? 'Best set last time · ' +
                  units(i, score(last)) +
                  (last.kg ? ' at ' + last.kg + ' kg each' : '') +
                  '.'
                : 'Set your first mark today. Ghost will remember it for next time.'}
          </p>
          <button
            className="primary"
            onClick={() => {
              close()
              start({ i, focus })
            }}
          >
            {m.mobility ? 'Move together' : m.timed ? 'Hold longer' : 'Train with Ghost'}
          </button>
        </>
      )}
    </div>
  )
}
