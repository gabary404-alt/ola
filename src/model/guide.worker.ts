import { guidePainter, type RequestFrame } from './guide.ts'
import type { Base } from './skin.ts'
import type { Coach, Look } from '../anatomy.ts'
let paint: ReturnType<typeof guidePainter>
self.onmessage = (
  event: MessageEvent<{ base: Base; i: number; coach: Coach; personal?: Look } | RequestFrame>,
) => {
  const value = event.data
  if ('base' in value) {
    paint = guidePainter(value.base, value.i, value.coach, value.personal)
    return
  }
  const scene = paint(value)
  self.postMessage(scene, { transfer: [scene.rgba.buffer] })
}
