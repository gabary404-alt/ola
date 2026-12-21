import { type Focus, targets } from './anatomy.ts'
import { moves } from './training.ts'
import type { Stop } from './journal.ts'

export const reading = {
  back: ['AAOS · Spine', 'https://orthoinfo.aaos.org/en/recovery/spine-conditioning-program/'],
  shoulder: [
    'AAOS · Shoulder',
    'https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/',
  ],
  hip: ['AAOS · Hip', 'https://orthoinfo.aaos.org/en/recovery/hip-conditioning-program/'],
  leg: ['AAOS · Knee', 'https://orthoinfo.aaos.org/en/recovery/knee-conditioning-program/'],
  foot: [
    'AAOS · Foot and ankle',
    'https://orthoinfo.aaos.org/en/recovery/foot-and-ankle-conditioning-program/',
  ],
  arm: ['ACE · Arms', 'https://www.acefitness.org/resources/everyone/exercise-library/body-part/arms/'],
  core: [
    'Mayo Clinic · Core',
    'https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/core-strength/art-20546851',
  ],
  strength: ['NHS · Strength', 'https://www.nhs.uk/live-well/exercise/strength-exercises/'],
  stability: [
    'CUH · Shoulder blade control',
    'https://www.cuh.nhs.uk/patient-information/scapular-stabilisation-exercises/',
  ],
}
type Info = [string, keyof typeof reading]
export const notes: Record<Focus, Info> = {
  Neck: ['Explore an easy range of motion. Keep turns slow and unweighted.', 'back'],
  'Upper traps': [
    'Practice lifting and lowering the shoulders. Unloaded shrugs are a movement drill.',
    'shoulder',
  ],
  'Mid back': [
    'Pull the shoulder blades together with a row or a prone W. Add resistance when you can control the return.',
    'shoulder',
  ],
  'Lower traps': [
    'Raise the arms into a Y with a long neck. Use a small range without lifting the ribs.',
    'shoulder',
  ],
  'Rotator cuff': [
    'Explore external rotation with elbows tucked in. A weightless rotation rehearses the motion.',
    'shoulder',
  ],
  Lats: [
    'Rows load the pulling muscles. The prone pull-down rehearses the elbow path without weights.',
    'shoulder',
  ],
  'Lower back': [
    'Keep the trunk steady as an arm and opposite leg move. Progress by slowing the return.',
    'back',
  ],
  'Front delts': [
    'Lift forward or press. Keep the ribs over the hips. Arm circles prepare the joint.',
    'shoulder',
  ],
  'Side delts': ['Raise the arms out to the sides with control. Arm circles are a warm-up.', 'shoulder'],
  'Rear delts': ['Open the arms with soft elbows and keep the shoulders away from the ears.', 'shoulder'],
  'Upper chest': [
    'Pressing trains the chest as a whole. These options also involve the front shoulders.',
    'strength',
  ],
  Chest: [
    'Push the floor or wall away. Try a wall push-up first, then a knee or floor push-up as control improves.',
    'strength',
  ],
  Serratus: [
    'Let the shoulder blades glide around your ribs as you push away. Keep elbows straight in the scapular version.',
    'stability',
  ],
  Core: [
    'Hold your trunk still as your limbs move. Make the movement smaller if your back starts to arch.',
    'core',
  ],
  Obliques: [
    'Dead bugs and bird dogs challenge your ability to resist rotation. Side reaches are a mobility option.',
    'core',
  ],
  Biceps: [
    'Curls add load to elbow bending. Without weights, elbow bends practice the range of motion.',
    'arm',
  ],
  Triceps: [
    'Elbow extension helps press you away from the floor. Try a wall variation before close-grip work.',
    'arm',
  ],
  Elbows: ['Practice a smooth bend and return. Curls add resistance through this motion.', 'arm'],
  Forearms: [
    'Start with slow forearm turns. Wrist curls add resistance for the muscles on the palm side.',
    'arm',
  ],
  Wrists: [
    'Use small comfortable waves to explore wrist motion. Support your forearms for loaded curls.',
    'arm',
  ],
  Hands: ['Open and close your fingers without squeezing hard. These are dexterity drills.', 'arm'],
  'Hip flexors': [
    'Lift a knee without leaning back. Begin with marching before trying floor climbers.',
    'hip',
  ],
  'Outer hips': [
    'Move one leg out to the side with the pelvis level. Use a stable support if needed.',
    'hip',
  ],
  'Inner thighs': [
    'Shift your weight sideways through a comfortable range. The inner thigh helps bring you back to center.',
    'hip',
  ],
  Glutes: ['Drive through the feet to lift the hips. Finish with your ribs down.', 'hip'],
  Quads: ['Push the floor away to straighten the knees. Start with a shallow squat.', 'leg'],
  Hamstrings: ['Hinges train hip extension. Leg curls work the hamstrings through knee bending.', 'leg'],
  Knees: [
    'Focus on controlled knee bending and straightening. Shorten the range to keep it comfortable.',
    'leg',
  ],
  Calves: ['Rise through the balls of your feet, then lower slowly. Use a wall for balance.', 'foot'],
  Soleus: ['Try seated heel raises with knees bent. Keep your toes grounded as you lift.', 'foot'],
  Shins: ['Keep the heels planted and lift the front of the foot. Use ankle circles for mobility.', 'foot'],
  Ankles: ['Trace small circles first. Practice lifting toes and heels separately.', 'foot'],
  Feet: [
    'Practice pushing through the forefoot and gently lowering the heel. Toe raises also work the shins.',
    'foot',
  ],
}
export const series: { name: string; why: string; steps: [Focus, number, number?][] }[] = [
  {
    name: 'Full body',
    why: 'Squat, push, pull and stabilize',
    steps: [
      ['Ankles', 45],
      ['Quads', 12],
      ['Chest', 53],
      ['Mid back', 32, 18],
      ['Core', 38],
    ],
  },
  {
    name: 'Shoulder control',
    why: 'From shoulder blade motion to reaching',
    steps: [
      ['Mid back', 30],
      ['Rotator cuff', 50],
      ['Serratus', 40],
      ['Lower traps', 49],
    ],
  },
  {
    name: 'Runner’s base',
    why: 'Calves, hips and single-leg control',
    steps: [
      ['Ankles', 45],
      ['Outer hips', 42],
      ['Glutes', 21],
      ['Soleus', 46],
      ['Calves', 15, 16],
    ],
  },
  {
    name: 'Steady core',
    why: 'Hold your trunk steady while you move',
    steps: [
      ['Core', 38],
      ['Lower back', 19],
      ['Glutes', 22],
    ],
  },
  {
    name: 'Upper body',
    why: 'Push and pull with a steady return',
    steps: [
      ['Upper traps', 29],
      ['Chest', 1, 2],
      ['Lats', 48, 18],
      ['Rear delts', 32, 31],
      ['Triceps', 53],
    ],
  },
  {
    name: 'Desk break',
    why: 'Easy, unscored movement',
    steps: [
      ['Neck', 27],
      ['Upper traps', 29],
      ['Mid back', 30],
      ['Wrists', 35],
      ['Hands', 36],
    ],
  },
]
export function routeFor(index: number, weighted: boolean): Stop[] {
  return series[index].steps.map(([focus, light, load]) => {
    const i = weighted && load !== undefined ? load : light
    if (!targets(focus).includes(i) || !moves[i]) throw Error('Invalid training stop')
    return { focus, i }
  })
}
