import { useEffect, useRef, useState } from 'react'
import { Maximize2, Pause, Play } from 'lucide-react'

export function Duel() {
  const video = useRef<HTMLVideoElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [reduced, reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [unavailable, fail] = useState(false)
  const [playing, set] = useState(false)
  useEffect(() => {
    const pref = matchMedia('(prefers-reduced-motion: reduce)')
    const changed = () => reduce(pref.matches)
    pref.addEventListener('change', changed)
    return () => pref.removeEventListener('change', changed)
  }, [])
  const fallback = reduced || unavailable
  return (
    <div className="duel-film">
      <div className="clash" ref={box}>
        {fallback ? (
          <img src="/duel-still.jpg" alt="Blue and rose rivals looking at one another" />
        ) : (
          <video
            ref={video}
            loop
            playsInline
            muted
            autoPlay
            poster="/glance.jpg"
            src="/glance.mp4"
            onPlaying={() => set(true)}
            onPause={() => set(false)}
            onError={() => fail(true)}
            aria-label="Two versions of one athlete exchange a glance"
          />
        )}
      </div>
      <div className="duel-tools">
        <span>Ghost · {fallback ? 'Still' : '5s loop'}</span>
        {!fallback && (
          <button
            type="button"
            aria-label={playing ? 'Pause duel' : 'Play duel'}
            onClick={() => {
              if (playing) video.current?.pause()
              else void video.current?.play().catch(() => fail(true))
            }}
          >
            {playing ? <Pause /> : <Play />}
          </button>
        )}
        {document.fullscreenEnabled && (
          <button
            aria-label="Full screen duel"
            onClick={() => void box.current?.requestFullscreen().catch(() => {})}
          >
            <Maximize2 />
          </button>
        )}
      </div>
    </div>
  )
}
