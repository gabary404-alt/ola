import { useEffect, useState } from 'react'
import { type Focus } from './anatomy'
import { notes, reading, routeFor, series } from './plans'
import { moves } from './training'
import { Demo } from './Guide'
import type { Stop } from './journal'
export function Routines({
  focus,
  gear,
  busy,
  plan,
}: {
  focus: Focus
  gear: boolean
  busy: boolean
  plan: (steps: Stop[]) => void
}) {
  const [n, pick] = useState(0),
    [load, useGear] = useState(false)
  const [text, key] = notes[focus]
  const stops = routeFor(n, load)
  return (
    <div className="plans">
      <div className="plan-nav">
        {series.map((v, i) => (
          <button key={v.name} aria-pressed={n === i} onClick={() => pick(i)}>
            {v.name}
            <small>{v.why}</small>
          </button>
        ))}
      </div>
      <div className="stack">
        <h3>{series[n].name}</h3>
        {gear && series[n].steps.some((s) => s[2] != null) && (
          <label>
            <input type="checkbox" checked={load} onChange={(e) => useGear(e.target.checked)} /> Include
            dumbbells
          </label>
        )}
        {stops.map(({ i, focus }) => (
          <div className="plan-row" key={focus}>
            <span className="thumb">
              <Demo i={i} />
            </span>
            <div>
              <b>{moves[i].name}</b>
              <small>
                {focus} · {moves[i].mobility ? 'Mobility' : moves[i].weight ? 'Dumbbells' : 'Bodyweight'}
              </small>
            </div>
          </div>
        ))}
        <button disabled={busy} className="primary" onClick={() => plan(stops)}>
          {busy ? 'Finish or cancel your current route' : 'Customize this route'}
        </button>
        <small>
          Warm up before starting. Choose a comfortable number of reps, rest between sets and stop if you feel
          pain.
        </small>
      </div>
      <div className="plan-note">
        <b>On your map · {focus}</b>
        <p>{text}</p>
        <a href={reading[key][1]} target="_blank" rel="noreferrer">
          {reading[key][0]} ↗
        </a>
      </div>
    </div>
  )
}
const reset = [
  ['Unclench', 'Rest your tongue just behind your top front teeth. Let your teeth separate slightly.'],
  ['Soften your brow', 'Let your eyebrows settle. Release any tension across your forehead.'],
  ['Rest your eyes', 'Close your eyes gently if comfortable. Keep breathing normally and relax your cheeks.'],
]
export function Face() {
  const [count, tick] = useState(0),
    [active, go] = useState(false)
  const stage = Math.min(2, Math.floor(count / 10))
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => tick((c) => Math.min(30, c + 1)), 1000)
    return () => clearInterval(id)
  }, [active])
  useEffect(() => {
    if (count === 30) go(false)
  }, [count])
  return (
    <div className="stack face-reset">
      <div className="face-art" data-step={stage}>
        <svg
          viewBox="0 0 160 160"
          width="160"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        >
          <circle cx="80" cy="80" r="72" opacity=".25" />
          <circle
            cx="80"
            cy="80"
            r="72"
            transform="rotate(-90 80 80)"
            pathLength="30"
            strokeDasharray={count + ' 31'}
          />
          <path
            d="M39 70 Q33 28 80 25 Q127 28 121 70 L115 96 Q110 118 88 131 Q80 135 72 131 Q50 118 45 96Z"
            opacity=".6"
          />
          <path d="M53 67 Q62 62 71 68 M89 68 Q98 62 107 67" opacity={stage === 1 ? 1 : 0.45} />
          <path d="M54 77Q62 82 70 77 M90 77 Q98 82 106 77" opacity={stage === 2 ? 1 : 0.55} />
          <path d="M70 108 Q80 111 90 108" opacity={stage === 0 ? 1 : 0.55} />
        </svg>
      </div>
      <div aria-live="polite">
        <h3>{count === 30 ? 'Take that ease with you' : reset[stage][0]}</h3>
        <p>{count === 30 ? 'Your 30-second reset is complete.' : reset[stage][1]}</p>
      </div>
      <button
        className="primary"
        onClick={() => {
          if (count === 30) tick(0)
          go(!active)
        }}
      >
        {active ? 'Pause' : count === 30 ? 'Repeat' : count ? 'Continue' : 'Begin'} ·{' '}
        {count === 30 ? 30 : 30 - count}s
      </button>
      <small>Relaxation only. Skip any uncomfortable motion. No scoring or appearance targets.</small>
      <small>
        <a
          href="https://www.uhnm.nhs.uk/media/ndcomodo/tmj-leaflet-aug-2025-new-template.pdf#page=3"
          rel="noreferrer"
          target="_blank"
        >
          Jaw guidance ↗
        </a>{' '}
        ·{' '}
        <a
          href="https://www.cuh.nhs.uk/patient-information/systematic-focusing-relaxation-technique/"
          rel="noreferrer"
          target="_blank"
        >
          Face relaxation ↗
        </a>
      </small>
    </div>
  )
}
