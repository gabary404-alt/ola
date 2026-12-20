import { areaOf, isFocus, type Focus, type Studio } from './anatomy.ts'
export const zones = [
  'Chest',
  'Shoulders',
  'Arms',
  'Core',
  'Quads',
  'Calves',
  'Back',
  'Glutes',
  'Hamstrings',
  'Neck',
  'Hands',
  'Hips',
  'Feet',
] as const
export type Zone = (typeof zones)[number]
export type Move = {
  name: string
  zone: Zone
  cue: string
  timed: boolean
  weight: boolean
  level: string
  mobility: boolean
}
export const moves: Move[] = []
function add(zone: Zone, name: string, cue: string, kind = 'reps', level = 'Beginner') {
  moves.push({
    zone,
    name,
    cue,
    timed: kind === 'seconds',
    weight: kind === 'weight',
    level: kind === 'mobility' ? 'Mobility' : level,
    mobility: kind === 'mobility',
  })
}
add(
  'Chest',
  'Push-ups',
  'Start in a high plank. Bend your elbows to lower your chest, then press back up as one unit.',
)
add(
  'Chest',
  'Knee push-ups',
  'Rest your knees on the mat. Keep a line from head to knees as you lower and press up.',
)
add(
  'Chest',
  'Dumbbell floor press',
  'Lie on your back with knees bent. Press both weights above your chest, then lower until your upper arms touch the floor.',
  'weight',
  'Intermediate',
)
add(
  'Shoulders',
  'Lateral raises',
  'With elbows soft, raise both weights out to the sides to shoulder height, then lower slowly.',
  'weight',
)
add(
  'Shoulders',
  'Arm circles',
  'Extend your arms out to the sides. Make small circles, reversing direction halfway through.',
  'seconds',
)
add(
  'Shoulders',
  'Shoulder press',
  'Begin with weights at shoulder height. Press overhead and slowly return.',
  'weight',
  'Intermediate',
)
add(
  'Arms',
  'Biceps curls',
  'Hold a weight in each hand. Keep elbows near your sides as you curl both hands and lower.',
  'weight',
)
add(
  'Arms',
  'Hammer curls',
  'Face your palms toward each other. Curl both weights toward your shoulders, then lower.',
  'weight',
)
add(
  'Arms',
  'Close-grip push-ups',
  'Start in a plank, hands just inside shoulder width. Lower with elbows close, then press up.',
  'reps',
  'Intermediate',
)
add(
  'Core',
  'Forearm plank',
  'Support yourself on forearms and toes. Keep a straight line from shoulders to heels and breathe steadily.',
  'seconds',
)
add(
  'Core',
  'Crunches',
  'Lie with knees bent and arms reaching forward. Lift your shoulder blades slightly and ease back down.',
)
add(
  'Core',
  'Mountain climbers',
  'From a high plank bring one knee toward your chest, then switch. Count each knee drive.',
  'reps',
  'Intermediate',
)
add(
  'Quads',
  'Squats',
  'Stand with feet about shoulder width apart. Sit your hips back and down, then stand up.',
)
add(
  'Quads',
  'Reverse lunges',
  'Step back and lower your back knee. Return to standing and alternate. Count each side.',
  'reps',
  'Intermediate',
)
add(
  'Quads',
  'Squat hold',
  'Sit back into a comfortable squat. Hold steady with feet flat and breathe normally.',
  'seconds',
)
add(
  'Calves',
  'Calf raises',
  'Stand tall. Lift both heels and lower slowly. Use support for balance as needed.',
)
add(
  'Calves',
  'Weighted calf raises',
  'Hold a weight at each side. Rise onto both forefeet and lower with control.',
  'weight',
  'Intermediate',
)
add(
  'Calves',
  'Calf hold',
  'Lift both heels slightly and hold steady. Use support for balance as needed.',
  'seconds',
)
add(
  'Back',
  'Bent-over rows',
  'Hinge forward with a weight in each hand. Pull your elbows back, then lower with control.',
  'weight',
  'Intermediate',
)
add(
  'Back',
  'Bird dog',
  'Start on hands and knees. Reach opposite arm and leg out, return and switch. Count each reach.',
)
add(
  'Back',
  'Prone hold',
  'Lie face down with arms reaching forward. Gently lift your arms and upper chest a little and hold.',
  'seconds',
)
add(
  'Glutes',
  'Glute bridges',
  'Lie with feet flat and knees bent. Lift your hips until your torso and thighs line up, then lower.',
)
add(
  'Glutes',
  'Bridge hold',
  'Lie with your knees bent. Lift your hips into a bridge and hold while breathing steadily.',
  'seconds',
)
add(
  'Glutes',
  'Donkey kicks',
  'Start on hands and knees. Lift one bent leg behind you, return and switch. Count each lift.',
)
add(
  'Hamstrings',
  'Hip hinges',
  'Stand tall. Soften your knees and send your hips back, keeping your back neutral. Stand tall again.',
)
add(
  'Hamstrings',
  'Romanian deadlifts',
  'With weights close to your legs, hinge at your hips with soft knees. Stand up with control.',
  'weight',
  'Intermediate',
)
add(
  'Hamstrings',
  'Standing leg curls',
  'Bend one knee to lift your heel behind you. Lower and switch. Count each curl.',
)
// New movements are appended. Workout history always refers to the same exercise ID.
add(
  'Neck',
  'Gentle neck turns',
  'Face forward with relaxed shoulders. Slowly look to one side, return to center, then switch. Keep the movement small and comfortable.',
  'mobility',
)
add(
  'Neck',
  'Gentle side tilts',
  'Keep your eyes forward and shoulders still. Tip one ear slightly toward your shoulder, return and switch. No pulling.',
  'mobility',
)
add(
  'Shoulders',
  'Shoulder shrugs',
  'Let your arms hang by your sides. Lift both shoulders toward your ears, pause, then slowly relax them.',
  'mobility',
)
add(
  'Back',
  'Shoulder blade squeeze',
  'Stand tall with elbows bent. Draw your shoulder blades together gently, then relax. Keep your neck long.',
  'mobility',
)
add(
  'Back',
  'Reverse fly',
  'Hinge forward with soft knees. Lift both weights out to the sides with soft elbows, then return slowly.',
  'weight',
  'Intermediate',
)
add(
  'Back',
  'Prone W raises',
  'Lie face down, arms in a W. With your gaze down, gently lift your forearms and elbows, then lower.',
)
add(
  'Shoulders',
  'Front raises',
  'Hold the weights in front of your thighs. Lift both to shoulder height without leaning back, then lower.',
  'weight',
)
add(
  'Arms',
  'Forearm turns',
  'Bend your elbows close to your sides. Slowly turn your palms up and down. Keep the elbows still.',
  'mobility',
)
add(
  'Hands',
  'Wrist waves',
  'Hold your forearms steady in front of you. Let your hands tip up and down from the wrists within a comfortable range.',
  'mobility',
)
add(
  'Hands',
  'Fist to fan',
  'Hold your hands in front of you. Make a loose fist, then open and spread the fingers. Keep the wrists relaxed.',
  'mobility',
)
add(
  'Arms',
  'Wrist curls',
  'Sit with your forearms resting on your thighs and palms up. Lift the weights gently at the wrists and lower with control.',
  'weight',
)
add(
  'Core',
  'Dead bug',
  'Lie on your back with knees over hips. Reach one arm behind you and extend the opposite leg. Return and switch. Count each side.',
)
add(
  'Core',
  'Standing side reaches',
  'Stand tall. Reach one arm up and gently lean away from it. Return to center and switch sides.',
  'mobility',
)
add(
  'Chest',
  'Scapular push-ups',
  'In a high plank keep elbows straight. Let your chest settle slightly between your shoulders, then push the floor away.',
  'reps',
  'Intermediate',
)
add(
  'Hips',
  'Standing marches',
  'Stand tall and bring one knee up, then lower and switch. Count each lift. Use support for balance as needed.',
)
add(
  'Hips',
  'Side leg raises',
  'Keep your hips level and toes forward. Lift one leg out to the side and return. Alternate sides. Count each lift.',
)
add(
  'Hips',
  'Side lunges',
  'Take a wide stance. Shift your hips back over one bent leg while keeping the other straight. Return and switch. Count each side.',
  'reps',
  'Intermediate',
)
add(
  'Feet',
  'Toe raises',
  'Keep both heels on the floor. Lift the fronts of both feet, pause and lower. Use support as needed.',
)
add(
  'Feet',
  'Ankle circles',
  'Sit with one foot lifted slightly. Trace a small circle with that foot in both directions. Repeat on the other side.',
  'mobility',
)
add(
  'Calves',
  'Seated calf raises',
  'Sit tall with feet flat. Keep the balls of your feet down while you lift your heels, then lower them.',
)
add(
  'Arms',
  'Elbow bends',
  'Rest elbows by your sides, palms facing forward. Bend both arms toward your shoulders, then gently straighten.',
  'mobility',
)
add(
  'Back',
  'Prone pull-downs',
  'Lie face down with arms reaching overhead. Sweep your elbows toward your sides, then reach forward. Keep your gaze down.',
)
add(
  'Back',
  'Prone Y raises',
  'Lie face down with arms reaching out in a Y. Gently lift both arms a little, then lower. Keep your neck neutral.',
)
add(
  'Shoulders',
  'Outward rotations',
  'Keep elbows bent and close to your ribs. Rotate your forearms outward, then return within a comfortable range.',
  'mobility',
)
add(
  'Quads',
  'Seated leg extensions',
  'Sit tall with feet down. Slowly straighten one knee, lower your foot and switch. Count each side.',
)
add(
  'Chest',
  'Palm press',
  'Bring your palms together in front of your chest. Press gently and hold while breathing steadily.',
  'seconds',
)
add(
  'Chest',
  'Wall push-ups',
  'Stand facing a wall with hands at shoulder height. Bend your elbows to lean in, then push back to standing.',
)
add(
  'Hands',
  'Finger spreads',
  'With palms facing forward, slowly spread your fingers apart and bring them together. Keep your shoulders relaxed.',
  'mobility',
)
export type Entry = { id: string; move: number; kg: number; sets: number[]; date: number; focus?: Focus }
export const areaOfEntry = (r: Entry) => (isFocus(r.focus) ? r.focus : areaOf(r.move))
export type Profile = { name: string; goal: number; gear: boolean; sound: boolean; studio?: Studio }
export const initial: Profile = { name: 'Athlete', goal: 3, gear: true, sound: false }
export const score = (r: Entry) => Math.max(...r.sets)
export type Round = { i: number; kg?: number; focus?: Focus }
export function weeklyEntries(log: Entry[], now = new Date()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return log.filter((x) => x.date >= +start && x.date <= +now)
}
export function performance(log: Entry[], i: number, kg: number) {
  const history = log
    .filter((r) => r.move === i && r.kg === kg && !moves[i].mobility)
    .sort((a, b) => a.date - b.date)
  const scores = history.map(score)
  const first = scores[0] ?? 0,
    latest = scores.at(-1) ?? 0,
    best = scores.reduce((a, b) => Math.max(a, b), 0)
  return { history, scores, first, latest, best, change: first ? latest - first : 0 }
}
export function rivals(log: Entry[], move: number, kg: number) {
  const matches = log.filter((e) => e.move === move && e.kg === kg).sort((a, b) => b.date - a.date)
  return { last: matches[0] as Entry | undefined, best: matches.reduce((v, e) => Math.max(v, score(e)), 0) }
}
export function week(log: Entry[], now = new Date()) {
  return new Set(weeklyEntries(log, now).map((x) => (new Date(x.date).getDay() + 6) % 7))
}
export const units = (i: number, n: number) => n + (moves[i].timed ? ' sec' : n === 1 ? ' rep' : ' reps')
export const gear = (i: number, kg: number) => (moves[i].weight ? kg + ' kg each' : 'Bodyweight')
export function feedback(all: Entry[], entry: Entry) {
  if (moves[entry.move].mobility)
    return ['Mobility break complete', 'Easy movement counts. I’ve marked this session on your map.']
  const { last, best } = rivals(all, entry.move, entry.kg),
    today = score(entry)
  if (!last) return ['First mark set!', 'I’ll remember this set for our next round.']
  if (today > best)
    return [
      'New personal best!',
      units(entry.move, today - best) + ' above your previous best. You did that!',
    ]
  if (today === best) return ['You matched your best!', 'That’s a performance worth repeating.']
  if (today > score(last))
    return ['Look at you go!', units(entry.move, today - score(last)) + ' more than last time.']
  return ['You showed up!', 'Every session counts. I’m proud to be in your corner.']
}
export function validEntry(e: Entry) {
  return (
    e &&
    typeof e.id === 'string' &&
    /^[a-f0-9-]{36}$/.test(e.id) &&
    Number.isInteger(e.move) &&
    !!moves[e.move] &&
    Number.isFinite(e.kg) &&
    (moves[e.move].weight ? e.kg > 0 && e.kg <= 500 : e.kg === 0) &&
    Array.isArray(e.sets) &&
    e.sets.length > 0 &&
    e.sets.length <= 50 &&
    e.sets.every((x) => Number.isInteger(x) && x > 0 && x <= 86400) &&
    (!moves[e.move].mobility || (e.sets.length === 1 && e.sets[0] === 1)) &&
    Number.isSafeInteger(e.date) &&
    e.date > 0 &&
    e.date <= Date.now() + 86400000
  )
}
