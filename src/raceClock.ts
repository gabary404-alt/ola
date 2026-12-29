/** A saved finish can predate rep timing. Never infer a rep from a total. */
export type Finish = { time: number; date: number; splits?: number[] }
export type Snapshot = { raw: string | null; rival?: Finish; unavailable?: boolean }

export function eligibleAmount(distance: boolean, amount: number) {
  return (
    Number.isFinite(amount) &&
    (distance
      ? amount >= 0.01 && amount <= 200 && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-8
      : Number.isInteger(amount) && amount >= 1 && amount <= 100)
  )
}
export function raceKey(user: string, move: number, load: number, distance: boolean, amount: number) {
  return 'ola-race:' + user + ':' + (distance ? 'km' : move + '-' + load) + ':' + amount
}
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0
export function decodeFinish(raw: string | null, count: number): Finish | undefined {
  if (!raw) return
  try {
    const v = JSON.parse(raw)
    if (!v || !positive(v.time) || !positive(v.date) || !Number.isFinite(new Date(v.date).getTime())) return
    const result: Finish = { date: v.date, time: v.time }
    const marks: unknown = v.splits
    if (
      count > 0 &&
      count <= 100 &&
      Array.isArray(marks) &&
      marks.length === count &&
      marks.every((n, i) => positive(n) && n > (marks[i - 1] ?? 0)) &&
      marks[count - 1] === v.time
    )
      result.splits = marks
    return result
  } catch {
    return
  }
}
export function readFinish(key: string, count: number): Snapshot {
  try {
    const raw = localStorage.getItem(key)
    return { raw, rival: decodeFinish(raw, count) }
  } catch {
    return { raw: null, unavailable: true }
  }
}
export async function saveFinish(key: string, original: Snapshot, finish: Finish) {
  const commit = () => {
    // A concurrent round on another tab may have become the next rival.
    if (original.unavailable || localStorage.getItem(key) !== original.raw) return 'changed' as const
    localStorage.setItem(key, JSON.stringify(finish))
    return 'saved' as const
  }
  try {
    return navigator.locks?.request ? await navigator.locks.request(key, commit) : commit()
  } catch {
    return 'unavailable' as const
  }
}
const tenths = (ms: number) => Math.round(ms / 100)
export function clockText(ms: number) {
  const n = tenths(ms)
  if (n < 600) return (n / 10).toFixed(1) + ' s'
  const seconds = String(Math.floor(n / 10) % 60).padStart(2, '0')
  return Math.floor(n / 600) + ':' + seconds + '.' + (n % 10)
}
export function difference(now: number, previous: number) {
  const delta = tenths(now) - tenths(previous)
  return delta === 0 ? 'Matched' : clockText(Math.abs(delta) * 100) + (delta < 0 ? ' faster' : ' slower')
}
export function paceText(ms: number, km: number) {
  const s = Math.round(ms / 1000 / km)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + ' /km'
}
export function repAt(splits: readonly number[], ms: number) {
  let i = 0
  while (i < splits.length && splits[i] <= ms) i++
  return i
}
/** Interpolate only inside the brief stride ending at each recorded split. */
export function strideAt(splits: readonly number[], ms: number, count: number) {
  const i = repAt(splits, ms)
  const to = splits[i]
  if (to === undefined) return { progress: i / count, frame: i === count ? 17 : 16 }
  const window = Math.min(570, to - (splits[i - 1] || 0))
  const fraction = Math.max(0, 1 - (to - ms) / window)
  return { progress: (i + fraction) / count, frame: fraction ? Math.floor(fraction * 16) % 16 : 16 }
}
