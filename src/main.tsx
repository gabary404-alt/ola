import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronRight,
  Dumbbell,
  History,
  Moon,
  Sun,
  Map,
  Orbit,
  Route as Trail,
  Settings2,
  Swords,
  Target,
  Trash2,
  Flag,
  UserRound,
} from 'lucide-react'
import '@fontsource-variable/outfit'
import '@fontsource-variable/manrope'
import './style.css'
import Atlas from './Explorer'
import { Demo } from './Guide'
import {
  areas,
  areaOf,
  body,
  cleanStudio,
  goalLoad,
  isFocus,
  keyFor,
  sections,
  targets,
  type Focus,
  type Studio,
} from './anatomy'
import { GoalDialog, Progress } from './Progress'
import {
  areaOfEntry,
  moves,
  score,
  units,
  week,
  weeklyEntries,
  gear,
  type Round,
  type Entry,
  type Profile,
} from './training'
import { db, guest, read, update, type Athlete, type Data } from './storage'
import { Club } from './Club'
import { Workout } from './Workout'
import './premiere.css'
import { Settings } from './Settings'
import { Replay } from './Replay'
import { RouteBuilder } from './Route'
import { addStop, advanceRoute, readRoute, relatedSearch, safeRoute, storeRoute, type Route } from './journal'

const tabs = ['Body map', 'Exercises', 'Progress', 'History', 'Replay']
const icons = [Map, Dumbbell, ChartNoAxesColumn, History, Orbit]
const date = (v: number) =>
  new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
