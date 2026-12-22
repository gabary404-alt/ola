import { useEffect, useRef, useState } from 'react'
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'

export function Duel({ timed = false }: { timed?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const [reduced, reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [unavailable, fail] = useState(false)
  const [playing, set] = useState(false)
  const [finished, finish] = useState(false)
  const [ready, setReady] = useState(false)
  const [audible, sound] = useState(false)
  const [expanded, expand] = useState(false)
  const fallback = reduced || unavailable
  useEffect(() => {
    const pref = matchMedia('(prefers-reduced-motion: reduce)')
    const changed = () => reduce(pref.matches)
    const size = () => expand(document.fullscreenElement === box.current)
    pref.addEventListener('change', changed)
    document.addEventListener('fullscreenchange', size)
    return () => {
      pref.removeEventListener('change', changed)
      document.removeEventListener('fullscreenchange', size)
    }
  }, [])
  // Play the complete cached asset, so a replay never depends on byte-range
  // support in the installed app or a cellular connection.
  useEffect(() => {
    if (fallback) {
      sound(false)
      set(false)
      finish(false)
      setReady(false)
      return
    }
    const player = video.current!
    const controller = new AbortController()
    let objectUrl = ''
    const load = async () => {
      try {
        const response = await fetch('/glance.mp4', { signal: controller.signal })
        if (!response.ok) throw new Error('Film unavailable')
        const data = await response.blob()
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(data)
        player.src = objectUrl
      } catch {
        if (!controller.signal.aborted) fail(true)
      }
    }
    void load()
    return () => {
      controller.abort()
      player.pause()
      player.removeAttribute('src')
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [fallback])
  useEffect(() => {
    const changed = () => {
      if (document.hidden || timed) video.current?.pause()
    }
    changed()
    document.addEventListener('visibilitychange', changed)
    return () => document.removeEventListener('visibilitychange', changed)
  }, [timed])
  function play(rewind = false, listen = audible) {
    const element = video.current
    if (!element) return
    if (rewind || element.ended || finished) element.currentTime = 0
    element.muted = !listen
    sound(listen)
    void element.play().catch(() => {
      if (element.paused) set(false)
    })
  }
  return (
    <div className="duel-film" ref={box}>
      <div className="clash">
        {fallback ? (
          <img src="/duel-still.jpg" alt="Blue and rose rivals looking at one another" />
        ) : (
          <>
            <video
              ref={video}
              playsInline
              muted={!audible}
              autoPlay={!timed && !finished}
              poster="/glance.jpg"
              onLoadedData={() => setReady(true)}
              onPlaying={() => {
                finish(false)
                set(true)
              }}
              onPause={() => set(false)}
              onEnded={() => {
                set(false)
                finish(true)
              }}
              onTimeUpdate={(e) => {
                if (progress.current && e.currentTarget.duration)
                  progress.current.style.transform =
                    'scaleX(' + e.currentTarget.currentTime / e.currentTarget.duration + ')'
              }}
              onError={() => {
                if (video.current?.getAttribute('src')) fail(true)
              }}
              aria-label="Two versions of one athlete sprint across a rooftop in the rain and hold their hands locked at impact."
            />
            {finished && <img className="duel-hold" src="/glance.jpg" alt="" />}
            <div className="duel-progress" ref={progress} />
          </>
        )}
      </div>
      <div className="duel-tools">
        <span>{fallback ? 'Ghost · Still' : 'Rooftop · 5s'}</span>
        {!fallback && (
          <>
            <button
              className="duel-audio"
              type="button"
              disabled={!ready}
              aria-label={audible ? 'Mute duel' : 'Replay with sound'}
              onClick={() => {
                if (audible) {
                  if (video.current) video.current.muted = true
                  sound(false)
                } else play(true, true)
              }}
            >
              {audible ? (
                <>
                  <VolumeX />
                  Mute
                </>
              ) : (
                <>
                  <Volume2 />
                  {finished ? 'Replay with sound' : 'Play with sound'}
                </>
              )}
            </button>
            {!finished && (
              <button type="button" disabled={!ready} aria-label="Restart duel" onClick={() => play(true)}>
                <RotateCcw />
              </button>
            )}
            <button
              type="button"
              disabled={!ready}
              aria-label={finished ? 'Replay duel' : playing ? 'Pause duel' : 'Play duel'}
              onClick={() => {
                if (playing) video.current?.pause()
                else play()
              }}
            >
              {finished ? <RotateCcw /> : playing ? <Pause /> : <Play />}
            </button>
          </>
        )}
        {document.fullscreenEnabled && (
          <button
            type="button"
            aria-label={expanded ? 'Exit full screen duel' : 'Full screen duel'}
            onClick={() =>
              expanded
                ? void document.exitFullscreen().catch(() => {})
                : void box.current?.requestFullscreen().catch(() => {})
            }
          >
            {expanded ? <Minimize2 /> : <Maximize2 />}
          </button>
        )}
      </div>
    </div>
  )
}
