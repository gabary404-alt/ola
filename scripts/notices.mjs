import fs from 'node:fs'
import path from 'node:path'

const packages = [
  '@fontsource-variable/outfit',
  '@fontsource-variable/manrope',
  'lucide-react',
  'react',
  'react-dom',
  'scheduler',
  'three',
  'mediabunny',
  '@supabase/supabase-js',
  '@supabase/storage-js',
  '@supabase/auth-js',
  '@supabase/postgrest-js',
  '@supabase/realtime-js',
  '@supabase/functions-js',
  'tslib',
  'workbox-core',
  'workbox-routing',
  'workbox-precaching',
  'workbox-strategies',
  'workbox-window',
]
const groups = new Map()
for (const pkg of packages) {
  const dir = path.join('node_modules', pkg)
  const meta = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  const file = fs.readdirSync(dir).find((f) => /^licen[cs]e(\.(md|txt))?$/i.test(f))
  if (!file) throw new Error('Missing license for ' + pkg)
  const license = fs
    .readFileSync(path.join(dir, file), 'utf8')
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim()
  const names = groups.get(license) || []
  names.push(pkg + ' ' + meta.version)
  groups.set(license, names)
}
const notes = [
  'OLA · Third-party notices',
  'The athlete is adapted from static CC0 MakeHuman community assets.\nSource https://github.com/makehumancommunity/mpfb2/tree/232321450cb8f1090efb30dd70465c6749dc94d6/src/mpfb/data\nAsset license https://static.makehumancommunity.org/about/license.html',
  'The optional video exporter uses unmodified Mediabunny. The source for this version is available at https://www.npmjs.com/package/mediabunny/v/' +
    JSON.parse(fs.readFileSync('node_modules/mediabunny/package.json', 'utf8')).version,
  ...Array.from(groups, ([license, names]) => names.join(', ') + '\n\n' + license),
]
fs.writeFileSync(
  'public/THIRD-PARTY-NOTICES.txt',
  notes.join('\n\n----------------------------------------\n\n') + '\n',
)
