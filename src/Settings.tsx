import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { cleanStudio, coaches, type Studio } from './anatomy'
import { Demo } from './Guide'
import { db, type Athlete } from './storage'
import type { Profile } from './training'
export function Settings({
  profile,
  user,
  save,
  close,
}: {
  profile: Profile
  user: Athlete
  save: (p: Profile) => Promise<void>
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [p, set] = useState({ ...profile }),
    [email, edit] = useState(''),
    [msg, say] = useState(''),
    [busy, wait] = useState(false)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} onCancel={close}>
      <button className="round close" aria-label="Close settings" onClick={close}>
        <X />
      </button>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!p.name.trim()) return say('Choose a display name.')
          wait(true)
          try {
            await save({ ...p, name: p.name.trim() })
            close()
          } catch {
            say('Couldn’t save your preferences. Try again.')
          } finally {
            wait(false)
          }
        }}
      >
        <h2>Your profile</h2>
        <label>
          What should Ghost call you?
          <input
            maxLength={24}
            required
            value={p.name}
            onChange={(e) => set({ ...p, name: e.target.value })}
          />
        </label>
        <div className="coach-choices" role="group" aria-label="Movement guide">
          <b>Train with</b>
          <div>
            {coaches.map((name) => (
              <button
                type="button"
                key={name}
                data-coach={name}
                aria-pressed={(p.studio?.coach || 'Kai') === name}
                onClick={() =>
                  set({ ...p, studio: { ...cleanStudio(p.studio), trainer: undefined, coach: name } })
                }
              >
                <div className="thumb">
                  <Demo i={29} />
                </div>
                {name}
              </button>
            ))}
          </div>
        </div>
        <label className="pair">
          Ghost’s style
          <select
            value={p.studio?.voice || 'Playful'}
            onChange={(e) =>
              set({ ...p, studio: { ...cleanStudio(p.studio), voice: e.target.value as Studio['voice'] } })
            }
          >
            {['Gentle', 'Playful', 'Direct'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="pair">
          Training days per week
          <select value={p.goal} onChange={(e) => set({ ...p, goal: +e.target.value })}>
            {[1, 2, 3, 4, 5, 6, 7].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label className="pair">
          Include dumbbell exercises
          <input type="checkbox" checked={p.gear} onChange={(e) => set({ ...p, gear: e.target.checked })} />
        </label>
        <label className="pair">
          Pace cues and finish sound
          <input type="checkbox" checked={p.sound} onChange={(e) => set({ ...p, sound: e.target.checked })} />
        </label>
        <button className="primary" disabled={busy}>
          Save preferences
        </button>
      </form>
      <hr />
      {user.email ? (
        <div className="stack">
          <b>Signed in as {user.email}</b>
          <button
            className="secondary"
            onClick={async () => {
              const r = await db?.auth.signOut({ scope: 'local' })
              if (r?.error) say(r.error.message)
              else close()
            }}
          >
            Sign out
          </button>
        </div>
      ) : (
        <div className="stack">
          <b>Guest profile</b>
          <p>
            Guest workouts stay in this browser. Anyone using this browser can see them. Clearing site data
            removes them.
          </p>
          {db && (
            <form
              className="stack"
              onSubmit={async (e) => {
                e.preventDefault()
                wait(true)
                try {
                  const r = await db!.auth.signInWithOtp({
                    email: email.trim(),
                    options: { emailRedirectTo: location.origin },
                  })
                  say(r.error?.message || 'Check your email for your sign-in link.')
                } catch {
                  say('Unable to connect. Try again.')
                } finally {
                  wait(false)
                }
              }}
            >
              <label>
                Sign in or create a separate synced profile
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => edit(e.target.value)}
                  required
                />
              </label>
              <button className="secondary" disabled={busy}>
                Email me a sign-in link
              </button>
            </form>
          )}
        </div>
      )}
      {msg && <p role="status">{msg}</p>}
    </dialog>
  )
}
