import { Athlete, clamp, delta, rad, sides, suffix, vec } from './skin.ts'
import { Rig, direction, down, front, local, out, up } from './rig.ts'

export const seated = [37, 45, 46, 51]
export const faceMoves = [27, 28, 29, 30, 34, 35, 36, 47, 50, 52, 54]
export const floorMoves = [0, 1, 2, 8, 9, 10, 11, 19, 20, 21, 22, 23, 32, 38, 40, 48, 49]
export const pauseMoves = [9, 14, 17, 20, 22, 52]
export const alternating = [11, 13, 19, 23, 26, 27, 28, 38, 39, 41, 42, 43, 45, 51]
export const speedOf = (i: number) =>
  pauseMoves.includes(i) ? 4 : alternating.includes(i) ? (i === 11 ? 2.8 : 6) : i === 4 ? 2 : 3.6
export const posterTime = (i: number) =>
  [0, 1, 8, 40, 53].includes(i) ? 0.21 : alternating.includes(i) ? 0.245 : 0.43

// The foot, shin and thigh align in a plank. The body pivots from the
// supporting foot (or knee) while the hand contact stays on the floor.
function press(r: Rig, i: number, p: number, side: number) {
  const a = r.a,
    knee = i === 1,
    plank = i === 9,
    mountain = i === 11
  const raise = i === 40 ? 53.4 : plank ? 29 : mountain ? 53.4 : 53.4 - 30 * p
  const contact = knee ? 'calf_r' : 'foot' + suffix(mountain ? -side : -1),
    support = knee ? 5 : 15
  let pitch = knee ? 60 : 74
  function position() {
    const arch = mountain ? 11 * Math.sin(p * Math.PI) : 0
    r.torso(pitch + arch, pitch + arch, 0, 0, 0, -6, 0, i === 40 ? 15 * (p - 0.5) : 0)
    for (const s of sides) {
      const f = suffix(s),
        drive = mountain && s === side ? p : 0
      const thigh = direction(-pitch + drive * 115, 0.045 * s)
      const shin = knee
        ? vec(0.06 * s, 0.43, -1)
        : direction(-pitch - drive * 34 - 31 * Math.sin(Math.PI * drive), 0.048 * s)
      r.leg(s, thigh, shin, knee ? 102 : 71, knee ? 125 : 3)
      if (drive) r.stage.focus = a.bones['calf' + f].p
    }
    r.anchor(contact, support)
  }
  for (let k = 0; k < 3; k++) {
    position()
    const above = r.shoulderAt(1).y - r.stage.floor
    pitch += Math.asin(clamp((above - raise) / (knee ? 82 : 125), -0.4, 0.4)) / rad
  }
  position()
  const y = r.stage.floor
  for (const s of sides) {
    const shoulder = r.shoulderAt(s)
    const tight = i === 8
    const spread = tight ? 14 : 23
    const reachZ = a.joints.upperarm_l.y - a.joints[knee ? 'calf_l' : 'foot_l'].y - (knee ? 10 : 5)
    const hand = vec(s * spread, y + (plank ? 3 : 3.4), a.bones[contact].p.z + reachZ + (plank ? 17 : 0))
    const total = a.len('upperarm_l', 'lowerarm_l') + a.len('lowerarm_l', 'hand_l')
    const sideDistance = Math.hypot(hand.x - shoulder.x, hand.z - shoulder.z)
    if (sideDistance > total * 0.44) hand.z = shoulder.z + (plank ? 19 : 3)
    if (plank) {
      const elbow = vec(s * 19, y + 4, shoulder.z)
      r.arm(s, delta(elbow, shoulder), front, { dir: front, palm: down, curl: 0 })
    } else {
      r.reach(s, hand, vec((tight ? 0.18 : 0.7) * s, -0.1, -1), { dir: front, palm: down, curl: 0 })
    }
  }
}

