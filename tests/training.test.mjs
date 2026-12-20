import test from 'node:test'
import assert from 'node:assert/strict'
import { moves, zones, rivals, score, feedback, week, validEntry } from '../src/training.ts'
const entry = (move, kg, sets, day) => ({
  id: crypto.randomUUID(),
  date: +new Date(2025, 0, day, 14),
  move,
  kg,
  sets,
})
test('Every region works with no equipment', () => {
  for (const z of zones) assert.ok(moves.some((m) => m.zone === z && !m.weight))
})
test('A rematch uses the last matching load and the best set, never total volume', () => {
  const old = entry(2, 5, [10, 20], 2),
    last = entry(2, 5, [12, 12, 8], 3)
  const log = [entry(2, 10, [8], 4), old, entry(6, 5, [40], 4), last]
  assert.deepEqual(rivals(log, 2, 5), { last, best: 20 })
  assert.equal(score(last), 12)
  assert.equal(feedback(log, entry(2, 5, [15], 5))[0], 'Look at you go!')
  assert.equal(feedback(log, entry(2, 5, [20], 5))[0], 'You matched your best!')
  assert.equal(feedback(log, entry(2, 5, [21], 5))[0], 'New personal best!')
  assert.equal(feedback(log, entry(2, 6, [15], 5))[0], 'First mark set!')
})
test('Weekly challenge resets on Monday and counts distinct local dates', () => {
  const log = [5, 6, 6, 8, 12, 13].map((d) => entry(0, 0, [12], d))
  assert.deepEqual([...week(log, new Date(2025, 0, 12, 22))], [0, 2, 6])
  assert.deepEqual([...week(log, new Date(2025, 0, 13, 22))], [0])
})
test('Reject empty, malformed and unweighted dumbbell records', () => {
  for (const r of [
    entry(0, 0, [], 1),
    entry(0, 0, [0], 1),
    entry(2, 0, [1], 1),
    entry(0, 1, [4], 1),
    entry(2, 5, [1.5], 1),
    entry(51, 1, [3], 1),
  ])
    assert.ok(!validEntry(r))
  assert.ok(validEntry(entry(0, 0, [11, 12], 1)))
})
