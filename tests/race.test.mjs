import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clockText,
  decodeFinish,
  difference,
  eligibleAmount,
  paceText,
  raceKey,
  repAt,
  strideAt,
} from '../src/raceClock.ts'

const saved = { date: 1780000000000, time: 2130 }
const read = (v, n = 3) => decodeFinish(JSON.stringify(v), n)

test('Only valid whole rep counts and hundredths of a kilometre enter a race', () => {
  for (const n of [0, -1, 0.1, 2.5, 101, Infinity, NaN]) assert.equal(eligibleAmount(false, n), false)
  for (const n of [1, 5, 100]) assert.equal(eligibleAmount(false, n), true)
  for (const n of [0, 0.001, 0.119, 200.01, Infinity, NaN]) assert.equal(eligibleAmount(true, n), false)
  for (const n of [0.01, 1.13, 5, 42.2, 200]) assert.equal(eligibleAmount(true, n), true)
})
test('Legacy rival keys keep exercises, users, loads and distances separate', () => {
  assert.equal(raceKey('guest', 9, 0, true, 1), 'ola-race:guest:km:1')
  const baseline = raceKey('guest', 9, 0, false, 3)
  assert.equal(baseline, 'ola-race:guest:9-0:3')
  for (const key of [
    raceKey('a', 9, 0, false, 3),
    raceKey('guest', 8, 0, false, 3),
    raceKey('guest', 9, 2, false, 3),
    raceKey('guest', 9, 0, true, 3),
    raceKey('guest', 9, 0, false, 4),
  ])
    assert.notEqual(key, baseline)
})
test('Damaged times and dates cannot create a rival', () => {
  for (const value of [null, '{}', 'null', '[1]', 'bad', 'false'])
    assert.equal(decodeFinish(value, 3), undefined)
  for (const bad of [0, -5, 1.3, '1500', null, Number.MAX_VALUE]) {
    assert.equal(read({ ...saved, time: bad }), undefined)
    assert.equal(read({ ...saved, date: bad }), undefined)
  }
  assert.equal(read({ ...saved, date: Number.MAX_SAFE_INTEGER }), undefined)
})
test('A malformed rep history falls back to the real total with no invented splits', () => {
  assert.deepEqual(read(saved), saved)
  for (const splits of [
    [],
    [1, 2],
    [0, 2, 2130],
    [5, 4, 2130],
    [8, 8, 2130],
    [1, '2', 2130],
    [1, 2, 3],
    { length: 3 },
  ])
    assert.deepEqual(read({ ...saved, splits }), saved)
  const valid = { ...saved, splits: [690, 1100, 2130] }
  assert.deepEqual(read(valid), valid)
  assert.deepEqual(read(valid, 0), saved)
  assert.deepEqual(read(valid, 4), saved)
})
test('The gap agrees with displayed precision, including the 60-second carry', () => {
  assert.equal(clockText(59949), '59.9 s')
  assert.equal(clockText(59950), '1:00.0')
  assert.equal(clockText(61020), '1:01.0')
  assert.equal(paceText(300000, 1.25), '4:00 /km')
  assert.equal(difference(1030, 1010), 'Matched')
  assert.equal(difference(1010, 1030), 'Matched')
  assert.equal(difference(1049, 1050), '0.1 s faster')
  assert.equal(difference(2130, 1130), '1.0 s slower')
})
test('Replay hits every actual split, waits between reps, and freezes at the line', () => {
  const splits = [1100, 1600, 3700]
  assert.equal(repAt(splits, 1099), 0)
  assert.equal(repAt(splits, 1100), 1)
  assert.equal(repAt(splits, 1600), 2)
  assert.equal(strideAt(splits, 2400, 3).progress, 2 / 3)
  let previous = 0
  for (let t = 0; t <= 4200; t += 5) {
    const { progress, frame } = strideAt(splits, t, 3)
    assert.ok(progress >= previous && progress <= 1)
    assert.ok(Number.isInteger(frame) && frame >= 0 && frame <= 17)
    previous = progress
  }
  assert.deepEqual(strideAt(splits, 3700, 3), { progress: 1, frame: 17 })
  assert.deepEqual(strideAt(splits, 9000, 3), { progress: 1, frame: 17 })
})
