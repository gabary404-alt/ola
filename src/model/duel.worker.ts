import { loadBase, vec, smooth } from './skin'
import { makeCoach } from './camera'
import { Rig } from './rig'
import { render, project } from './renderer'
import type { Studio } from '../anatomy'

// One rig, reflected across the contact plane. Use the projected knuckles
// to register the two figures even after the athlete's build has changed.
self.onmessage = async ({ data }: MessageEvent<Studio>) => {
  try {
    const a = makeCoach(await loadBase(), data.coach, data.trainer)
    const w = 600,
      h = 540
    for (let k = 0; k <= 32; k++) {
      const t = k / 32,
        wind = Math.sin(Math.PI * smooth(t / 0.66)),
        drive = smooth((t - 0.48) / 0.52)
      a.reset()
      const r = new Rig(a)
      r.torso(
        6 + 4 * wind + 10 * drive,
        5 + 6 * drive,
        1 - 3 * drive,
        -6 + 3 * drive,
        0,
        2 - 9 * drive,
        3 + 4 * drive,
        8 + 15 * drive,
      )
      r.leg(-1, vec(-0.11, -1, 0.51), vec(-0.1, -1, -0.22))
      r.leg(1, vec(0.16, -1, -0.13), vec(0.12, -1, -0.68), 27)
      const shoulder = r.shoulderAt(-1)
      const target = shoulder
        .clone()
        .add(vec(7 + 6 * drive, 10 - 13 * drive - 9 * wind, 20 - 6 * wind + 29 * drive))
      r.reach(-1, target, vec(-0.53, -1, -0.4), { curl: 0.96, palm: vec(1, -0.28, 0) })
      r.reach(
        1,
        r.shoulderAt(1).add(vec(-10 + 6 * drive, 4 - 14 * drive, 23 - 6 * drive)),
        vec(0.36, -1, -0.4),
        { curl: 0.94, palm: vec(-1, 0, 0) },
      )
      a.skin()
      const view = {
        yaw: 0.82 + 0.42 * t,
        pitch: -0.08 + 0.12 * t,
        center: a.bones.head.p.clone().add(vec(0, -22, 16)),
        height: 87 + 24 * t,
      }
      const hand = a.bones.hand_r
      const size = h / view.height
      const [x, y] = project(hand.p.x, hand.p.y, hand.p.z, view, w, h)
      const { rgba } = render(a, r.stage, view, w, h, {
        coach: true,
        personal: data.trainer,
        hair: data.trainer?.hair,
        nova: !data.trainer && data.coach === 'Nova',
      })
      const buffer = rgba.buffer
      self.postMessage({ k, x: x + size * 10.3, y, buffer }, { transfer: [buffer] })
    }
  } catch {
    self.postMessage({ failed: true })
  }
}