function onBack(r: Rig, i: number, p: number, side: number, breath: number) {
  const bridge = i === 21 ? p : i === 22 ? 0.96 + 0.025 * breath : 0,
    crunch = i === 10 ? p : 0
  const angle = -90 - 32 * bridge
  r.torso(angle + 25 * crunch, angle, 0, 0, 0, crunch * 8 + 51 * bridge - 5)
  const shoulder = r.shoulderAt(1)
  r.stage.floor = shoulder.y - 11 - 12.5 * crunch
  for (const s of sides) {
    if (i === 38) {
      const stretch = s === side ? p : 0
      r.leg(
        s,
        direction(180 - stretch * 79, 0.05 * s),
        direction(90 - stretch * 11, 0.04 * s),
        -80 + 28 * stretch,
        -80 + 28 * stretch,
      )
      const arm = direction(180 + (s === side ? 0 : 80 * p), s * 0.09)
      r.arm(s, arm, arm)
    } else {
      const ankle = vec(s * 13, r.stage.floor + 7, shoulder.z + 89)
      r.step(s, ankle, up, 0, 0, 2)
      if (i === 2) {
        const hand = r.shoulderAt(s).add(vec(s * (25 - 28 * p), 20 + 30 * p, 9 - 5 * p))
        r.reach(s, hand, vec(s, -1, 0.4), { palm: front, dumbbell: true, bar: vec(1) })
      } else if (crunch || i === 10) {
        r.arm(s, vec(0.1 * s, 0.1, 1), vec(0.1 * s, 0.08, 1), { palm: down })
      } else {
        r.arm(s, vec(0.13 * s, -0.2, 1), vec(0.05 * s, -0.08, 1), { palm: down, curl: 0 })
      }
    }
  }
}
function prone(r: Rig, i: number, p: number, breath: number) {
  const lifted = i === 20
  r.torso(lifted ? 81 - breath : 87, 89, 0, 0, 0, -5)
  r.anchor('pelvis', 13)
  for (const s of sides) {
    r.leg(s, vec(0.045 * s, -0.065, -1), vec(0.05 * s, -0.02, -1), 138, 148)
    const w = i === 32,
      wide = i === 49
    const sweep = i === 48 ? p : 0
    const alpha = (wide ? 34 : w ? 105 : 14 + sweep * 110) * rad
    const dy = lifted ? 0.11 + 0.025 * breath : -0.125 + 0.18 * p
    const u = vec(s * Math.sin(alpha), dy, Math.cos(alpha))
    r.arm(s, u, w ? vec(s * 0.26, dy, 1) : sweep ? vec(s * (0.19 + 0.16 * sweep), dy, 1) : u, {
      palm: down,
      curl: 0.02,
    })
  }
}
function quadruped(r: Rig, i: number, p: number, side: number) {
  const thigh = r.a.len('thigh_l', 'calf_l')
  const pitch = 78 + (r.a.joints.upperarm_l.y - 136) * 0.56
  r.torso(pitch, pitch, 0, 0, 0, -4)
  r.anchor('pelvis', thigh + 5)
  for (const s of sides) {
    const extend = s === side ? p : 0
    const raise = s === side || i === 23 ? 0 : p
    const angle = 139 + (i === 23 ? 45 : -59) * extend
    r.leg(
      s,
      direction(-90 * extend, 0.06 * s),
      direction(-92 - (i === 23 ? 83 : -2) * extend, 0.04 * s),
      angle,
      angle + 18 * (1 - extend),
    )
    r.arm(s, direction(89 * raise, 0.025 * s), direction(90 * raise, 0.04 * s), {
      palm: down,
      dir: front,
      curl: 0,
    })
  }
}
function stance(r: Rig, i: number, p: number, side: number, breath: number) {
  const a = r.a,
    squat = i === 14 ? 0.82 + 0.015 * breath : p
  const bend =
    i === 24 || i === 25
      ? 58 * p
      : i === 18 || i === 31
        ? 53
        : i === 12 || i === 14
          ? 30 * squat
          : i === 13
            ? 8 * p
            : i === 53
              ? 13 * p
              : i === 43
                ? 14 * p
                : i === 37
                  ? 16
                  : 0
  const seatedNow = seated.includes(i)
  const lean = i === 39 ? 19 * p * side : 0
  const relaxed = !seatedNow && ![27, 28, 29, 30, 53].includes(i)
  const inhale = relaxed ? 0.78 * breath : 0
  const shrug = i === 29 ? 16 * p : i === 30 ? -4 * p : i === 4 ? 4 + 2.1 * breath : i === 3 ? 5 * p : inhale
  r.torso(
    bend - inhale,
    bend,
    lean,
    i === 27 ? 36 * p * side : 0,
    i === 28 ? 15 * p * side : 0,
    (i === 12 || i === 14 ? -9 * squat : 0) + inhale * 1.15,
    shrug,
    i === 30 ? 6 - 19 * p : i === 4 ? 3 + 2.3 * Math.cos(Math.PI * 2 * p * 0.5) : 0,
  )
  for (const s of sides) {
    const moving = side === s ? p : 0
    if (i === 12 || i === 14) {
      r.leg(s, direction(81 * squat, 0.13 * s), direction(-31 * squat, 0.02 * s), 0, 0, 9)
    } else if (i === 13) {
      const hip = r.hip(s)
      const rear = side === s
      const floor = r.hip(-side).y - 91 + 34 * p
      const point = vec(
        s * 14,
        floor + (rear ? 7 + 13 * p + Math.sin(p * Math.PI) * 9 : 7),
        hip.z + (rear ? -53 : 25) * p,
      )
      r.step(s, point, front, rear ? 65 * p : 0, 0)
    } else if (i === 43) {
      const hip = r.hip(s)
      const end = vec(s * 48 - side * 23 * p, hip.y - 74 + 21 * p, hip.z + 18 * p)
      r.step(s, end, vec(s * 0.36, 0, 1), 0, 0, 9)
    } else if (seatedNow) {
      const rotate = i === 45 && s === side ? Math.PI * 2 * p : 0
      const angle = i === 51 ? 80 * moving : i === 45 ? 39 * Math.sqrt(moving) : 0
      const heel = i === 46 ? 30 * p : 0
      r.leg(
        s,
        vec(s * 0.08, -0.018 + heel * 0.0043, 1),
        direction(angle - heel * 0.095),
        -angle + heel + 15 * Math.sin(rotate),
        -angle,
        14 * (1 - Math.cos(rotate)),
      )
    } else if ([24, 25, 18, 31].includes(i)) {
      r.leg(s, direction((19 * bend) / 55, 0.055 * s), direction((-6 * bend) / 55, 0.025 * s), 0)
    } else if (i === 42) {
      r.leg(s, out(moving * 30 + 2, s), out(moving * 30 + 1, s))
    } else if (i === 53) {
      r.leg(s, direction(-13 * p, 0.056 * s), direction(-13 * p, 0.04 * s))
    } else {
      const heel = i === 17 ? 27 : i === 15 || i === 16 ? 27 * p : 0
      const toes = i === 44 ? -14 * p : 0
      const lift = i === 41 ? 78 * moving : 0
      r.leg(
        s,
        direction(lift + 2, (i === 4 ? -0.022 : 0.046) * s),
        direction(-2 - (i === 26 ? 92 * moving : 0), (i === 4 ? -0.014 : 0.04) * s),
        heel + toes + (i === 26 ? 35 * moving : 0),
        toes,
      )
    }
  }
  const support = -side
  if (i === 15 || i === 16 || i === 17) r.anchor('ball_l', 1)
  else if (seatedNow) r.anchor('pelvis', a.len('calf_l', 'foot_l') + 8.8)
  else r.anchor('foot' + suffix(support), 7 + (i === 44 ? 1.5 * p : 0))
  if (seatedNow) r.stage.seat = a.bones.pelvis.p.clone().add(vec(0, -11, 6))
}
function standingArms(r: Rig, i: number, p: number, side: number, t: number) {
  const { a } = r
  for (const s of sides) {
    const shoulder = r.shoulderAt(s)
    const natural = vec(-s)
    const ease = vec(0.135 * s, -1, 0.035)
    const moving = s === side ? p : 0
    switch (i) {
      case 3:
      case 4: {
        const circle = t * Math.PI * 2 + s * 0.024
        const u =
          i === 3
            ? out(9 + p * 80, s, 0.07)
            : vec(s, Math.sin(circle) * 0.15 - 0.025, Math.cos(circle) * 0.15 + 0.02)
        const v =
          i === 3
            ? out(7 + p * 79, s, 0.22)
            : vec(s, Math.sin(circle - 0.14) * 0.195 + 0.018, Math.cos(circle - 0.14) * 0.195 + 0.102)
        r.arm(s, u, v, {
          dumbbell: i === 3,
          palm: i === 3 ? vec(-s * (1 - p), -p) : down,
          dir:
            i === 4
              ? vec(s, Math.sin(circle - 0.24) * 0.21 + 0.035, Math.cos(circle - 0.24) * 0.21 + 0.08)
              : undefined,
          curl: i === 4 ? 0.055 : 1,
          bar: front,
        })
        break
      }
      case 5: {
        r.reach(s, shoulder.clone().add(vec(s * (26 - 22 * p), 24 + 26 * p, 8)), vec(s, -0.5, -0.35), {
          palm: front,
          bar: vec(1),
          dumbbell: true,
        })
        break
      }
      case 6:
      case 7:
      case 47: {
        const v = direction(7 + 125 * p, 0.02 * s)
        r.arm(s, ease, v, {
          dumbbell: i !== 47,
          palm: i === 7 ? natural : direction(97 + 125 * p),
          bar: i === 7 ? direction(97 + 125 * p) : vec(1),
        })
        break
      }
      case 12:
      case 14:
      case 43: {
        const reach = i === 43 ? 64 : 6 + 78 * p
        const u = direction(reach, s * 0.053),
          v = direction(reach + 10 - 4 * p, s * 0.012)
        r.arm(s, u, v, {
          palm: vec(-s, -0.22 * p, 0.08),
          curl: 0.14 - 0.07 * p,
          dir: direction(reach + 7 - 4 * p),
        })
        break
      }
      case 13:
      case 41: {
        r.arm(s, direction(13 - 30 * moving, 0.1 * s), direction(35 + 27 * (s === side ? 0 : p), 0.07 * s), {
          curl: 0.65,
        })
        break
      }
      case 16:
      case 25:
      case 18:
      case 31: {
        const row = i === 18,
          fly = i === 31
        const sideReach = fly ? out(14 + 76 * p, s, -0.15 * p) : direction(row ? -79 * p : 0, 0.09 * s)
        const fore = fly ? out(9 + 65 * p, s, 0.09) : direction(row ? 2 - 5 * p : 0, 0.01 * s)
        r.arm(s, sideReach, fore, {
          palm: fly ? vec(-s * (1 - p), -p, 0.07) : natural,
          dumbbell: true,
          bar: front,
        })
        break
      }
      case 30:
      case 50: {
        const angle = (i === 30 ? 14 : 4 + 54 * p) * rad
        r.arm(
          s,
          direction(i === 30 ? 22 - p * 45 : 2, 0.105 * s),
          vec(Math.sin(angle) * s, 0, Math.cos(angle)),
          { palm: natural },
        )
        break
      }
      case 33: {
        const u = direction(6 + p * 83, 0.025 * s)
        r.arm(s, u, u, { palm: direction(p * 83 - 84), bar: vec(1), dumbbell: true })
        break
      }
      case 34:
      case 35:
      case 36:
      case 54: {
        const hands = i === 36 || i === 54
        const v = hands ? vec(0.01 * s, 0.91, 0.35) : front
        const dir = hands ? up : vec(0, i === 35 ? Math.sin(2 * Math.PI * t) * 0.75 : 0, 1)
        const palm = hands ? front : i === 34 ? vec(-s * Math.sin(Math.PI * p), Math.cos(Math.PI * p)) : down
        r.arm(s, hands ? vec(s * 0.045, -0.68, 1) : ease, v, {
          palm,
          dir,
          curl: i === 36 ? 1 - p : 0,
          spread: hands ? p : 0.05,
        })
        break
      }
      case 37: {
        const pos = r.hip(s).add(vec(s * 4, 11, 48))
        r.reach(s, pos, vec(s, -1, -1), {
          palm: up,
          dir: vec(0, -0.35 + 0.9 * p, 1),
          dumbbell: true,
          bar: vec(1),
        })
        break
      }
      case 39: {
        const alpha = (9 + 165 * moving) * rad
        const v = local(r, s * Math.sin(alpha), -Math.cos(alpha), 0.14)
        r.arm(s, v, v, { palm: local(r, -s * Math.cos(alpha), -Math.sin(alpha), 0), curl: 0.04 })
        break
      }
      case 52: {
        const pos = vec(s * 3, shoulder.y - 14, shoulder.z + 26)
        r.reach(s, pos, vec(s, -1, 0), { palm: natural, dir: up, curl: 0 })
        break
      }
      case 53: {
        const wall = a.bones.foot_l.p.z + 53
        r.stage.wall = wall
        r.reach(s, vec(s * 22, r.stage.floor + a.joints.upperarm_l.y - 4, wall - 3), vec(s * 0.7, -1, -0.5), {
          dir: up,
          palm: front,
          curl: 0,
        })
        break
      }
      default: {
        if (i === 24) r.arm(s, vec(s * 0.1, -1), vec(0, -1, 0.08))
        else if (i === 26 || i === 42 || i === 44 || i === 15 || i === 17)
          r.arm(s, out(27, s), out(26, s, 0.12))
        else r.arm(s, ease, vec(s * 0.09, -1, 0.12), { curl: 0.13 })
      }
    }
  }
}
export function pose(a: Athlete, i: number, t: number, deform = true) {
  const r = new Rig(a)
  a.reset()
  const cycle = alternating.includes(i) ? 2 * t : t,
    side = cycle < 1 ? 1 : -1
  // Gravity and effort give the two halves of a rep slightly different durations.
  const phase = 2 * Math.PI * cycle
  const bias = [0, 1, 8, 12, 13, 21, 24, 25, 53].includes(i)
    ? -0.18
    : [3, 5, 6, 7, 15, 16, 18, 31, 33, 34].includes(i)
      ? 0.14
      : 0
  const p = (1 - Math.cos(phase + bias * (1 - Math.cos(phase)))) / 2,
    breath = Math.sin(2 * Math.PI * t)
  if ([0, 1, 8, 9, 11, 40].includes(i)) press(r, i, p, side)
  else if ([2, 10, 21, 22, 38].includes(i)) onBack(r, i, p, side, breath)
  else if ([19, 23].includes(i)) quadruped(r, i, p, side)
  else if ([20, 32, 48, 49].includes(i)) prone(r, i, p, breath)
  else {
    stance(r, i, p, side, breath)
    standingArms(r, i, p, side, t)
  }
  if (deform) a.skin()
  return r.stage
}
