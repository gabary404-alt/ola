import { areaOf, areas, body, isFocus, keyFor, sections, targets, type Focus } from './anatomy.ts'
import { areaOfEntry, moves, score, type Entry } from './training.ts'

export type Chapter = {
  entry: Entry
  area: Focus
  prior?: number
  previousBest: number
  record: boolean
  sound: number
}
export function timeline(log: Entry[], scope?: string[], limit = 30): Chapter[] {
  const keep = scope ? new Set(scope) : null
  const ordered = log
    .slice()
    .reverse()
    .sort((a, b) => a.date - b.date)
  const best = new Map<string, number>(),
    last = new Map<string, number>()
  const frames: Chapter[] = []
  for (const entry of ordered) {
    const key = keyFor(entry.move, entry.kg)
    const mobility = moves[entry.move].mobility
    const previousBest = best.get(key) || 0
    const prior = last.get(key),
      area = areaOfEntry(entry)
    const record = !mobility && previousBest > 0 && score(entry) > previousBest
    if (!keep || keep.has(entry.id)) {
      // A seven-note scale gives each part of the map its own sound.
      const step = sections.indexOf(body[area][0])
      const sound = 220 * 2 ** ([12, 9, 7, 5, 4, 2, 0][step] / 12)
      frames.push({ entry, area, previousBest, prior, record, sound })
    }
    if (!mobility) {
      last.set(key, score(entry))
      best.set(key, Math.max(previousBest, score(entry)))
    }
  }
  return frames.slice(-Math.max(1, limit))
}

