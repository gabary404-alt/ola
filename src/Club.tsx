import { useState, useEffect, useRef } from 'react'
import { Shirt, Swords, Mountain, Camera, Music2, X, Timer, Play, Check } from 'lucide-react'
import { defaultLook, fits, worlds, hairStyles, skinColors, type Studio, type Look } from './anatomy'
import { descriptions } from './model/ambience'
import { MovementGuide } from './Guide'
import { moves, type Entry, type Round, score, units } from './training'
import { Duel } from './Duel'
import './club.css'
import { Face, Routines } from './Routines'
import { ListChecks, Smile } from 'lucide-react'
import type { Stop } from './journal'

type Props = {
  studio: Studio
  save: (s: Studio) => Promise<void>
  user: string
  log: Entry[]
  current: Round
  start: (r: Round) => void
  gear: boolean
  busy: boolean
  plan: (s: Stop[]) => void
  balance: () => void
}
const tools = ['Coach studio', 'Ghost duel', 'Run pace', 'Photos', 'Plans', 'Face reset'] as const
type Panel = (typeof tools)[number]
export function Club(p: Props) {
  const [panel, open] = useState<Panel>()
  const dialog = useRef<HTMLDialogElement>(null)
  const [music, toggle] = useState(false)
  const ctx = useRef<AudioContext | null>(null)
  useEffect(() => {
    if (panel) dialog.current?.showModal()
  }, [panel])
  useEffect(() => {
    if (!music || !ctx.current) return
    const c = ctx.current
    let n = 0
    const beat = () => {
      if (document.hidden) return
      const chord = [
        [48, 55, 62, 64],
        [45, 52, 59, 60],
        [41, 48, 55, 57],
        [43, 50, 57, 59],
      ][Math.floor(n / 8) % 4]
      const key = chord[[0, 1, 2, 3, 1, 3, 2, 1][n % 8]] + (n % 3 === 2 ? 12 : 0)
      const now = c.currentTime
      for (const ratio of [1, 2.003, 3]) {
        const wave = c.createOscillator(),
          vol = c.createGain()
        wave.frequency.value = 440 * 2 ** ((key - 69) / 12) * ratio
        vol.gain.setValueAtTime(0.00001, now)
        vol.gain.exponentialRampToValueAtTime(0.052 / ratio ** 2, now + 0.016)
        vol.gain.exponentialRampToValueAtTime(0.00001, now + 3 / ratio)
        wave.connect(vol)
        vol.connect(c.destination)
        wave.start()
        wave.stop(now + 3.1)
      }
      n++
    }
    beat()
    const timer = setInterval(beat, 414)
    return () => {
      clearInterval(timer)
      void c.close()
      ctx.current = null
    }
  }, [music])
  const close = () => open(undefined)
  return (
    <>
      <div className="clubbar">
        {tools.map((t, k) => {
          const Icon = [Shirt, Swords, Timer, Camera, ListChecks, Smile][k]
          return (
            <button key={t} onClick={() => open(t)}>
              <Icon size={17} />
              {t}
            </button>
          )
        })}
        <button onClick={p.balance}>
          <Mountain size={17} />
          Stability
        </button>
        {typeof AudioContext !== 'undefined' && (
          <button
            aria-pressed={music}
            onClick={() => {
              if (!music) {
                ctx.current = new AudioContext()
                void ctx.current.resume()
              }
              toggle(!music)
            }}
          >
            <Music2 size={17} />
            {music ? 'Music on' : 'Piano'}
          </button>
        )}
      </div>
      <button hidden id="ola-duel" onClick={() => open('Ghost duel')} />
      {panel && (
        <dialog className="club" aria-label={panel} ref={dialog} onCancel={close}>
          <button className="round close" aria-label="Close panel" onClick={close}>
            <X />
          </button>
          <h2>{panel}</h2>
          {panel === 'Coach studio' ? (
            <Wardrobe {...p} close={close} />
          ) : panel === 'Plans' ? (
            <Routines
              focus={p.current.focus || 'Chest'}
              gear={p.gear}
              busy={p.busy}
              plan={(s) => {
                p.plan(s)
                close()
              }}
            />
          ) : panel === 'Face reset' ? (
            <Face />
          ) : panel === 'Photos' ? (
            <Photos {...p} />
          ) : (
            <Race {...p} close={close} running={panel === 'Run pace'} />
          )}
        </dialog>
      )}
    </>
  )
}

