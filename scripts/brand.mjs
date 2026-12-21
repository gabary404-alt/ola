import { Resvg } from '@resvg/resvg-js'
import fs from 'node:fs'
fs.mkdirSync('brand', { recursive: true })
const svg = (w, h, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`
const mark = `<g transform="translate(10 1) skewX(-13)" fill="currentColor"><circle cx="19" cy="20" r="13.8" fill="none" stroke="currentColor" stroke-width="9"/><path d="M10 23L28 15L17 27ZM42 2H52V29H68L64 38H42ZM66 38L80 2H93L106 38H95L87 12L77 38Z M80 24H95V32H80Z"/></g>`
fs.writeFileSync('brand/OLA.svg', svg(118, 42, '<g color="#6144ee">' + mark + '</g>'))
const ghost = 'data:image/svg+xml;base64,' + fs.readFileSync('public/ghost.svg').toString('base64')
const sky = `<defs><radialGradient id="glow" cx="65%" cy="56%" r="68%"><stop stop-color="#9179ff"/><stop offset=".45" stop-color="#5130d7"/><stop offset="1" stop-color="#120b3c"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#glow)"/>`
function draw(name, h, body) {
  fs.writeFileSync(
    'brand/' + name + '.png',
    new Resvg(svg(1080, h, sky + '<g color="white">' + body + '</g>')).render().asPng(),
  )
}
const orbit = Array.from(
  { length: 8 },
  (_, k) =>
    `<ellipse cx="540" cy="754" rx="${570 + k * 33}" ry="${189 + 21 * k}" fill="none" stroke="#dad5ff" stroke-opacity=".24" stroke-width="2" transform="rotate(-24 540 754)"/>`,
).join('')
draw('profile', 1080, `<g transform="translate(161 401) scale(6.45)">${mark}</g>`)
draw(
  'first-post',
  1350,
  `<g transform="translate(70 72) scale(1.8)">${mark}</g>${orbit}
<g fill="white" font-family="Arial" font-weight="bold">
<text x="990" y="124" text-anchor="end" font-size="28" letter-spacing="5">COMING SOON</text>
<g font-size="120" letter-spacing="-6"><text x="70" y="314">Meet your</text><text x="70" y="444">new rival.</text></g>
<image x="245" y="486" width="620" height="578" xlink:href="${ghost}"/>
<text x="70" y="1165" fill="#aaffda" font-size="85" letter-spacing="-4">It’s you.</text>
<text x="74" y="1244" font-size="38" font-weight="normal">Train alongside your last set with OLA.</text></g>`,
)
