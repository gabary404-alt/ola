import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { areas, areaOf, defaultLook, targets, cleanStudio, betweenLooks, goalLoad } from '../src/anatomy.ts'
import { moves, performance, validEntry, areaOfEntry } from '../src/training.ts'
import { Athlete, parseBase } from '../src/model/skin.ts'
import { assemble, cameraFor, facing, markers, pick, straight, zoomAt } from '../src/model/map.ts'
import { render } from '../src/model/renderer.ts'
import { pauseMoves, pose, posterTime } from '../src/model/poses.ts'
import { makeCoach, origin, mainAngle, muscleAngle, guideView, guideBounds } from '../src/model/camera.ts'
import { trackPoints, projectTracks } from '../src/model/tracks.ts'
import { starPositions, starPaths } from '../src/model/stars.ts'
import { guidePainter } from '../src/model/guide.ts'
const base = parseBase(new Uint8Array(readFileSync('public/ola-athlete.bin')).buffer)
const workout = (move = 0, sets = [10], kg = 0, date = 1) => ({
  id: crypto.randomUUID(),
  date,
  move,
  kg,
  sets,
})
test('Every focus offers a bodyweight option and all movements are discoverable', () => {
  assert.equal(areas.length, 33)
  assert.equal(moves.length, 55)
  for (const z of areas) {
    assert.ok(
      targets(z).some((i) => !moves[i].weight),
      z,
    )
    for (const i of targets(z)) assert.ok(moves[i], z)
  }
  for (const i of moves.keys()) assert.ok(targets(areaOf(i)).includes(i), moves[i].name)
  const sql = readFileSync('database/setup.sql', 'utf8')
  const weighted = moves.flatMap((m, i) => (m.weight ? [i] : []))
  assert.ok(sql.includes('move between 0 and ' + (moves.length - 1)))
  assert.ok(sql.includes('move in (' + weighted.join(',') + ')'))
})
test('Saved focus, avatar boundaries and goals survive validation', () => {
  assert.equal(areaOfEntry(workout(19)), 'Lower back')
  assert.equal(areaOfEntry({ ...workout(19), focus: 'Obliques' }), 'Obliques')
  const settings = cleanStudio({
    look: { frame: NaN, build: -100, definition: 600, accent: 7 },
    future: { ...defaultLook, accent: 4 },
    goals: { '0-0': 15, '12-0': -3, '2-1.5': 12, bad: 42 },
  })
  assert.deepEqual(settings.look, { ...defaultLook, build: 0, definition: 100 })
  assert.equal(settings.future.accent, 4)
  assert.deepEqual(settings.goals, { '0-0': 15, '2-1.5': 12 })
  assert.equal(goalLoad(settings, 2), 1.5)
  const alternate = { ...defaultLook, frame: 12, build: 70, accent: 4, hair: 'Bun' }
  assert.deepEqual(betweenLooks(defaultLook, alternate, 0), defaultLook)
  assert.deepEqual(betweenLooks(defaultLook, alternate, 100), alternate)
  assert.equal(
    betweenLooks(defaultLook, alternate, 50).frame,
    Math.round((defaultLook.frame + alternate.frame) / 2),
  )
})
test('Progress respects chronology, exact loads and unscored mobility', () => {
  const log = [
    workout(2, [8], 2.5, 4),
    workout(2, [2, 14], 2.5, 3),
    workout(2, [40], 2, 5),
    workout(2, [9], 2.5, 2),
  ]
  const { scores, first, latest, best, change } = performance(log, 2, 2.5)
  assert.deepEqual(
    { scores, first, latest, best, change },
    { scores: [9, 14, 8], first: 9, latest: 8, best: 14, change: -1 },
  )
  assert.ok(validEntry(workout(27, [1])))
  assert.ok(!validEntry(workout(27, [10])))
  assert.ok(!validEntry(workout(36, [1, 1])))
  assert.equal(performance([workout(27, [1])], 27, 0).best, 0)
})
test('Rendered body hit regions remain visible on different frames, from front, back and sides', () => {
  for (const look of [
    defaultLook,
    { frame: 0, definition: 1, build: 92, accent: 1 },
    { frame: 100, definition: 100, build: 0, accent: 4 },
  ]) {
    const m = assemble(base, look)
    const count = Array(areas.length + 1).fill(0)
    for (const yaw of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
      const w = 342,
        h = 370,
        o = straight(yaw)
      const image = render(m.athlete, m.stage, cameraFor(m, o, w / h), w, h, { selected: 'Chest' })
      for (const hit of image.ids) count[hit]++
      const pins = markers(image, o, 'Chest', w, h)
      for (const p of pins) {
        assert.equal(pick(image, (p.x + 0.5) / w, (p.y + 0.5) / h), p.zone)
        for (const q of pins) if (q !== p && q.right === p.right) assert.ok(Math.abs(q.top - p.top) >= 41)
      }
    }
    for (const [k, z] of areas.entries()) assert.ok(count[k + 1] > 20, z + ' missing on frame ' + look.frame)
  }
})
test('Index focus and zoom can reach each area, with the target on screen', () => {
  const model = assemble(base, defaultLook)
  for (const z of areas) {
    const o = { ...straight(facing(z)), pivot: z, zoom: 3.35 }
    const camera = cameraFor(model, o, 320 / 412)
    const s = render(model.athlete, model.stage, camera, 320, 412, { selected: z }, true)
    const n = s.ids.filter((x) => x === areas.indexOf(z) + 1).length
    assert.ok(n > 120, z + ' had only ' + n + ' pixels')
    assert.equal(zoomAt(o, 1 / 6, camera.height).zoom, 1)
    assert.equal(zoomAt(o, 6, camera.height).zoom, 6)
  }
})
test('motion paths move in 3D and stay visible in the standard camera for every dynamic move', () => {
  const a = makeCoach(base)
  for (const [i, m] of moves.entries()) {
    const tracks = trackPoints(a, i)
    if (pauseMoves.includes(i)) {
      assert.equal(tracks.length, 0, m.name)
      continue
    }
    const [yaw, pitch] = mainAngle(i)
    const view = guideView(guideBounds(a, i), i, 1.5, yaw, pitch, true)
    const traces = projectTracks(tracks, view, 420, 280, 0.25)
    assert.ok(traces.length > 0, m.name)
    const travelled = traces.flatMap(({ dot, points }) => {
      assert.ok(dot.every(Number.isFinite) && points.every((p) => p.every(Number.isFinite)))
      assert.deepEqual(dot, points[12])
      return points.map(([x, y]) => Math.hypot(x - points[0][0], y - points[0][1]))
    })
    assert.ok(Math.max(...travelled) > 2, m.name + ' hardly moves · ' + Math.max(...travelled))
  }
})
test('replay lights sit on the rendered focus after every automatic turn', () => {
  const model = assemble(base, defaultLook)
  for (const [j, zone] of areas.entries()) {
    const view = cameraFor(model, straight(facing(zone)), 320 / 400)
    view.height *= 1.045
    const shot = render(
      model.athlete,
      model.stage,
      view,
      320,
      400,
      { selected: zone, journey: 'record' },
      true,
    )
    const marks = new Map([
      ['Chest', 0],
      ['Glutes', 1],
      [zone, j + 2],
    ])
    const pins = starPositions(shot, marks, 320, 400)
    assert.ok(
      pins.find((p) => p.step === j + 2),
      zone,
    )
    for (const p of pins)
      assert.equal(shot.ids[Math.round(p.y) * 320 + Math.round(p.x)], areas.indexOf(p.zone) + 1)
    if (zone === 'Chest') assert.ok(!pins.some((p) => p.zone === 'Glutes'))
    assert.equal(starPaths(pins, 320, 400).length, pins.length - 1)
  }
})
test('personal partners move with their own shape, hairstyle, skin tone and kit', () => {
  const frame = { width: 220, height: 160, t: 0.25, yaw: -0.28, pitch: 0.12, quick: true, close: true }
  const compare = (look) => guidePainter(base, 27, 'Kai', look)(frame).rgba
  const original = compare(defaultLook)
  for (const field of [
    { skin: 5 },
    { hair: 'Bun' },
    { hair: 'Short' },
    { accent: 1 },
    { build: 100 },
    { frame: 0 },
  ]) {
    const test = compare({ ...defaultLook, ...field })
    assert.ok(
      test.some((n, i) => Math.abs(n - original[i]) > 20),
      'unchanged ' + JSON.stringify(field),
    )
  }
  for (const [frame, build, definition] of [
    [0, 95, 3],
    [100, 0, 100],
    [0, 0, 0],
    [100, 100, 60],
  ]) {
    const a = makeCoach(base, 'Kai', { ...defaultLook, frame, build, definition })
    for (const [i, m] of moves.entries())
      for (const t of [0, 0.25, 0.5, 0.75]) {
        const stage = pose(a, i, t)
        assert.ok(a.positions.every(Number.isFinite), m.name)
        assert.equal(stage.weights.length, m.weight ? 2 : 0)
        for (let j = 1; j < a.positions.length; j += 3)
          if (a.positions[j] - stage.floor < -5)
            assert.fail(
              m.name +
                ' below mat at ' +
                t +
                ' in ' +
                frame +
                '/' +
                build +
                ' by ' +
                (stage.floor - a.positions[j]),
            )
      }
  }
})
for (const trainer of ['Kai', 'Nova']) {
  test(trainer + ' shows each mapped muscle in its live focus view', () => {
    const a = makeCoach(base, trainer)
    for (const [i, m] of moves.entries()) {
      const samples = guideBounds(a, i)
      const t = posterTime(i),
        stage = pose(a, i, t)
      for (const z of areas.filter((z) => targets(z).includes(i))) {
        const [yaw, pitch] = muscleAngle(i, z)
        const view = guideView(samples, i, 1.5, yaw, pitch, true, z)
        view.center = origin(a, i, stage, t)
        const s = render(a, stage, view, 330, 220, { coach: true, trace: z, nova: trainer === 'Nova' }, true)
        assert.ok(s.ids.filter((x) => x).length > 55, trainer + ' · ' + m.name + ' · ' + z)
      }
    }
  })
  test(trainer + ' has a visible pose and a finite skeleton throughout every movement', () => {
    const a = makeCoach(base, trainer)
    for (const [i, m] of moves.entries()) {
      const paint = guidePainter(base, i, trainer)
      const { rgba } = paint({
        width: 200,
        height: 160,
        t: posterTime(i),
        yaw: 0.8,
        pitch: 0.1,
        quick: true,
        close: false,
      })
      let pixels = 0
      for (let k = 3; k < rgba.length; k += 4) if (rgba[k]) pixels++
      assert.ok(pixels > 250, m.name)
      for (let step = 0; step < 12; step++) {
        const t = step / 12
        const s = pose(a, i, t)
        assert.ok(a.positions.every(Number.isFinite), m.name + ' at ' + t)
        assert.equal(s.weights.length, m.weight ? 2 : 0, m.name)
        for (let j = 1; j < a.positions.length; j += 3)
          if (a.positions[j] - s.floor < -4) assert.fail(m.name + ' crosses the mat at ' + t)
      }
    }
  })
  test(trainer + ' has stable support during presses, climbing, bridges and squats', () => {
    const a = makeCoach(base, trainer)
    for (const [i, bone] of [
      [0, 'hand_l'],
      [1, 'hand_r'],
      [8, 'hand_l'],
      [11, 'hand_r'],
      [12, 'foot_r'],
      [21, 'foot_l'],
      [53, 'hand_l'],
    ]) {
      let initial
      for (let j = 0; j <= 16; j++) {
        const t = j / 16,
          stage = pose(a, i, t)
        const v = a.bones[bone].p.clone().sub(origin(a, i, stage, t))
        initial ??= v
        assert.ok(
          initial.distanceTo(v) < 1.5,
          moves[i].name + ' moves ' + bone + ' by ' + initial.distanceTo(v) + ' cm',
        )
      }
    }
  })
}
