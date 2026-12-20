import test from 'node:test'
import assert from 'node:assert/strict'
import { areas, targets } from '../src/anatomy.ts'
import { moves } from '../src/training.ts'
import { scoreFilm, seconds, rate } from '../src/film/sound.ts'
import {
  timeline,
  preview,
  visited,
  areaMatches,
  addStop,
  safeRoute,
  suggestStops,
  advanceRoute,
  maxStops,
} from '../src/journal.ts'

const entry = (date, move, kg, sets, focus) => ({ id: crypto.randomUUID(), date, move, kg, sets, focus })
const blank = () => ({ completed: [], stops: [], started: false })

test('a scoped replay uses all earlier sets, separating loads and ignoring later results', () => {
  const earlier = entry(2, 6, 2.5, [14, 11])
  const recent = entry(3, 6, 2.5, [10, 8])
  const heavier = entry(4, 6, 10, [7])
  const now = entry(5, 6, 2.5, [12])
  const record = entry(6, 6, 2.5, [16, 13])
  const later = entry(7, 6, 2.5, [18])
  const log = [later, record, now, heavier, recent, earlier]
  const frames = timeline(log, [now.id, record.id, heavier.id])
  assert.deepEqual(
    frames.map((f) => [f.entry.date, f.prior, f.previousBest, f.record]),
    [
      [4, undefined, 0, false],
      [5, 10, 14, false],
      [6, 12, 14, true],
    ],
  )
  assert.equal(timeline(log, undefined, 1)[0].previousBest, 16)
  assert.equal(timeline(log, []).length, 0)
  assert.equal(log[0], later)
})
test('mobility stays unscored and revisited points follow the latest selected focus', () => {
  const a = entry(1, 27, 0, [1], 'Neck'),
    b = entry(2, 0, 0, [9], 'Upper chest'),
    c = entry(3, 27, 0, [1], 'Neck')
  const list = timeline([c, a, b])
  assert.equal(list[2].record, false)
  assert.equal(list[2].prior, undefined)
  assert.equal(list[2].previousBest, 0)
  assert.deepEqual(
    [...visited(list, 2).entries()],
    [
      ['Upper chest', 1],
      ['Neck', 2],
    ],
  )
  assert.equal(timeline([]).length, 0)
  assert.ok(
    preview.every(
      (c) =>
        c.entry.id.startsWith('sample-') &&
        Number.isFinite(c.sound) &&
        targets(c.area).includes(c.entry.move),
    ),
  )
  assert.equal(preview.at(-1).record, true)
})
test('a stop advances only after the correct round has been saved', () => {
  const draft = addStop(addStop(blank(), 'Chest', false), 'Neck', false)
  assert.equal(addStop(draft, 'Chest', false), draft)
  const first = entry(1, 0, 0, [5], 'Chest')
  assert.equal(advanceRoute(draft, first), draft)
  const running = { ...draft, started: true }
  assert.equal(advanceRoute(running, { ...first, focus: 'Upper chest' }), running)
  assert.equal(advanceRoute(running, { ...first, move: 1 }), running)
  const next = advanceRoute(running, first)
  assert.equal(advanceRoute(next, first), next)
  assert.equal(addStop(next, 'Lats', false), next)
  assert.deepEqual(safeRoute(JSON.parse(JSON.stringify(next)), false), next)
  const second = entry(2, 27, 0, [1], 'Neck')
  const end = advanceRoute(next, second)
  assert.deepEqual(end.completed, [first.id, second.id])
  assert.equal(safeRoute(end, false), undefined)
})
test('plans survive equipment changes and ignore corrupt data', () => {
  const first = { i: 6, focus: 'Biceps' },
    second = { i: 7, focus: 'Forearms' }
  const route = { completed: [crypto.randomUUID()], stops: [first, second], started: true }
  const filtered = safeRoute(route, false)
  assert.deepEqual(filtered.stops[0], first)
  assert.equal(moves[filtered.stops[1].i].weight, false)
  for (const bad of [
    null,
    'nonsense',
    {},
    blank(),
    { ...route, stops: [first, first] },
    { ...route, completed: [5] },
    { ...route, stops: [first, { focus: 'Neck', i: 0 }] },
  ])
    assert.equal(safeRoute(bad, true), undefined)
  const all = areas.reduce((r, z) => addStop(r, z, false), blank())
  assert.equal(all.stops.length, maxStops)
})
test('suggestions preserve the first choice, prefer new areas and keep mobility separate', () => {
  for (const focus of areas) {
    const first = addStop(blank(), focus, false)
    const plan = suggestStops(first, new Set(), false)
    assert.equal(plan.stops.length, 3)
    assert.deepEqual(plan.stops[0], first.stops[0])
    assert.ok(
      plan.stops.every(
        ({ i, focus }) =>
          !moves[i].weight &&
          targets(focus).includes(i) &&
          moves[i].mobility === moves[first.stops[0].i].mobility,
      ),
    )
    assert.equal(new Set(plan.stops.map((s) => s.focus)).size, 3)
  }
  const neck = addStop(blank(), 'Neck', false)
  const suggestions = suggestStops(neck, new Set(['Wrists', 'Hands']), false)
  assert.ok(suggestions.stops.every((s) => !['Wrists', 'Hands'].includes(s.focus)))
})
test('body area index understands partial, common and anatomy names', () => {
  assert.deepEqual(areaMatches('rhomb'), ['Mid back'])
  assert.ok(areaMatches('lower trapezius').includes('Lower traps'))
  assert.deepEqual(areaMatches('cervical'), ['Neck'])
  assert.deepEqual(areaMatches('  abs '), ['Core'])
  assert.equal(areaMatches('trapezius').length, 3)
  assert.deepEqual(areaMatches(''), areas)
})
test('a highlight has a deterministic musical phrase for each round with bounded samples', () => {
  const track = scoreFilm([preview[0], preview.at(-1)])
  assert.equal(track.length, 2 * seconds * rate)
  assert.ok(track.every((x) => Number.isFinite(x) && Math.abs(x) < 1))
  assert.ok(track.some((x) => Math.abs(x) > 0.1))
  assert.equal(track[0], 0)
  assert.ok(Math.abs(track.at(-1)) < 0.001)
  assert.notDeepEqual(scoreFilm([preview[0]]), scoreFilm([preview.at(-1)]))
})
