import { place } from './weather.ts'
import { vec, smooth, type Base } from './skin.ts'
import type { Coach, Focus, Look } from '../anatomy.ts'
import { guideBounds, makeCoach, guideView, origin } from './camera.ts'
import { floorMoves, pose } from './poses.ts'
import { project, render } from './renderer.ts'
import { drawTracks, projectTracks, trackPoints, type TraceLine } from './tracks.ts'

export type RequestFrame = {
  width: number
  height: number
  t: number
  yaw: number
  pitch: number
  close: boolean
  quick: boolean
  trace?: Focus
  track?: boolean
}
export type Scene = {
  rgba: Uint8ClampedArray
  width: number
  height: number
  pitch: number
  yaw: number
  low: boolean
  footprint: number[]
  mat: number[]
  shade: number[][]
  wall?: number[]
  lines?: TraceLine[]
}
export function guidePainter(base: Base, i: number, coach: Coach = 'Kai', personal?: Look) {
  const a = makeCoach(base, coach, personal)
  const samples = guideBounds(a, i)
  // Map the front of the rib cage once in the rest pose. Move it in the
  // spine's local frame after skinning to keep planted hands and feet fixed.
  const ribs: number[] = []
  for (let j = 0; j < base.count * 3; j += 3) {
    const x = Math.abs(base.reference[j]),
      y = base.reference[j + 1],
      z = base.reference[j + 2]
    if (y > 104 && y < 143 && x < 17 && z > 4) {
      const weight =
        smooth((17 - x) / 7) * smooth((y - 104) / 18) * smooth((143 - y) / 9) * smooth((z - 4) / 6)
      ribs.push(j, weight)
    }
  }
  let key = '',
    view: ReturnType<typeof guideView>
  let trajectories: ReturnType<typeof trackPoints> | undefined
  return ({ width: w, height: h, t, yaw, pitch, close, quick, trace, track }: RequestFrame): Scene => {
    const id = [yaw, pitch, w / h, close, trace].join('/')
    if (id !== key) {
      view = guideView(samples, i, w / h, yaw, pitch, close, trace)
      if (!trace && !(close && [27, 28, 29, 34, 35, 36, 54].includes(i))) {
        view.height *= floorMoves.includes(i) ? 1.08 : 1.12
        view.dy = (view.dy || 0) + view.height * (floorMoves.includes(i) ? -0.05 : 0.012)
      }
      key = id
    }
    const lines = track ? projectTracks((trajectories ??= trackPoints(a, i)), view, w, h, t) : undefined
    const stage = pose(a, i, t)
    const expansion = vec(0, 0.2, 0.58)
      .applyQuaternion(a.bones.spine_03.q)
      .multiplyScalar(Math.sin(2 * Math.PI * (t - 0.08)))
    for (let k = 0; k < ribs.length; k += 2) {
      const j = ribs[k],
        w = ribs[k + 1]
      a.positions[j] += w * expansion.x
      a.positions[j + 1] += w * expansion.y
      a.positions[j + 2] += w * expansion.z
    }
    view.center = origin(a, i, stage, t)
    const { rgba } = render(
      a,
      stage,
      view,
      w,
      h,
      {
        scene: personal?.scene || 'Studio',
        coach: true,
        nova: !personal && coach === 'Nova',
        personal,
        hair: personal?.hair,
        trace,
      },
      quick,
    )
    const screen = (x: number, y: number, z: number) => project(x, y, z, view, w, h).slice(0, 2)
    const floor = stage.floor - 1
    const p = screen(0, floor, 0),
      x = screen(1, floor, 0),
      z = screen(0, floor, 1)
    const footprint = [x[0] - p[0], x[1] - p[1], z[0] - p[0], z[1] - p[1], ...p]
    const at = (key: string) => a.bones[key].p
    const shade = []
    for (const name of [
      'ball_l',
      'ball_r',
      'foot_l',
      'foot_r',
      'hand_l',
      'hand_r',
      'lowerarm_l',
      'lowerarm_r',
      'calf_l',
      'calf_r',
      'pelvis',
      'spine_03',
      'head',
    ]) {
      const pt = at(name)
      const d = Math.max(0, pt.y - floor)
      if (d < 100) shade.push([pt.x, pt.z, 13 + d * 0.38, Math.min(0.37, 3.8 / (d + 12))])
    }
    let mat: number[] = []
    if (floorMoves.includes(i)) {
      const shift = [0, 8, 9, 11, 40].includes(i)
        ? 76
        : i === 1
          ? 40
          : [19, 23, 20, 32, 49, 48].includes(i)
            ? 8
            : i === 38
              ? 31
              : 28
      mat = [
        0,
        view.center.z + shift,
        [32, 49, 48].includes(i) ? 97 : 78,
        [1, 2, 10, 21, 22].includes(i) ? 170 : 226,
      ]
    }
    let wall
    if (stage.wall) {
      const b = screen(0, floor, stage.wall),
        u = screen(1, floor, stage.wall),
        v = screen(0, floor + 1, stage.wall)
      wall = [u[0] - b[0], u[1] - b[1], v[0] - b[0], v[1] - b[1], ...b]
    }
    return {
      rgba,
      width: w,
      height: h,
      pitch,
      yaw,
      low: floorMoves.includes(i),
      footprint,
      shade,
      mat,
      wall,
      lines,
    }
  }
}
// Project the mat, contact shadows and wall in exactly the same camera as the athlete.
export function paintScene(
  canvas: HTMLCanvasElement,
  s: Scene,
  space?: { world: NonNullable<Look['scene']>; image: HTMLImageElement; time: number },
) {
  const { width: w, height: h, rgba, footprint, shade, mat, wall } = s
  if (canvas.width !== w) canvas.width = w
  if (canvas.height !== h) canvas.height = h
  const c = canvas.getContext('2d')!
  const frame = c.createImageData(w, h)
  frame.data.set(rgba)
  c.putImageData(frame, 0, 0)
  c.save()
  c.globalCompositeOperation = 'destination-over'
  if (wall) {
    c.setTransform(...(wall as [number, number, number, number, number, number]))
    c.fillStyle = '#cec9eb94'
    c.strokeStyle = '#b6aed9'
    c.lineWidth = 0.9
    c.beginPath()
    c.roundRect(-41, 0, 82, 183, 3)
    c.fill()
    c.stroke()
    c.strokeStyle = '#9185c3'
    c.lineWidth = 1.5
    for (const x of [-22, 22]) {
      c.beginPath()
      c.roundRect(x - 9, 127, 18, 26, 7)
      c.stroke()
    }
  }
  if (Math.abs(footprint[3]) + 0.5 * Math.abs(footprint[1]) > 0.015) {
    c.setTransform(...(footprint as [number, number, number, number, number, number]))
    for (const [x, z, r, alpha] of shade) {
      const g = c.createRadialGradient(x, z, 0, x, z, r)
      g.addColorStop(0, 'rgba(40,29,79,' + alpha + ')')
      g.addColorStop(1, 'rgba(40,29,79,0)')
      c.fillStyle = g
      c.fillRect(x - r, z - r, r * 2, r * 2)
    }
    if (mat.length) {
      const [x, z, width, length] = mat
      c.fillStyle = space ? '#17223af0' : '#d2cced'
      c.strokeStyle = space ? '#86bde1a6' : '#bab4da'
      c.lineWidth = 1
      c.beginPath()
      c.roundRect(x - width / 2, z - length / 2, width, length, 6)
      c.stroke()
      c.fill()
    }
  }
  c.restore()
  if (space) place(canvas, s, space.world, space.image, space.time)
  if (s.lines?.length) drawTracks(c, s.lines, w / canvas.clientWidth)
  canvas.dataset.paths = String(s.lines?.length ?? 0)
}