// A clearly marked, isolated preview for visitors who haven't logged a round.
// These events are never merged into storage, progress, targets or real history.
const example: [number, number[], Focus][] = [
  [27, [1], 'Neck'],
  [0, [6, 5], 'Chest'],
  [12, [8, 8], 'Quads'],
  [19, [5, 5], 'Lower back'],
  [21, [9], 'Glutes'],
  [9, [18], 'Core'],
  [0, [8, 6], 'Chest'],
]
export const preview = timeline(
  example.map(([move, sets, focus], i) => ({
    id: 'sample-' + i,
    move,
    sets,
    focus,
    kg: 0,
    date: i + 1,
  })),
)
export type Stop = { i: number; focus: Focus }
export type Route = { stops: Stop[]; completed: string[]; started: boolean }
export const maxStops = 5
export function addStop(route: Route, z: Focus, gear: boolean) {
  if (route.started || route.stops.length >= maxStops || route.stops.some((s) => s.focus === z)) return route
  const ids = targets(z).filter((i) => gear || !moves[i].weight)
  const i =
    ids.find((i) => !moves[i].weight && !route.stops.some((s) => s.i === i)) ??
    ids.find((i) => !route.stops.some((s) => s.i === i)) ??
    ids[0]
  return { ...route, stops: [...route.stops, { i, focus: z }] }
}
// Ghost keeps the user's picks and suggests new regions from the same kind of session.
// On a mobility route, every extra stop stays unscored.
export function suggestStops(route: Route, trained: Set<Focus>, gear: boolean) {
  if (route.started || route.stops.length >= maxStops) return route
  const mobility = route.stops.every((s) => moves[s.i].mobility)
  const candidates: Focus[] = mobility
    ? ['Neck', 'Wrists', 'Ankles', 'Hands', 'Elbows', 'Upper traps']
    : [
        'Quads',
        'Mid back',
        'Core',
        'Glutes',
        'Chest',
        'Calves',
        'Outer hips',
        'Lats',
        'Lower back',
        'Hamstrings',
        'Serratus',
      ]
  const pool = candidates.filter((z) => !route.stops.some((s) => s.focus === z))
  const count = Math.min(maxStops, Math.max(3, route.stops.length + 1))
  let next = route
  while (pool.length && next.stops.length < count) {
    const score = (z: Focus) =>
      Number(trained.has(z)) + 2 * Number(next.stops.some((s) => body[s.focus][0] === body[z][0]))
    pool.sort((a, b) => score(a) - score(b))
    const z = pool.shift()!
    const i = targets(z).find(
      (i) => !moves[i].weight && moves[i].mobility === mobility && !next.stops.some((s) => s.i === i),
    )
    if (i === undefined) continue
    const added = addStop(next, z, gear)
    next = { ...added, stops: added.stops.map((s) => (s.focus === z ? { i, focus: z } : s)) }
  }
  return next
}
export function safeRoute(value: unknown, gear: boolean): Route | undefined {
  const obj = value as Partial<Route> | null
  if (!obj || !Array.isArray(obj.stops) || !obj.stops.length || obj.stops.length > maxStops) return
  const stops: Stop[] = []
  for (const item of obj.stops) {
    if (
      !item ||
      !isFocus(item.focus) ||
      !targets(item.focus).includes(item.i) ||
      stops.some((x) => x.focus === item.focus)
    )
      return
    const done = Array.isArray(obj.completed) && stops.length < obj.completed.length
    stops.push({
      focus: item.focus,
      i: !gear && !done && moves[item.i].weight ? targets(item.focus).find((i) => !moves[i].weight)! : item.i,
    })
  }
  const completed = obj.completed
  if (
    !Array.isArray(completed) ||
    completed.length >= stops.length ||
    completed.some((v) => typeof v !== 'string' || !/^[\da-f-]{36}$/.test(v)) ||
    new Set(completed).size !== completed.length
  )
    return
  return { stops, completed, started: !!obj.started || completed.length > 0 }
}
export function readRoute(key: string, gear: boolean) {
  try {
    return safeRoute(JSON.parse(sessionStorage.getItem(key) || 'null'), gear)
  } catch {
    return
  }
}
export function storeRoute(key: string, route?: Route) {
  try {
    if (route) sessionStorage.setItem(key, JSON.stringify(route))
    else sessionStorage.removeItem(key)
  } catch {}
}
export function advanceRoute(route: Route, entry: Entry) {
  const stop = route.stops[route.completed.length]
  if (
    !route.started ||
    !stop ||
    stop.i !== entry.move ||
    stop.focus !== (entry.focus ?? areaOf(entry.move)) ||
    route.completed.includes(entry.id)
  )
    return route
  return { ...route, completed: [...route.completed, entry.id] }
}
export function visited(frames: Chapter[], index: number) {
  const marks = new Map<Focus, number>()
  for (let k = 0; k <= index; k++) {
    const z = frames[k].area
    marks.delete(z)
    marks.set(z, k)
  }
  return marks
}
export function relatedSearch(area: Focus) {
  const extra: Partial<Record<Focus, string>> = {
    Neck: 'cervical',
    Quads: 'quadriceps',
    Core: 'abs six pack stomach belly',
    Chest: 'pec pecs pectoralis',
    Glutes: 'butt gluteal',
    Calves: 'calf',
    Biceps: 'upper arm',
    Triceps: 'upper arm',
    Serratus: 'serratus anterior',
    'Rotator cuff': 'infraspinatus shoulder blade',
    'Upper traps': 'trapezius top back',
    'Lower back': 'lumbar erector spinae',
    'Inner thighs': 'adductors',
    'Outer hips': 'abductors',
    'Front delts': 'anterior deltoid',
    'Side delts': 'lateral deltoid',
    'Rear delts': 'posterior deltoid',
    'Mid back': 'rhomboid scapula shoulder blades',
    Shins: 'tibialis',
    Feet: 'foot toes',
  }
  return [area, body[area][0], body[area][1], extra[area] || ''].join(' ').toLowerCase()
}
export function areaMatches(query: string) {
  const tokens = query.trim().toLowerCase().split(/\s+/)
  return areas.filter((z) => tokens.every((t) => relatedSearch(z).includes(t)))
}
