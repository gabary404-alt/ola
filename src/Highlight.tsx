import { useEffect, useRef, useState } from 'react'
import { Clapperboard, Download, ImageDown, Music2, X } from 'lucide-react'
import type { Look } from './anatomy'
import type { Chapter } from './journal'
import { makeDesign } from './film/design'
import { seconds } from './film/sound'
import './film.css'

type Props = { chapters: Chapter[]; look: Look; future?: Look; demo: boolean; close: () => void }
type Video = { url: string; ext: string }
export function Highlight({ chapters, look, future, demo, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const task = useRef<AbortController | null>(null)
  const [music, sound] = useState(true),
    [results, numbers] = useState(true),
    [useFuture, change] = useState(false)
  const [single, one] = useState(chapters.length === 1),
    [ready, loaded] = useState(false)
  const [progress, show] = useState<number>(),
    [video, watch] = useState<Video>()
  const [error, warn] = useState('')
  const busy = progress !== undefined
  const end = chapters[chapters.length - 1]
  const clips = single ? [end] : chapters.slice(-5)
  const avatar = useFuture && future ? future : look
  const name = 'OLA-' + (demo ? 'Example' : 'Replay')
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => {
      task.current?.abort()
      el.close()
    }
  }, [])
  useEffect(() => {
    let live = true
    loaded(false)
    makeDesign(canvas.current!, { look: avatar, demo, results })
      .then((paint) => {
        if (!live) return
        paint(end)
        loaded(true)
      })
      .catch(() => {
        if (live) warn('Couldn’t draw the cover. Reopen the highlight to try again.')
      })
    return () => {
      live = false
    }
  }, [
    avatar.skin,
    avatar.hair,
    avatar.frame,
    avatar.build,
    avatar.definition,
    avatar.accent,
    demo,
    end.entry.id,
    results,
  ])
  useEffect(
    () => () => {
      if (video) URL.revokeObjectURL(video.url)
    },
    [video],
  )
  function photo() {
    canvas.current?.toBlob((blob) => {
      if (!blob) {
        warn('Picture unavailable. Try again.')
        return
      }
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = name + '.png'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 15000)
    }, 'image/png')
  }
  async function make() {
    const job = new AbortController()
    task.current = job
    warn('')
    show(0)
    try {
      const { renderFilm } = await import('./film/encode')
      const film = await renderFilm(clips, { look: avatar, results, demo }, music, job.signal, (p) => {
        if (!job.signal.aborted) show(p)
      })
      if (!job.signal.aborted) watch({ url: URL.createObjectURL(film.blob), ext: film.ext })
    } catch (err) {
      if (!job.signal.aborted)
        warn(
          err instanceof Error && /^(Video with sound|This browser)/.test(err.message)
            ? err.message
            : 'Couldn’t make the clip. Try a single round or save a picture.',
        )
    } finally {
      if (task.current === job) {
        task.current = null
        show(undefined)
      }
    }
  }
  function cancel() {
    task.current?.abort()
    task.current = null
    show(undefined)
  }
  return (
    <dialog aria-label="Replay highlights" className="film-dialog" ref={dialog} onCancel={close}>
      <button aria-label="Close highlights" className="round close" onClick={close}>
        <X />
      </button>
      <div className="film-stage">
        <canvas aria-label="Picture of the selected round" ref={canvas} hidden={!!video} />
        {video && <video controls playsInline aria-label="Your highlight video" src={video.url} />}
      </div>
      <section className="stack film-options">
        <small className="eyebrow">
          <Clapperboard size={16} />
          {demo ? 'Example highlight' : 'Body replay'}
        </small>
        <h2>{video ? 'Ready to watch' : 'Make a highlight'}</h2>
        {video ? (
          <>
            <p>
              {clips.length * seconds} sec · 720 × 1280 · {video.ext.toUpperCase()}
              {music ? ' · Original music' : ''}
            </p>
            <a className="primary" href={video.url} download={name + '.' + video.ext}>
              <Download size={18} />
              Save video
            </a>
            <button className="textbtn" onClick={() => watch(undefined)}>
              Back to options
            </button>
          </>
        ) : (
          <>
            <p>Save this round as a picture or turn your training into a short film.</p>
            {chapters.length > 1 && (
              <div className="segmented" aria-label="Rounds in video">
                <button disabled={busy} aria-pressed={single} onClick={() => one(true)}>
                  This round
                </button>
                <button disabled={busy} aria-pressed={!single} onClick={() => one(false)}>
                  Last {Math.min(chapters.length, 5)} rounds
                </button>
              </div>
            )}
            {future && (
              <label className="pair">
                Use Future me
                <input
                  type="checkbox"
                  checked={useFuture}
                  disabled={busy}
                  onChange={(e) => change(e.target.checked)}
                />
              </label>
            )}
            <label className="pair">
              Show results
              <input
                type="checkbox"
                checked={results}
                disabled={busy}
                onChange={(e) => numbers(e.target.checked)}
              />
            </label>
            <label className="pair">
              <span>
                <Music2 size={16} />
                Music from my map
              </span>
              <input
                type="checkbox"
                checked={music}
                disabled={busy}
                onChange={(e) => sound(e.target.checked)}
              />
            </label>
            {busy ? (
              <>
                <progress aria-label="Making video" value={progress} max="100" />
                <div className="pair">
                  <b>Making video · {progress}%</b>
                  <button className="textbtn" onClick={cancel}>
                    Cancel export
                  </button>
                </div>
              </>
            ) : (
              <>
                <button className="primary" disabled={!ready} onClick={make}>
                  <Clapperboard size={18} />
                  Make video · {clips.length * seconds} sec
                </button>
                <button className="secondary" disabled={!ready} onClick={photo}>
                  <ImageDown size={18} />
                  Save picture
                </button>
              </>
            )}
            {error && <small role="alert">{error}</small>}
          </>
        )}
        <small>{demo ? 'Sample data only. ' : ''}Created on this device. Nothing gets posted.</small>
      </section>
    </dialog>
  )
}
