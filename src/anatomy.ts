// Stable keys identify the focus a person picked, independently of the exercise ID.
// A movement may support more than one area. The labels describe a training focus,
// not an isolation claim or a medical model of every structure in the body.
export const body = {
  Neck: ['Head & neck', 'Neck mobility', [27, 28]],
  'Upper traps': ['Back', 'Upper trapezius', [29, 30, 49]],
  'Mid back': ['Back', 'Rhomboids & middle trapezius', [30, 32, 18, 31]],
  'Lower traps': ['Back', 'Lower trapezius', [49, 32, 30]],
  'Rotator cuff': ['Back', 'Back of the shoulder', [50, 32, 31]],
  Lats: ['Back', 'Latissimus dorsi', [48, 18, 20]],
  'Lower back': ['Back', 'Spinal erectors', [19, 24, 20, 25]],
  'Front delts': ['Shoulders', 'Front of the shoulder', [33, 5, 0, 4]],
  'Side delts': ['Shoulders', 'Outside of the shoulder', [3, 4, 5]],
  'Rear delts': ['Shoulders', 'Back of the shoulder', [31, 32, 30]],
  'Upper chest': ['Torso', 'Clavicular fibers of the pecs', [0, 2, 52]],
  Chest: ['Torso', 'Pectorals', [0, 1, 2, 52, 53]],
  Serratus: ['Torso', 'Side of the rib cage', [40, 53, 0]],
  Core: ['Torso', 'Abdominals', [9, 10, 11, 38]],
  Obliques: ['Torso', 'Sides of the abdomen', [39, 19, 38, 11]],
  Biceps: ['Arms & hands', 'Front of the upper arm', [6, 7, 47]],
  Triceps: ['Arms & hands', 'Back of the upper arm', [8, 1, 53, 2]],
  Elbows: ['Arms & hands', 'Elbow flexion & extension', [47, 6, 7]],
  Forearms: ['Arms & hands', 'Forearm muscles', [34, 37, 7, 35]],
  Wrists: ['Arms & hands', 'Wrist flexion & extension', [35, 37, 34]],
  Hands: ['Arms & hands', 'Finger mobility & grip', [36, 54, 35]],
  'Hip flexors': ['Hips', 'Front of the hip', [41, 11, 38]],
  'Outer hips': ['Hips', 'Gluteus medius & hip abductors', [42, 13, 43]],
  'Inner thighs': ['Hips', 'Hip adductors', [43, 12, 14]],
  Glutes: ['Hips', 'Gluteus maximus', [21, 22, 23, 12]],
  Quads: ['Legs & feet', 'Front of the thigh', [12, 13, 14, 51]],
  Hamstrings: ['Legs & feet', 'Back of the thigh', [24, 25, 26, 21]],
  Knees: ['Legs & feet', 'Muscles around the knee', [51, 26, 12]],
  Calves: ['Legs & feet', 'Gastrocnemius', [15, 16, 17]],
  Soleus: ['Legs & feet', 'Deep calf muscles', [46, 15, 17]],
  Shins: ['Legs & feet', 'Tibialis anterior', [44, 45]],
  Ankles: ['Legs & feet', 'Ankle mobility & control', [45, 44, 15]],
  Feet: ['Legs & feet', 'Feet & toes', [44, 46, 15]],
} as const
export type Focus = keyof typeof body
export const areas = Object.keys(body) as Focus[]
export const sections = [...new Set(areas.map((z) => body[z][0]))]
export const isFocus = (value: unknown): value is Focus =>
  typeof value === 'string' && Object.hasOwn(body, value)