function App() {
  const [user, setUser] = useState<Athlete | null>(db ? null : guest)
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_, session) =>
      setUser(session ? { id: session.user.id, email: session.user.email } : guest),
    )
    return () => data.subscription.unsubscribe()
  }, [])
  return user ? <Home user={user} key={user.id} /> : <p className="center">Opening OLA…</p>
}
function Theme() {
  const [night, set] = useState(() => {
    try {
      return localStorage.getItem('ola-theme') === 'dark'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = night ? 'dark' : 'light'
  }, [night])
  return (
    <button
      className="iconbtn"
      aria-label={night ? 'Use light mode' : 'Use dark mode'}
      title={night ? 'Use light mode' : 'Use dark mode'}
      onClick={() => {
        try {
          localStorage.setItem('ola-theme', night ? 'light' : 'dark')
        } catch {
          /* The switch can still work for this visit. */
        }
        set(!night)
      }}
    >
      {night ? <Sun /> : <Moon />}
    </button>
  )
}
function Home({ user }: { user: Athlete }) {
  const [data, setData] = useState<Data>(),
    [failed, fail] = useState(false)
  const [tab, go] = useState(0)
  const [settings, edit] = useState(false),
    [active, start] = useState<Round & { step?: number }>()
  const routeKey = 'ola-route:' + user.id
  const [route, saveRoute] = useState<Route | undefined>(() => readRoute(routeKey, true))
  const pendingStop = route?.stops[route.completed.length]
  const [zone, pick] = useState<Focus>(pendingStop?.focus ?? 'Chest'),
    [choice, choose] = useState(pendingStop?.i ?? 0)
  const [scope, setScope] = useState<string[]>()
  const [recentre, turn] = useState(0)
  function keepRoute(v?: Route) {
    saveRoute(v)
    storeRoute(routeKey, v && v.completed.length < v.stops.length ? v : undefined)
  }
  useEffect(() => {
    if (data?.profile.gear === false && route && route.completed.length < route.stops.length) {
      keepRoute(safeRoute(route, false))
    }
  }, [data?.profile.gear])
  const [goal, adjust] = useState<Round>(),
    [more, extend] = useState(false)
  const [query, search] = useState(''),
    [group, filter] = useState('All')
  const [remove, ask] = useState(''),
    [error, warn] = useState('')
  const [today, time] = useState(() => new Date())
  useEffect(() => {
    let live = true
    function load() {
      read(user)
        .then((d) => {
          if (live) setData(d)
        })
        .catch(() => {
          if (live) fail(true)
        })
    }
    load()
    const tick = setInterval(() => time(new Date()), 60000)
    window.addEventListener('storage', load)
    return () => {
      live = false
      clearInterval(tick)
      window.removeEventListener('storage', load)
    }
  }, [user.id])
  async function change(v: Profile | Entry | string) {
    setData(await update(user, v))
    time(new Date())
  }
  if (!data)
    return (
      <div className="center loading">
        {failed ? (
          <>
            <p>We couldn’t open your training log.</p>
            <button className="secondary" onClick={() => location.reload()}>
              Retry
            </button>
            {db && (
              <button className="secondary" onClick={() => db?.auth.signOut({ scope: 'local' })}>
                Use guest profile
              </button>
            )}
          </>
        ) : (
          'Opening OLA…'
        )}
      </div>
    )
  const { profile, log } = data
  const allowed = moves.map((_, i) => i).filter((i) => profile.gear || !moves[i].weight)
  const studio = cleanStudio(profile.studio)
  const saveStudio = (s: Studio) => change({ ...profile, studio: cleanStudio(s) })
  const options = targets(zone).filter((i) => allowed.includes(i))
  const trained = new Set(weeklyEntries(log, today).map(areaOfEntry))
  const selected = options.includes(choice) ? choice : options[0]
  const days = week(log, today)
  const previous = log.find((r) => r.move === selected)
  const mobility = moves[selected].mobility
  const currentWeight = previous?.kg ?? goalLoad(studio, selected)
  const target = studio.goals?.[keyFor(selected, currentWeight)]
  const short = options.slice(0, 3)
  if (!short.includes(selected)) short[2] = selected
  const rematch = previous && !mobility
  const mood = studio.voice
  function ghostLine() {
    if (mobility)
      return mood === 'Direct'
        ? 'Comfortable motion. No score this time.'
        : mood === 'Gentle'
          ? 'I’m right here. Move as little or as much as feels good.'
          : 'Let’s loosen up together. No score, just a little movement.'
    if (previous) {
      const value = units(selected, score(previous)) + (previous.kg ? ' at ' + previous.kg + ' kg each' : '')
      return mood === 'Gentle'
        ? 'Last round, ' + value + '. There’s no rush. I’m with you.'
        : mood === 'Direct'
          ? 'Previous best set · ' + value + '. Match the movement and load.'
          : 'Your best set last time was ' + value + '. Ready for a rematch?'
    }
    return mood === 'Gentle' ? (
      'I’m Ghost. I’ll be here at every step. Let’s start small.'
    ) : mood === 'Direct' ? (
      'Set a baseline. I’ll track your best set for next time.'
    ) : (
      <>
        I’m Ghost, your training rival.
        <br />
        Let’s set your first mark!
      </>
    )
  }
  function matches(i: number) {
    const list = areas.filter((z) => targets(z).includes(i))
    const haystack = [
      moves[i].name,
      moves[i].zone,
      moves[i].level,
      moves[i].weight ? 'dumbbells' : 'bodyweight',
      ...list.map(relatedSearch),
    ]
      .join(' ')
      .toLowerCase()
    return (
      (!isFocus(group) || list.includes(group)) &&
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((word) => haystack.includes(word))
    )
  }
  function nav(i: number, rounds?: string[]) {
    go(i)
    ask('')
    setScope(rounds)
    window.scrollTo(0, 0)
  }
  function select(z: Focus, indexed = false) {
    pick(z)
    choose(targets(z).find((i) => allowed.includes(i))!)
    extend(false)
    if (indexed) turn((n) => n + 1)
    if (route) {
      const next = addStop(route, z, profile.gear)
      if (next !== route) keepRoute(next)
    }
  }
  function plan() {
    if (!route) keepRoute({ stops: [{ i: selected, focus: zone }], completed: [], started: false })
    if (tab !== 0) nav(0)
    if (matchMedia('(max-width:880px)').matches)
      requestAnimationFrame(() => document.querySelector('.home')?.scrollIntoView({ block: 'start' }))
  }
  function begin() {
    if (!route) return
    const step = route.completed.length
    const s = route.stops[step]
    if (!s) {
      keepRoute()
      start(undefined)
      nav(4, route.completed)
      return
    }
    if (!route.started) keepRoute({ ...route, started: true })
    pick(s.focus)
    choose(s.i)
    turn((n) => n + 1)
    start({ ...s, step })
  }
  async function saveRound(entry: Entry) {
    await change(entry)
    if (active?.step !== undefined && route) keepRoute(advanceRoute(route, entry))
  }
  function closeRound() {
    start(undefined)
    if (route && route.completed.length === route.stops.length) keepRoute()
    else if (pendingStop && active?.step !== undefined) {
      pick(pendingStop.focus)
      choose(pendingStop.i)
      turn((n) => n + 1)
    }
  }
  const step = active?.step
  const stop = step === undefined ? undefined : route?.stops[step + 1]
  function row(i: number, library = false) {
    const m = moves[i],
      chosen = i === selected && !library
    return (
      <button
        className={'move' + (chosen ? ' chosen' : '')}
        {...(!library ? { 'aria-pressed': chosen } : {})}
        key={i}
        onClick={() => (library ? start({ i, focus: isFocus(group) ? group : areaOf(i) }) : choose(i))}
      >
        <div className={'thumb tint' + (i % 3)}>
          <Demo i={i} />
        </div>
        <div className="grow">
          <b>{m.name}</b>
          <small>
            {library ? (isFocus(group) ? group : areaOf(i)) : m.weight ? 'Dumbbells' : 'Bodyweight'}{' '}
            <span>•</span> {m.level}
          </small>
        </div>
        {library ? (
          <ChevronRight />
        ) : (
          <span className="radio">{chosen && <Check size={14} strokeWidth={3.5} />}</span>
        )}
      </button>
    )
  }
  return (
    <>
      <header>
        <div className="shell top">
          <button className="brand" aria-label="OLA home" onClick={() => nav(0)}>
            <svg viewBox="0 0 111 40" width="93" fill="currentColor">
              <g transform="skewX(-13) translate(9 0)">
                <circle cx="19" cy="20" r="13.8" fill="none" stroke="currentColor" strokeWidth="9" />
                <path d="M10 23L28 15L17 27ZM42 2H52V29H68L64 38H42ZM66 38L80 2H93L106 38H95L87 12L77 38Z" />
                <path d="M80 24H95V32H80Z" />
              </g>
            </svg>
          </button>
          <nav>
            {[0, 1, 4, 2, 3].map((i) => {
              const Icon = icons[i]
              return (
                <button key={i} aria-current={tab === i ? 'page' : undefined} onClick={() => nav(i)}>
                  <Icon />
                  {tabs[i]}
                </button>
              )
            })}
          </nav>
          <div className="account">
            <Theme />
            <button className="iconbtn" title="Training preferences" onClick={() => edit(true)}>
              <Settings2 />
            </button>
            <button className="user" aria-label="Your profile" onClick={() => edit(true)}>
              <span>{profile.name === 'Athlete' ? <UserRound /> : profile.name[0].toUpperCase()}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell" data-coach={studio.coach}>
        <div className="intro">
          <div>
            <h1>
              {tab === 4 ? (
                'Body replay'
              ) : tab ? (
                tabs[tab]
              ) : (
                <>
                  Hey, {profile.name}! <span className="wave">👋</span>
                </>
              )}
            </h1>
            <p>
              {
                [
                  'What are we training today?',
                  'Find a movement for your next round.',
                  'See how far you’ve come.',
                  'Every session has a place here.',
                  'Watch your rounds light up the map.',
                ][tab]
              }
            </p>
          </div>
          <button className="goal" title="Change weekly goal" onClick={() => edit(true)}>
            <span className="goalicon">
              <Target />
            </span>
            <div>
              <div className="pair">
                <b>Weekly goal</b>
                <strong>
                  {days.size}/{profile.goal} days
                </strong>
              </div>
              <div className="bars">
                {Array.from({ length: profile.goal }, (_, i) => (
                  <i key={i} className={i < days.size ? 'filled' : ''} />
                ))}
              </div>
            </div>
          </button>
        </div>
        {tab === 0 && (
          <Club
            user={user.id}
            studio={studio}
            save={saveStudio}
            current={{ i: selected, focus: zone }}
            log={log}
            start={start}
            gear={profile.gear}
            busy={!!route}
            plan={(stops) => {
              keepRoute({ started: false, completed: [], stops })
              pick(stops[0].focus)
              choose(stops[0].i)
              turn((n) => n + 1)
              requestAnimationFrame(() =>
                document.querySelector('.itinerary')?.scrollIntoView({ block: 'nearest' }),
              )
            }}
            balance={() => {
              if (route) {
                document.querySelector('.itinerary')?.scrollIntoView()
                return
              }
              keepRoute({
                started: false,
                completed: [],
                stops: [
                  { i: 45, focus: 'Ankles' },
                  { i: 19, focus: 'Lower back' },
                  { i: 38, focus: 'Core' },
                ],
              })
              pick('Ankles')
              choose(45)
              turn((n) => n + 1)
            }}
          />
        )}
        {tab === 0 && (
          <div className="home">
            <Atlas
              key={recentre}
              zone={zone}
              studio={studio}
              save={saveStudio}
              trained={trained}
              route={route?.stops.map((s) => s.focus)}
              started={route?.started}
              select={select}
            />
            <div className="side">
              <section className="banner">
                <div className="eyebrow">
                  <Swords size={16} />
                  Ghost mode
                </div>
                <h2>
                  {route ? (
                    'Side by side'
                  ) : (
                    <button
                      className="challenge"
                      onClick={() => document.getElementById('ola-duel')?.click()}
                    >
                      You vs You ↗
                    </button>
                  )}
                </h2>
                <p>
                  {route
                    ? route.started
                      ? 'I’ve saved your place. Rest as long as you need between stops.'
                      : 'Pick your stops on the map. After we train, I’ll turn them into a replay.'
                    : ghostLine()}
                </p>
                <button
                  className="jump"
                  onClick={() =>
                    document.querySelector('.choose')?.scrollIntoView({
                      block: 'start',
                      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                    })
                  }
                >
                  {route ? 'View route' : 'Train ' + zone.toLowerCase()} <ChevronDown size={16} />
                </button>
                <img src="/glance.jpg" alt="" />
                {!route && !mobility && !moves[selected].timed && !moves[selected].weight && (
                  <button
                    className="rep-race-link"
                    aria-label="Race your reps"
                    onClick={() => document.getElementById('ola-rep-race')?.click()}
                  >
                    <Flag size={14} /> Race your reps
                  </button>
                )}
              </section>
              {route ? (
                <RouteBuilder
                  route={route}
                  trained={trained}
                  zone={zone}
                  gear={profile.gear}
                  select={(z) => select(z, true)}
                  update={keepRoute}
                  begin={begin}
                />
              ) : (
                <section className="card choose">
                  <div className="pair">
                    <h2 aria-live="polite">{zone}</h2>
                    <button
                      className="textbtn"
                      onClick={() => {
                        filter('All')
                        search('')
                        nav(1)
                      }}
                    >
                      All exercises <ChevronRight size={16} />
                    </button>
                  </div>
                  <p>
                    {body[zone][1]} · {options.length} {options.length === 1 ? 'exercise' : 'exercises'}
                  </p>
                  <div className="options">{(more ? options : short).map((i) => row(i))}</div>
                  <button className="primary" onClick={() => start({ i: selected, focus: zone })}>
                    {mobility ? 'Start mobility' : rematch ? 'Start rematch' : 'Start workout'}
                    <ArrowRight size={21} />
                  </button>
                  <div className="extra-actions">
                    {options.length > 3 ? (
                      <button className="textbtn" onClick={() => extend(!more)}>
                        {more ? 'Show less' : 'See ' + (options.length - 3) + ' more'}
                        <ChevronDown size={16} />
                      </button>
                    ) : (
                      <small>{mobility ? 'Move at your pace' : 'Best single set'}</small>
                    )}
                    <button className="textbtn route-link" onClick={plan}>
                      <Trail size={15} />
                      Plan route
                    </button>
                    {!mobility && (
                      <button className="textbtn" onClick={() => adjust({ i: selected, kg: currentWeight })}>
                        <Flag size={14} />
                        {target
                          ? 'Goal · ' +
                            units(selected, target) +
                            (currentWeight ? ' at ' + currentWeight + ' kg' : '')
                          : 'Set a goal'}
                      </button>
                    )}
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
        {tab === 4 && (
          <Replay
            log={log}
            look={studio.look!}
            future={studio.future}
            scope={scope}
            start={start}
            all={() => setScope(undefined)}
            plan={plan}
          />
        )}
        {tab === 1 && (
          <>
            <div className="pair filters">
              <input
                type="search"
                placeholder="Search exercises"
                aria-label="Search exercises"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select aria-label="Filter by region" value={group} onChange={(e) => filter(e.target.value)}>
                <option value="All">All areas</option>
                {sections.map((s) => (
                  <optgroup label={s} key={s}>
                    {areas
                      .filter((z) => body[z][0] === s)
                      .map((z) => (
                        <option key={z}>{z}</option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="library">{allowed.filter(matches).map((i) => row(i, true))}</div>
            <p className="foot">
              {profile.gear
                ? 'Showing bodyweight and dumbbell exercises.'
                : 'Showing bodyweight exercises only.'}{' '}
              <button className="textbtn" onClick={() => edit(true)}>
                Edit equipment
              </button>
            </p>
          </>
        )}
        {tab === 2 && (
          <Progress
            allowed={allowed}
            log={log}
            studio={studio}
            days={days}
            weekly={profile.goal}
            start={start}
            edit={adjust}
          />
        )}
        {tab === 3 &&
          log.map((e) => (
            <section className="card record" key={e.id}>
              <div className="thumb">
                <Demo i={e.move} />
              </div>
              <div className="grow">
                <small>
                  {date(e.date)} · {areaOfEntry(e)}
                </small>
                <h3>{moves[e.move].name}</h3>
                <p>
                  {moves[e.move].mobility
                    ? 'Mobility completed'
                    : gear(e.move, e.kg) + ' · ' + e.sets.map((n) => units(e.move, n)).join(' / ')}
                </p>
              </div>
              {remove === e.id ? (
                <>
                  <button className="textbtn" onClick={() => ask('')}>
                    Cancel
                  </button>
                  <button
                    className="danger"
                    onClick={async () => {
                      try {
                        await change(e.id)
                        ask('')
                      } catch {
                        warn('Couldn’t remove workout.')
                      }
                    }}
                  >
                    Confirm delete
                  </button>
                  {error}
                </>
              ) : (
                <>
                  <button
                    className="textbtn"
                    onClick={() => start({ i: e.move, kg: e.kg, focus: areaOfEntry(e) })}
                  >
                    {moves[e.move].mobility ? 'Repeat' : 'Rematch'} <ArrowRight size={17} />
                  </button>
                  <button className="round" title="Delete workout" onClick={() => ask(e.id)}>
                    <Trash2 />
                  </button>
                </>
              )}
            </section>
          ))}
        {tab === 3 && !log.length && (
          <div className="empty">
            <img src="/ghost.svg" alt="" />
            <h2>Our first round awaits</h2>
            <p>Log a workout to start your training history.</p>
            <button className="primary" onClick={() => nav(0)}>
              Explore body map <ArrowRight />
            </button>
          </div>
        )}
      </main>
      {settings && <Settings user={user} profile={profile} close={() => edit(false)} save={change} />}
      {goal && (
        <GoalDialog
          allowed={allowed}
          log={log}
          initial={goal}
          studio={studio}
          save={saveStudio}
          close={() => adjust(undefined)}
        />
      )}
      {active && (
        <Workout
          key={active.i + '-' + step}
          focus={active.focus}
          studio={studio}
          saveStudio={saveStudio}
          move={active.i}
          weight={active.kg}
          sound={profile.sound}
          log={log}
          save={saveRound}
          close={closeRound}
          history={() => {
            closeRound()
            nav(3)
          }}
          replay={() => {
            closeRound()
            nav(4)
          }}
          route={
            route && step !== undefined
              ? { label: 'Stop ' + (step + 1) + ' of ' + route.stops.length, next: stop?.focus, go: begin }
              : undefined
          }
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
