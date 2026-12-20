// Run from the project root. Only static CC0 mesh, morph and rig data are used.
// Run with --download to refresh the pinned inputs, or omit to use .test.
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
const rev = '232321450cb8f1090efb30dd70465c6749dc94d6'
const base = 'https://raw.githubusercontent.com/makehumancommunity/mpfb2/' + rev + '/src/mpfb/data/'
const inputs = [
  '3dobjs/base.obj',
  'rigs/standard/rig.game_engine.json',
  'rigs/standard/weights.game_engine.json',
  ...['female', 'male'].flatMap((x) =>
    [
      'african-' + x + '-young',
      'caucasian-' + x + '-young',
      'asian-' + x + '-young',
      'universal-' + x + '-young-averagemuscle-maxweight',
      'universal-' + x + '-young-maxmuscle-averageweight',
    ].map((y) => 'targets/macrodetails/' + y + '.target.gz'),
  ),
]
if (process.argv.includes('--download')) {
  fs.mkdirSync('.test', { recursive: true })
  for (const file of inputs) {
    const res = await fetch(base + file)
    if (!res.ok) throw Error('Missing ' + file)
    fs.writeFileSync('.test/' + file.split('/').pop(), Buffer.from(await res.arrayBuffer()))
  }
}
const read = (file) => fs.readFileSync('.test/' + file)
const obj = read('base.obj').toString().split(/\r?\n/)
const rig = JSON.parse(read('rig.game_engine.json')),
  weights = JSON.parse(read('weights.game_engine.json')).weights
const vertices = [],
  groups = {},
  faces = []
let group
for (const line of obj) {
  const [type, ...nums] = line.trim().split(/\s+/)
  if (type === 'v') vertices.push(nums.map(Number))
  if (type === 'g') {
    group = nums[0]
    groups[group] ??= new Set()
  }
  if (type === 'f') {
    const ids = nums.map((x) => +x.split('/')[0] - 1)
    for (const id of ids) groups[group].add(id)
    if (group === 'body') for (let k = 2; k < ids.length; k++) faces.push(ids[0], ids[k - 1], ids[k])
  }
}
const count = Math.max(...groups.body) + 1
const bones = Object.keys(rig)
const influences = Array.from({ length: count }, () => [])
for (const [bone, values] of Object.entries(weights)) {
  for (const [id, n] of values) if (id < count && n > 0.0005) influences[id].push([bones.indexOf(bone), n])
}
const jointSets = bones.map((b) => [...groups[rig[b].head.cube_name]])
jointSets.push([...groups['joint-l-eye']], [...groups['joint-r-eye']])
const ordered = bones.concat(['eye_l', 'eye_r'])
const ranges = []
function makeShape(sex, kind) {
  const baseShape = vertices.map((v) => (kind ? [0, 0, 0] : [...v]))
  for (const name of kind
    ? ['universal-' + sex + '-young-' + kind]
    : ['african', 'asian', 'caucasian'].map((x) => x + '-' + sex + '-young')) {
    const lines = gunzipSync(read(name + '.target.gz'))
      .toString()
      .split(/\r?\n/)
    for (const line of lines) {
      if (!/^\d/.test(line)) continue
      const [id, ...delta] = line.split(/\s+/).map(Number)
      for (let j = 0; j < 3; j++) baseShape[id][j] += delta[j] / (kind ? 1 : 3)
    }
  }
  const shape = baseShape.slice(0, count)
  for (const ids of jointSets)
    shape.push([0, 1, 2].map((j) => ids.reduce((sum, id) => sum + baseShape[id][j], 0) / ids.length))
  return shape
}
const shapes = ['female', 'male'].flatMap((sex) =>
  ['', 'maxmuscle-averageweight', 'averagemuscle-maxweight'].map((kind) => makeShape(sex, kind)),
)
const header = { count, bones: ordered, indices: faces.length, source: 'CC0 MakeHuman / MPFB2 @ ' + rev }
const json = JSON.stringify(header)
const chunks = [Buffer.from(json.padEnd(Math.ceil((json.length + 1) / 4) * 4) + '\n   ')]
function chunk(typed) {
  chunks.push(Buffer.from(typed.buffer))
}
chunk(new Uint16Array(faces))
const missing = []
const data = influences.flatMap((list, id) => {
  if (!list.length) {
    missing.push(id)
    return [0, 0, 0, 0, 255, 0, 0, 0]
  }
  const top = list.sort((a, b) => b[1] - a[1]).slice(0, 4)
  const sum = top.reduce((s, n) => s + n[1], 0)
  while (top.length < 4) top.push([0, 0])
  const bytes = top.map(([_, n]) => Math.round((n * 255) / sum))
  bytes[0] += 255 - bytes.reduce((s, n) => s + n)
  return [...top.map((v) => v[0]), ...bytes]
})
chunk(new Uint8Array(data))
for (const shape of shapes) chunk(new Int16Array(shape.flat().map((n) => Math.round(n * 1000))))
const output = Buffer.concat(chunks)
fs.writeFileSync('public/ola-athlete.bin', output)
for (const [id, shape] of shapes.entries()) {
  const ys = shape.slice(0, count).map((v) => v[1])
  console.log('shape', id, Math.min(...ys), Math.max(...ys))
}
console.log(
  'Bytes:',
  output.length,
  'vertices:',
  count,
  'triangles:',
  faces.length / 3,
  'missing:',
  missing.length,
)
const pose = shapes[3].map((v, i) => v.map((n, j) => (n + 0.75 * shapes[4][i][j]) * 10))
const y0 = Math.min(...pose.slice(0, count).map((v) => v[1]))
for (const [i, n] of ordered.entries())
  if (!n.endsWith('_r') && !/thumb|pinky|index|ring/.test(n))
    console.log(
      n,
      pose[count + i].map((v, j) => +(v - (j === 1 ? y0 : 0)).toFixed(2)),
    )