export const targets = (z: Focus): readonly number[] => body[z][2]
export const areaOf = (i: number) => primary[i] ?? 'Core'
const primary: Focus[] = [
  'Chest',
  'Chest',
  'Chest',
  'Side delts',
  'Side delts',
  'Front delts',
  'Biceps',
  'Biceps',
  'Triceps',
  'Core',
  'Core',
  'Core',
  'Quads',
  'Quads',
  'Quads',
  'Calves',
  'Calves',
  'Calves',
  'Lats',
  'Lower back',
  'Lower back',
  'Glutes',
  'Glutes',
  'Glutes',
  'Hamstrings',
  'Hamstrings',
  'Hamstrings',
  'Neck',
  'Neck',
  'Upper traps',
  'Mid back',
  'Rear delts',
  'Mid back',
  'Front delts',
  'Forearms',
  'Wrists',
  'Hands',
  'Forearms',
  'Core',
  'Obliques',
  'Serratus',
  'Hip flexors',
  'Outer hips',
  'Inner thighs',
  'Shins',
  'Ankles',
  'Soleus',
  'Biceps',
  'Lats',
  'Lower traps',
  'Rotator cuff',
  'Knees',
  'Chest',
  'Chest',
  'Hands',
]
export const backAreas: Focus[] = [
  'Upper traps',
  'Mid back',
  'Lower traps',
  'Rotator cuff',
  'Lats',
  'Lower back',
  'Rear delts',
  'Triceps',
  'Glutes',
  'Hamstrings',
  'Calves',
  'Soleus',
]
export const sideAreas: Focus[] = ['Outer hips', 'Obliques', 'Serratus', 'Side delts', 'Elbows', 'Ankles']
export const focusColor = ['#7247f6', '#008172', '#ce4229', '#125fda', '#b12f89']
export const hairStyles = ['Crop', 'Bun', 'Short', 'Shaved'] as const
export const skinColors = ['#f2c2a4', '#d89e73', '#bb754e', '#98553d', '#75402e', '#512e2a']
export const fits = ['Midnight', 'Drift', 'Ridge', 'Flare'] as const
export const worlds = ['Studio', 'Mountains', 'Snow', 'Rain', 'Space', 'Coast'] as const
export type Look = {
  human?: boolean
  fit?: (typeof fits)[number]
  scene?: (typeof worlds)[number]
  frame: number
  definition: number
  build: number
  accent: number
  hair?: (typeof hairStyles)[number]
  skin?: number
}
export const defaultLook: Look = { frame: 84, definition: 78, build: 14, accent: 0, hair: 'Crop', skin: 2 }
export const coaches = ['Kai', 'Nova'] as const
export type Coach = (typeof coaches)[number]
export type Studio = {
  trainer?: Look
  look?: Look
  future?: Look
  goals?: Record<string, number>
  voice?: 'Gentle' | 'Playful' | 'Direct'
  coach?: Coach
}
export function cleanStudio(v: unknown): Studio {
  const s = v as Partial<Studio> | null
  const scale = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : fallback
  const appearance = (look?: Look): Look => ({
    frame: scale(look?.frame, defaultLook.frame),
    definition: scale(look?.definition, defaultLook.definition),
    hair: look?.hair && hairStyles.includes(look.hair) ? look.hair : defaultLook.hair,
    skin: Number.isInteger(look?.skin) && skinColors[look!.skin!] ? look!.skin : defaultLook.skin,
    build: scale(look?.build, defaultLook.build),
    accent: Number.isInteger(look?.accent) && focusColor[look!.accent] ? look!.accent : 0,
  })
  const goals = Object.fromEntries(
    Object.entries(s?.goals ?? {})
      .filter(([k, n]) => /^\d{1,2}-\d+(\.\d+)?$/.test(k) && Number.isInteger(n) && n >= 1 && n <= 86400)
      .slice(0, 500),
  )
  return {
    look: appearance(s?.look),
    future: s?.future ? appearance(s.future) : undefined,
    goals,
    trainer: s?.trainer
      ? {
          ...appearance(s.trainer),
          human: s.trainer.human === true,
          fit: fits.includes(s.trainer.fit!) ? s.trainer.fit : 'Midnight',
          scene: worlds.includes(s.trainer.scene!) ? s.trainer.scene : 'Studio',
        }
      : undefined,
    coach: s?.coach === 'Nova' ? 'Nova' : 'Kai',
    voice: s?.voice === 'Gentle' || s?.voice === 'Direct' ? s.voice : 'Playful',
  }
}
export const keyFor = (i: number, kg: number) => i + '-' + kg
export function betweenLooks(me: Look, future: Look, percent: number) {
  const t = Math.max(0, Math.min(percent, 100)) * 0.01
  const blend = (a: number, b: number) => Math.round(a + (b - a) * t)
  return {
    ...(t < 0.5 ? me : future),
    frame: blend(me.frame, future.frame),
    definition: blend(me.definition, future.definition),
    build: blend(me.build, future.build),
  }
}
export function goalLoad(studio: Studio, i: number) {
  const found = Object.keys(studio.goals || {}).find((k) => k.startsWith(i + '-'))
  return found ? Number(found.split('-')[1]) : 0
}
