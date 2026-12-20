import { createClient } from '@supabase/supabase-js'
import { initial, validEntry, type Entry, type Profile } from './training'

const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const db = url && key ? createClient(url, key) : null
export type Athlete = { id: string; email?: string }
export const guest = { id: 'guest' }
export type Data = { profile: Profile; log: Entry[] }
export function local(): Data {
  const saved = JSON.parse(localStorage.getItem('ola-v1') || '{}')
  return { profile: { ...initial, ...saved.profile }, log: (saved.log || []).filter(validEntry) }
}
export async function read(user: Athlete): Promise<Data> {
  if (!db || user.id === guest.id) return local()
  const { data, error } = await db
    .from('ola_profiles')
    .select('name,goal,gear,sound,studio')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) throw error
  const log: Entry[] = []
  for (let n = 0; ; n += 500) {
    const res = await db
      .from('ola_workouts')
      .select('id,move,kg,sets,date,focus')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .order('id')
      .range(n, n + 499)
    if (res.error) throw res.error
    log.push(...res.data.filter(validEntry))
    if (res.data.length < 500) break
  }
  return { profile: data || initial, log }
}
export async function update(user: Athlete, change: Profile | Entry | string): Promise<Data> {
  if (!db || user.id === guest.id) {
    const data = local()
    if (typeof change === 'string') data.log = data.log.filter((e) => e.id !== change)
    else if ('move' in change) data.log = [change, ...data.log.filter((x) => x.id !== change.id)]
    else data.profile = change
    localStorage.setItem('ola-v1', JSON.stringify(data))
    return data
  }
  const user_id = user.id
  const { error } = await (typeof change === 'string'
    ? db.from('ola_workouts').delete().eq('user_id', user_id).eq('id', change)
    : 'move' in change
      ? db.from('ola_workouts').upsert({ user_id, ...change })
      : db.from('ola_profiles').upsert({ user_id, ...change }))
  if (error) throw error
  return read(user)
}