function Wardrobe({ studio, save, close, current }: Props & { close: () => void }) {
  const [look, set] = useState<Look>(
    studio.trainer || {
      ...defaultLook,
      frame: studio.coach === 'Nova' ? 12 : 94,
      definition: studio.coach === 'Nova' ? 72 : 77,
      build: studio.coach === 'Nova' ? 17 : 24,
      hair: studio.coach === 'Nova' ? 'Bun' : 'Short',
      fit: studio.coach === 'Nova' ? 'Flare' : 'Midnight',
      scene: 'Studio',
    },
  )
  const [pose, preview] = useState(false),
    [error, warn] = useState(false),
    [busy, wait] = useState(false)
  return (
    <div className="clubgrid">
      <div className="tryon">
        <MovementGuide
          i={pose ? current.i : 12}
          coach={studio.coach || 'Kai'}
          personal={look}
          focus={pose ? current.focus! : 'Quads'}
        />
        <button className="textbtn" onClick={() => preview(!pose)}>
          {pose ? 'Preview squats' : 'Preview ' + moves[current.i].name}
        </button>
      </div>
      <div className="stack">
        <b>Training kit</b>
        <div className="fits">
          {fits.map((fit, k) => (
            <button key={fit} aria-pressed={look.fit === fit} onClick={() => set({ ...look, fit })}>
              <Shirt fill={['#202f73', '#252531', '#405541', '#993348'][k]} color="#adb0c4" />
              <span>
                {fit}
                <small>
                  {
                    [
                      'Navy tank · shorts',
                      'Black tee · joggers',
                      'Olive tank · shorts',
                      'Berry tee · shorts',
                    ][k]
                  }
                </small>
              </span>
            </button>
          ))}
        </div>
        <label className="pair place-choice">
          Training space
          <select
            value={look.scene}
            onChange={(e) => set({ ...look, scene: e.target.value as Look['scene'] })}
          >
            {worlds.map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </label>
        <div className="locations" role="group" aria-label="Choose a landscape">
          {worlds.map((scene) => (
            <button
              type="button"
              aria-pressed={look.scene === scene}
              key={scene}
              onClick={() => set({ ...look, scene })}
              title={descriptions[scene]}
              aria-label={'Choose ' + scene}
            >
              <img alt="" src={'/scenes/' + scene.toLowerCase() + '.jpg'} />
              {look.scene === scene && <Check size={14} />}
            </button>
          ))}
        </div>
        <div className="segmented">
          <button aria-pressed={!look.human} onClick={() => set({ ...look, human: false })}>
            Echo
          </button>
          <button aria-pressed={!!look.human} onClick={() => set({ ...look, human: true })}>
            Human
          </button>
        </div>
        {look.human && (
          <>
            <div className="segmented">
              {hairStyles.map((hair) => (
                <button key={hair} aria-pressed={hair === look.hair} onClick={() => set({ ...look, hair })}>
                  {hair}
                </button>
              ))}
            </div>
            <div className="pair colors">
              <b>Skin</b>
              {skinColors.map((c, k) => (
                <button
                  key={k}
                  aria-label={'Coach tone ' + (k + 1)}
                  aria-pressed={look.skin === k}
                  onClick={() => set({ ...look, skin: k })}
                  style={{ background: c }}
                >
                  {look.skin === k && <Check size={16} />}
                </button>
              ))}
            </div>
          </>
        )}
        {(['frame', 'definition', 'build'] as const).map((k) => (
          <label className="slider pair" key={k}>
            {k[0].toUpperCase() + k.slice(1)}
            <input type="range" value={look[k]} onChange={(e) => set({ ...look, [k]: +e.target.value })} />
          </label>
        ))}
        {error && <small role="alert">Couldn’t save. Please try again.</small>}
        <button
          disabled={busy}
          className="primary"
          onClick={async () => {
            wait(true)
            try {
              await save({ ...studio, trainer: look })
              close()
            } catch {
              warn(true)
              wait(false)
            }
          }}
        >
          Save coach
        </button>
      </div>
    </div>
  )
}

type Result = { time: number; date: number }
function Race({
  log,
  current,
  start,
  user,
  close,
  running,
}: Props & { running: boolean; close: () => void }) {
  const { i, focus } = current,
    m = moves[i],
    last = log.find((e) => e.move === i)
  const [mode, choose] = useState(false),
    [amount, set] = useState(running ? 1 : Math.min(100, last ? score(last) : 5))
  const [elapsed, tick] = useState(0),
    [since, begin] = useState(0),
    [saved, finish] = useState(false)
  const [error, warn] = useState('')
  const key = 'ola-race:' + user + ':' + (running ? 'km' : i + '-' + (last?.kg || 0)) + ':' + amount
  const [record, show] = useState<Result>()
  useEffect(() => {
    try {
      show(JSON.parse(localStorage.getItem(key) || 'null'))
    } catch {
      show(undefined)
    }
  }, [key])
  useEffect(() => {
    if (!since) return
    const t = setInterval(() => tick(Date.now() - since), 90)
    return () => clearInterval(t)
  }, [since])
  const reset = () => {
    begin(0)
    tick(0)
    finish(false)
    warn('')
  }
  const seconds = (ms: number) => (ms / 1000).toFixed(1) + ' s'
  const pace = (ms: number) => {
    const s = Math.round(ms / 1000 / amount)
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' /km'
  }

  const timed = running || mode
  const allow = !m.mobility && !m.timed && !m.weight
  return (
    <div className="stack">
      {!running && <Duel timed={!!since} />}
      <h3>{running ? 'Run your distance' : m.name}</h3>
      {!running && allow && (
        <div className="segmented">
          <button
            disabled={!!since}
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
      {timed ? (
        <>
          <p>
            {running
              ? 'Use a known route. Enter the distance in kilometres before you start.'
              : 'Compare the same number of controlled reps. Keep your form and rest whenever needed.'}
          </p>
          <label className="pair">
            {running ? 'Distance (km)' : 'Fixed reps'}
            <input
              type="number"
              min={running ? 0.01 : 1}
              max={running ? 200 : 100}
              step={running ? 0.01 : 1}
              value={amount || ''}
              disabled={!!since || elapsed > 0}
              onChange={(e) => set(+e.target.value)}
            />
          </label>
          <div className="raceclock">
            {seconds(elapsed)}
            {running && amount > 0 && elapsed > 0 && <small>Average pace · {pace(elapsed)}</small>}
          </div>
          {record && (
            <p>
              Last finish · {seconds(record.time)}
              {running ? ' · ' + pace(record.time) : ''} · {new Date(record.date).toLocaleDateString()}
            </p>
          )}
          {!!elapsed && !since && record && !saved && (
            <b>
              {elapsed === record.time
                ? 'Matched'
                : seconds(Math.abs(elapsed - record.time)) + (elapsed < record.time ? ' faster' : ' slower')}
            </b>
          )}
          {since ? (
            <button
              className="primary"
              onClick={() => {
                tick(Date.now() - since)
                begin(0)
              }}
            >
              Finish timer
            </button>
          ) : !elapsed ? (
            <button
              className="primary"
              disabled={
                !(
                  amount > 0 &&
                  amount <= (running ? 200 : 100) &&
                  (running ? amount >= 0.01 : Number.isInteger(amount))
                )
              }
              onClick={() => begin(Date.now())}
            >
              <Play size={17} />
              Start timer
            </button>
          ) : (
            <>
              {!saved ? (
                <button
                  className="primary"
                  onClick={() => {
                    try {
                      const r = { time: elapsed, date: Date.now() }
                      localStorage.setItem(key, JSON.stringify(r))
                      show(r)
                      finish(true)
                    } catch {
                      warn('Unable to save in this browser.')
                    }
                  }}
                >
                  Save as next rival
                </button>
              ) : (
                <b>Saved for your next round</b>
              )}
              <button className="textbtn" onClick={reset}>
                Reset timer
              </button>
            </>
          )}
          <small>
            {error || 'Your last finish for this target stays in this browser. Closing stops the timer.'}
          </small>
        </>
      ) : (
        <>
          <p>
            {m.mobility
              ? 'Mobility stays unscored. Move at your own pace.'
              : last
                ? 'Your previous best set was ' +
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

type Album = Record<string, string>
function album(key: string, next?: Album): Promise<Album> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('ola-checkins', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('albums')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('albums', next ? 'readwrite' : 'readonly')
      const store = tx.objectStore('albums')
      const read = next ? undefined : store.get(key)
      if (next) store.put(next, key)
      tx.oncomplete = () => {
        db.close()
        resolve(next ?? read?.result ?? {})
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
function Photos({ user, studio }: Props) {
  const key = 'ola-photo:' + user
  const [photos, set] = useState<Album>({})
  const [busy, wait] = useState(true)
  useEffect(() => {
    let active = true
    album(key)
      .then((data) => {
        if (active) {
          set(data)
          wait(false)
        }
      })
      .catch(() => say('Photos need browser storage.'))
    return () => {
      active = false
    }
  }, [key])
  const [msg, say] = useState('')
  const now = new Date(),
    today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-')
  const dates = Object.keys(photos).sort()
  async function save(next: Album) {
    wait(true)
    try {
      await album(key, next)
      set(next)
      say('')
    } catch {
      say('Unable to update the album. Check browser storage.')
    } finally {
      wait(false)
    }
  }
  async function add(file: File) {
    wait(true)
    try {
      const bitmap = await createImageBitmap(file)
      const canvas = document.createElement('canvas'),
        s = Math.min(1, 440 / Math.max(bitmap.width, bitmap.height))
      canvas.width = bitmap.width * s
      canvas.height = bitmap.height * s
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      await save({ ...photos, [today]: canvas.toDataURL('image/jpeg', 0.8) })
    } catch {
      wait(false)
      say('Try a JPEG or PNG photo.')
    }
  }
  return (
    <div className="stack">
      <p>
        Compare your first and latest check-ins with the look you designed. Appearance alone can’t predict a
        finish date.
      </p>
      <div className="photogrid">
        {[...new Set([dates[0], dates.at(-1)])].filter(Boolean).map((d) => (
          <div key={d}>
            <img src={photos[d!]} alt="Personal progress" />
            <small>{d}</small>
          </div>
        ))}
        {studio.future && (
          <div>
            <MovementGuide i={29} focus="Upper traps" personal={studio.future} coach="Kai" />
            <small>Future me</small>
          </div>
        )}
      </div>
      {!studio.future && <small>Choose Edit avatar → Future me on the body map to design your goal.</small>}
      <small>
        One photo per day in this browser only. Anyone with access to this profile could see it. Clearing site
        data removes it.
      </small>
      {!photos[today] && (
        <label>
          Save today’s photo
          <input
            type="file"
            disabled={busy}
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void add(f)
            }}
          />
        </label>
      )}
      {msg && <p role="alert">{msg}</p>}
      {dates.map((d) => (
        <div className="pair" key={d}>
          {d}
          <button
            disabled={busy}
            className="textbtn"
            onClick={() => {
              if (confirm('Delete this photo?')) {
                const next = { ...photos }
                delete next[d]
                save(next)
              }
            }}
          >
            Delete photo
          </button>
        </div>
      ))}
    </div>
  )
}
