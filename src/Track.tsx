import { useState, type CSSProperties } from 'react'
import { FlagTriangleRight } from 'lucide-react'
import type { Look } from './anatomy'
import { clockText, difference, paceText, repAt, strideAt, type Finish } from './raceClock'

type TrackProps = {
  scene: NonNullable<Look['scene']>
  amount: number
  distance: boolean
  rival?: Finish
  marks: number[]
  tap: boolean
  active: boolean
  finish?: Finish
  at: number
  reduced: boolean
  replay: boolean
}

type LaneState = { progress: number; frame: number }

// During a live attempt a runner only steps on a recorded tap. During a
// replay the approach to each split is known, so a full stride can lead in.
function runner(marks: number[], t: number, count: number, replay: boolean, reduced: boolean): LaneState {
  if (replay) return strideAt(marks, t, count)
  const i = repAt(marks, t)
  if (!i) return { progress: 0, frame: 16 }
  const phase = reduced ? 1 : Math.min(1, (t - marks[i - 1]) / 435)
  return {
    progress: (i - 1 + phase) / count,
    frame: phase === 1 ? (i === count ? 17 : 16) : Math.floor(phase * 16),
  }
}

export function Track({
  scene,
  amount,
  distance,
  rival,
  marks,
  tap,
  active,
  finish,
  at,
  reduced,
  replay,
}: TrackProps) {
  const [missing, fallback] = useState(false)
  const goal = amount || 1
  const ghostMarks = tap ? rival?.splits : undefined
  const target = rival?.time
  const isDone = !!finish && !replay
  const ours = repAt(marks, at)
  const theirs = ghostMarks ? (isDone ? ghostMarks.length : repAt(ghostMarks, at)) : 0
  const splitGap =
    ghostMarks && ours && active ? difference(marks[ours - 1], ghostMarks[ours - 1]) : undefined
  const clock = clockText(at)
  const you = isDone
    ? { progress: 1, frame: 17 }
    : tap
      ? runner(marks, at, goal, replay, reduced)
      : {
          progress: active && target && !reduced ? Math.min(at / target, 1) : 0,
          frame: active && !reduced ? Math.floor(at / 45) % 16 : 16,
        }
  const ghost = ghostMarks
    ? isDone
      ? { progress: 1, frame: 17 }
      : runner(ghostMarks, at, goal, replay, reduced)
    : { progress: 1, frame: 17 }
  function lane({ progress, frame }: LaneState, isGhost: boolean) {
    return (
      <div
        className={
          'stride-lane ' +
          (isGhost ? 'stride-ghost' : 'stride-you') +
          (isGhost && !target ? ' unrecorded' : '')
        }
        style={{ '--advance': 100 * progress + '%', '--pose': (100 * frame) / 17 + '%' } as CSSProperties}
      >
        <div className="lane-distance">
          {(!isGhost || ghostMarks) && <i className="stride-tail" />}
          <span className="stride-foot">
            <span className={'stride-person' + (missing ? ' stride-dot' : '')} />
          </span>
        </div>
      </div>
    )
  }
  return (
    <div className="duel-track" data-scene={scene} data-frozen={reduced || isDone || (!active && !replay)}>
      <div
        className="track-world"
        aria-hidden="true"
        style={{ backgroundImage: 'url(/scenes/' + scene.toLowerCase() + '.jpg)' }}
      />
      <div className="track-scores">
        <div>
          <div className="track-label">
            <i /> You {tap && amount > 0 ? ' · ' + ours + '/' + amount : ''}
          </div>
          <strong role="timer" aria-label="Your time">
            {replay ? clockText(Math.min(at, finish!.time)) : clock}
          </strong>
        </div>
        <div className="track-other">
          <div className="track-label">
            <i /> Ghost {ghostMarks ? ' · ' + theirs + '/' + amount : ''}
          </div>
          {target ? <strong>{clockText(target)}</strong> : <span className="first-run">First round</span>}
        </div>
      </div>
      <div className={splitGap ? 'track-badge track-gap' : 'track-badge'}>
        {splitGap
          ? 'Rep ' + ours + ' · ' + splitGap
          : replay
            ? 'Race replay'
            : distance && active
              ? paceText(at, goal)
              : isDone
                ? 'Finish'
                : tap
                  ? ghostMarks
                    ? 'Rep race'
                    : 'Rep timing'
                  : rival
                    ? 'Time to beat'
                    : scene}
      </div>
      {tap && (
        <span className="rep-announcer" role="status">
          {ours} of {goal} reps{ghostMarks ? ', Ghost ' + theirs : ''}
        </span>
      )}
      <div className="lane-floor" aria-hidden="true">
        <div className="lane-lines" />
        <div className="track-line">
          <FlagTriangleRight size={17} fill="currentColor" />
          <b />
        </div>
        <img alt="" className="sprite-loader" src="/stride.webp" onError={() => fallback(true)} />
        {lane(ghost, true)}
        {lane(you, false)}
      </div>
    </div>
  )
}
