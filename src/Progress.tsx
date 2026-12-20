import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChartNoAxesColumn, Check, Flag, Target, Trophy, X } from 'lucide-react'
import { areaOfEntry, gear, moves, performance, score, units, type Entry, type Round } from './training'
import { goalLoad, keyFor, type Studio } from './anatomy'
import { Demo } from './Guide'
import './goals.css'

type GoalsProps = { log: Entry[]; allowed: number[]; studio: Studio }
type EditProps = GoalsProps & { initial: Round; save: (s: Studio) => Promise<void>; close: () => void }
const date = (v: number) => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
export function GoalDialog({ log, allowed, studio, initial, save, close }: EditProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, choose] = useState(initial.i)
  const [kg, weigh] = useState(
    initial.kg ?? log.find((e) => e.move === initial.i)?.kg ?? goalLoad(studio, initial.i),
  )
  const move = moves[i],
    key = keyFor(i, kg)
  const value = studio.goals?.[key]
  const [edits, edit] = useState<Record<string, string>>({})
  const goal = edits[key] ?? String(value ?? '')
  const [busy, wait] = useState(false),
    [error, warn] = useState('')
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const { first, latest, best } = performance(log, i, kg)
  async function commit(remove = false) {
    if (busy) return
    const goals = { ...studio.goals }
    if (remove) delete goals[key]
    else {
      if (move.weight && !(kg > 0 && kg <= 500)) return warn('Enter the weight of each dumbbell.')
      if (!Number.isInteger(+goal) || +goal < 1 || +goal > 86400)
        return warn('Choose a positive whole number.')
      goals[key] = +goal
    }
    wait(true)
    warn('')
    try {
      await save({ ...studio, goals })
      close()
    } catch {
      warn('We couldn’t save your goal. Please try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <dialog
      aria-label="Personal goal"
      ref={ref}
      onCancel={(e) => {
        if (busy) e.preventDefault()
        else close()
      }}
    >
      <button className="round close" aria-label="Close goal" disabled={busy} onClick={close}>
        <X />
      </button>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          commit()
        }}
      >
        <small className="eyebrow">
          <Flag size={16} />
          Future me
        </small>
        <h2>Choose your next goal</h2>
        <p>Pick a target for one set at your pace. You can change it anytime.</p>
        <label>
          Exercise
          <select
            aria-label="Goal exercise"
            className="goal-select"
            value={i}
            onChange={(e) => {
              const j = +e.target.value
              choose(j)
              weigh(log.find((r) => r.move === j)?.kg ?? goalLoad(studio, j))
              warn('')
            }}
          >
            {[...new Set([...allowed, initial.i])]
              .filter((j) => !moves[j].mobility)
              .map((j) => (
                <option value={j} key={j}>
                  {moves[j].name}
                </option>
              ))}
          </select>
        </label>
        {move.weight && (
          <label className="pair">
            Weight per dumbbell (kg)
            <input
              type="number"
              step=".01"
              min=".01"
              max="500"
              required
              placeholder="kg"
              value={kg || ''}
              onChange={(e) => weigh(+e.target.value)}
            />
          </label>
        )}
        {!!first && (
          <div className="strip">
            <b>Latest · {units(i, latest)}</b>
            <p>Best so far · {units(i, best)}</p>
          </div>
        )}
        <label>
          Target {move.timed ? 'seconds' : 'reps'}
          <input
            type="number"
            min="1"
            max="86400"
            inputMode="numeric"
            placeholder={move.timed ? 'Seconds' : 'Reps'}
            value={goal}
            onChange={(e) => {
              edit({ ...edits, [key]: e.target.value })
              warn('')
            }}
            required
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save goal'}
        </button>
        {value && (
          <button type="button" className="danger" disabled={busy} onClick={() => commit(true)}>
            Remove goal
          </button>
        )}
      </form>
    </dialog>
  )
}

