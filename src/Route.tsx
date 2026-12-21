import { useState } from 'react'
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  MapPinPlus,
  Route as Trail,
  Sparkles,
  X,
} from 'lucide-react'
import { type Focus, targets } from './anatomy'
import { AreaIndex } from './Explorer'
import { Demo } from './Guide'
import { moves } from './training'
import { maxStops, suggestStops, type Route, type Stop } from './journal'
import './route.css'

type Props = {
  route: Route
  trained: Set<Focus>
  gear: boolean
  zone: Focus
  select: (z: Focus) => void
  update: (r?: Route) => void
  begin: () => void
}
export function RouteBuilder({ route, trained, gear, zone, select, update, begin }: Props) {
  const [adding, show] = useState(false)
  const [stop, confirm] = useState(false)
  const { stops, started, completed } = route
  const count = stops.length
  const done = completed.length
  const options = (z: Focus) => targets(z).filter((i) => gear || !moves[i].weight)
  const warmUp = (
    [
      { i: 45, focus: 'Ankles' },
      { i: 29, focus: 'Upper traps' },
      { i: 35, focus: 'Wrists' },
    ] as Stop[]
  ).find((w) => !stops.some((s) => s.focus === w.focus) && moves[w.i].mobility)
  const suggestions = suggestStops(route, trained, gear)
  function replace(stops: Stop[]) {
    update({ ...route, stops })
  }
  function remove(z: Focus) {
    const rest = stops.filter((s) => s.focus !== z)
    replace(rest)
    if (zone === z) select(rest[0].focus)
  }
  function earlier(k: number) {
    const copy = stops.slice()
    copy.splice(k - 1, 0, ...copy.splice(k, 1))
    replace(copy)
  }
  return (
    <section className="card choose itinerary" aria-label="Training route">
      <div className="pair">
        <h2>
          <Trail size={22} />
          {started ? 'Your route' : 'Plan route'}
        </h2>
        <button className="textbtn" onClick={() => (started ? confirm(true) : update())}>
          {started ? 'End route' : 'Cancel'}
        </button>
      </div>
      <p aria-live="polite">
        {started
          ? done + ' of ' + count + ' stops saved · Resume in this tab.'
          : count === maxStops
            ? 'Route full. Remove a stop to add another.'
            : 'Tap the body to link up to five areas.'}
      </p>
      {!started && count < maxStops && warmUp && !moves[stops[0].i].mobility && (
        <button className="textbtn" onClick={() => replace([warmUp, ...stops])}>
          Add warm-up · {moves[warmUp.i].name}
        </button>
      )}
      <ol className="stop-list">
        {stops.map(({ i, focus }, k) => {
          const complete = k < done
          const current = started ? done === k : focus === zone
          return (
            <li key={focus} data-state={complete ? 'done' : current ? 'active' : 'planned'}>
              <span className="stop-num">{complete ? <Check size={14} strokeWidth={3} /> : k + 1}</span>
              <div className={'thumb tint' + (k % 3)}>
                <Demo i={i} />
              </div>
              <div className="grow">
                <button
                  className="stop-focus"
                  aria-label={'Show ' + focus + ' on map'}
                  onClick={() => select(focus)}
                >
                  {focus}
                  {k === 0 && moves[i].mobility ? ' · Warm-up' : ''}
                </button>
                {started ? (
                  <small>{moves[i].name}</small>
                ) : (
                  <label className="stop-move">
                    <select
                      aria-label={'Exercise for ' + focus}
                      value={i}
                      onChange={(e) =>
                        replace(stops.map((s) => (s.focus === focus ? { i: +e.target.value, focus } : s)))
                      }
                    >
                      {options(focus).map((m) => (
                        <option key={m} value={m}>
                          {moves[m].name}
                          {moves[m].weight ? ' · Dumbbells' : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={14} />
                  </label>
                )}
              </div>
              {!started && (
                <>
                  {k > 0 && (
                    <button
                      className="stop-edit"
                      aria-label={'Move ' + focus + ' up'}
                      title="Move up"
                      onClick={() => earlier(k)}
                    >
                      <ArrowUp size={16} />
                    </button>
                  )}
                  {count > 1 && (
                    <button
                      className="stop-edit"
                      aria-label={'Remove ' + focus}
                      title="Remove stop"
                      onClick={() => remove(focus)}
                    >
                      <X size={16} />
                    </button>
                  )}
                </>
              )}
            </li>
          )
        })}
      </ol>
      {!started && count < maxStops && (
        <div className="pair route-plus">
          <button className="textbtn" onClick={() => show(true)}>
            <MapPinPlus size={17} />
            Add area
          </button>
          {suggestions !== route && (
            <button
              className="textbtn"
              title="Let Ghost add areas, favoring ones you haven’t trained this week"
              onClick={() => update(suggestions)}
            >
              <Sparkles size={16} />
              Ghost picks
            </button>
          )}
        </div>
      )}
      {stop ? (
        <div className="strip end-confirm">
          <b>End this route?</b>
          <p>Your saved rounds stay in History.</p>
          <div className="pair">
            <button className="textbtn" onClick={() => confirm(false)}>
              Keep route
            </button>
            <button className="textbtn" onClick={() => update()}>
              Confirm end
            </button>
          </div>
        </div>
      ) : (
        <button className="primary" onClick={begin}>
          {started ? 'Continue route' : count === 1 ? 'Start one stop' : 'Start route'}
          <ArrowRight size={19} />
        </button>
      )}
      {adding && (
        <AreaIndex
          zone={zone}
          exclude={stops.map((s) => s.focus)}
          select={(z) => {
            show(false)
            select(z)
          }}
          close={() => show(false)}
        />
      )}
    </section>
  )
}