function Trajectory({ history, goal }: { history: Entry[]; goal?: number }) {
  const recent = history.slice(-9)
  const [index, spot] = useState<number>()
  const top = Math.max(...recent.map(score), goal || 1)
  const x = (j: number) => (recent.length === 1 ? 150 : 12 + j * (276 / (recent.length - 1)))
  const y = (n: number) => 107 - (90 * n) / top
  const last = recent.length - 1
  const chosen = Math.min(index ?? last, last)
  if (!recent.length)
    return (
      <div className="future-empty">
        <img src="/ghost.svg" alt="" />
        <div>
          <h3>Your starting line</h3>
          <p>Save your first set and I’ll be here to train alongside you next time.</p>
        </div>
      </div>
    )
  const selected = recent[chosen],
    values = recent.map((e, j) => x(j) + ',' + y(score(e))).join(' ')
  return (
    <div className="plot">
      <div className="pair">
        <b>
          {date(selected.date)} · {units(selected.move, score(selected))}
        </b>
        <small>{recent.length === 1 ? 'First mark' : 'Last ' + recent.length + ' sessions'}</small>
      </div>
      <svg viewBox="0 0 300 116" width="100%" aria-label="Best set in each recent session" role="group">
        <defs>
          <linearGradient id="tint-under" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#8262ff" stopOpacity=".33" />
            <stop offset="100%" stopColor="#8262ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[17, 47, 77, 107].map((v) => (
          <path key={v} d={'M0 ' + v + 'H300'} stroke="#e1dfef" strokeWidth=".7" />
        ))}
        {goal && (
          <path d={'M0 ' + y(goal) + 'H300'} stroke="#008b82" strokeDasharray="4 3" strokeWidth="1.25" />
        )}
        {last > 0 && (
          <>
            <polygon points={'12,109 ' + values + ' 288,109'} fill="url(#tint-under)" />
            <polyline
              points={values}
              stroke="#7049f5"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        )}
        {recent.map((e, j) => (
          <g
            key={e.id}
            tabIndex={0}
            role="button"
            aria-label={date(e.date) + ', ' + units(e.move, score(e))}
            onClick={() => spot(j)}
            onMouseEnter={() => spot(j)}
            onFocus={() => spot(j)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') spot(j)
            }}
          >
            <circle
              cx={x(j)}
              cy={y(score(e))}
              r={chosen === j ? 10 : 12}
              fill={chosen === j ? '#714cf529' : 'transparent'}
            />
            <circle
              cx={x(j)}
              cy={y(score(e))}
              r={chosen === j ? 5.5 : 4}
              fill={chosen === j ? '#714cf5' : 'white'}
              stroke={chosen === j ? 'white' : '#714cf5'}
              strokeWidth="1.7"
            />
          </g>
        ))}
      </svg>
      <div className="pair">
        <small>{date(recent[0].date)}</small>
        <small>{goal ? 'Goal · ' + units(selected.move, goal) : 'Best set per round'}</small>
        <small>{date(recent[last].date)}</small>
      </div>
    </div>
  )
}
type ProgressProps = GoalsProps & {
  days: Set<number>
  weekly: number
  start: (r: Round) => void
  edit: (r: Round) => void
}
export function Progress({ log, studio, days, weekly, start, edit }: ProgressProps) {
  const [chosen, select] = useState('')
  const stats = log.filter((r) => !moves[r.move].mobility)
  const records = [
    ...new Map(
      stats
        .slice()
        .reverse()
        .map((e) => [keyFor(e.move, e.kg), e]),
    ).values(),
  ].sort((a, b) => b.date - a.date)
  const goals = Object.entries(studio.goals || {}).filter(([key]) => {
    const [i, kg] = key.split('-').map(Number)
    return moves[i] && !moves[i].mobility && (moves[i].weight ? kg > 0 && kg <= 500 : kg === 0)
  })
  const keys = [...new Set([...records.map((e) => keyFor(e.move, e.kg)), ...goals.map(([key]) => key)])]
  if (!keys.length) keys.push('0-0')
  const key = keys.includes(chosen) ? chosen : keys[0]
  const [i, kg] = key.split('-').map(Number),
    goal = studio.goals?.[key]
  const { first, latest, best, change, history } = performance(log, i, kg)
  const enough = history.length > 1
  const status = !first
    ? 'First mark'
    : goal && best >= goal
      ? 'Goal reached'
      : !enough
        ? 'Baseline set'
        : change > 0
          ? 'Above baseline'
          : change === 0
            ? 'At baseline'
            : 'Below baseline'
  const hasBest = records.some((e) => {
    const s = performance(log, e.move, e.kg)
    return s.best > s.first
  })
  const earned: [string, boolean][] = [
    ['First workout', log.length > 0],
    ['First rematch', records.length < stats.length],
    ['New record', hasBest],
    ['10 workouts', log.length >= 10],
  ]
  return (
    <>
      <section className="card progress future">
        <div className="future-info">
          <div className="pair">
            <small className="eyebrow">
              <Flag size={15} />
              Future me
            </small>
            <button className="textbtn" onClick={() => edit({ i, kg })}>
              <Target size={17} />
              {goal ? 'Edit goal' : 'Set a goal'}
            </button>
          </div>
          <select
            aria-label="Track exercise"
            value={key}
            className="goal-select"
            onChange={(e) => select(e.target.value)}
          >
            {keys.map((k) => {
              const [m, l] = k.split('-').map(Number)
              return (
                <option value={k} key={k}>
                  {moves[m].name} · {gear(m, l)}
                </option>
              )
            })}
          </select>
          <h2>{status}</h2>
          <p>
            {!first
              ? 'Your first workout sets your baseline.'
              : !enough
                ? 'Compare your next best set to your first.'
                : (change === 0
                    ? 'Your latest set matches your first.'
                    : units(i, Math.abs(change)) +
                      (change > 0 ? ' more' : ' fewer') +
                      ' than your first session.') + ' Same exercise and weight.'}
          </p>
          <div className="levels">
            {['First', 'Latest', 'Best', 'Goal'].map((s, k) => {
              const value = [first, latest, best, goal][k]
              return (
                <div key={s}>
                  <small>{s}</small>
                  <b>{value ? units(i, value) : '–'}</b>
                </div>
              )
            })}
          </div>
          <button className="primary" onClick={() => start({ i, kg })}>
            {first ? 'Start rematch' : 'Set first mark'} <ArrowRight size={18} />
          </button>
        </div>
        <Trajectory key={key + ':' + history.length} history={history} goal={goal} />
      </section>
      {!!goals.length && (
        <section className="card progress">
          <div className="pair">
            <h2>My goals</h2>
            <button className="textbtn" onClick={() => edit({ i: 0 })}>
              Add a goal
            </button>
          </div>
          {goals.map(([k, n]) => {
            const [m, l] = k.split('-').map(Number)
            const record = performance(log, m, l).best
            return (
              <div className="record" key={k}>
                <div className="thumb">
                  <Demo i={m} />
                </div>
                <div className="grow">
                  <b>
                    {moves[m].name} · {gear(m, l)}
                  </b>
                  <p>
                    Best {record || '–'} / {units(m, n)}
                    {record >= n ? ' · Reached' : ''}
                  </p>
                  <div className="goal-meter">
                    <i style={{ width: Math.min(100, (record / n) * 100) + '%' }} />
                  </div>
                </div>
                <button
                  className="textbtn"
                  onClick={() => {
                    select(k)
                    window.scrollTo(0, 0)
                  }}
                >
                  Track <ChartNoAxesColumn size={17} />
                </button>
                <button className="textbtn" onClick={() => edit({ i: m, kg: l })}>
                  Edit
                </button>
              </div>
            )
          })}
        </section>
      )}
      <section className="card progress">
        <div className="pair">
          <h2>Weekly challenge</h2>
          <b>
            {days.size} of {weekly} days
          </b>
        </div>
        <p>
          {days.size >= weekly
            ? 'Goal reached! Take a moment to enjoy that.'
            : 'Train on ' + weekly + ' different days this week. Multiple rounds on one day count once.'}
        </p>
        <div className="week">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, j) => (
            <div className={days.has(j) ? 'yes' : ''} key={day}>
              {day}
              <i>{days.has(j) ? <Check /> : '–'}</i>
            </div>
          ))}
        </div>
        <h2>Milestones</h2>
        <div className="badges">
          {earned.map(([label, won]) => (
            <span key={label} className={won ? 'won' : ''} aria-label={label + (won ? ' earned' : ' locked')}>
              <Trophy size={18} />
              {label}
            </span>
          ))}
        </div>
        {!!records.length && (
          <>
            <h2>Personal bests</h2>
            <p>Best single sets, grouped by exercise and weight.</p>
            {records.map((e) => (
              <div className="record" key={e.id}>
                <div className="grow">
                  <b>{moves[e.move].name}</b>
                  <p>
                    {gear(e.move, e.kg)} · {areaOfEntry(e)}
                  </p>
                </div>
                <strong>{units(e.move, performance(log, e.move, e.kg).best)}</strong>
                <button
                  className="textbtn"
                  onClick={() => start({ i: e.move, kg: e.kg, focus: areaOfEntry(e) })}
                >
                  Rematch <ArrowRight size={17} />
                </button>
              </div>
            ))}
          </>
        )}
      </section>
    </>
  )
}
