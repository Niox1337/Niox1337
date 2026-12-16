import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const [repo, out] = process.argv.slice(2)
const RIGHT = 370
const BASELINE = 207
const COLOURS = { light: '#2f55e8', dark: '#86a0ff' }

const response = await fetch(`https://api.github.com/repos/${repo}`, {
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'User-Agent': 'stars' }
})
const { stargazers_count: count } = await response.json()
if (!Number.isInteger(count)) throw new Error(`no star count for ${repo}, status ${response.status}`)

const source = new URL('./winc/', import.meta.url)
const glyphs = JSON.parse(readFileSync(new URL('glyphs.json', source), 'utf8'))
const keys = [...count.toLocaleString('en-GB'), 'stars']
let x = RIGHT - keys.reduce((sum, key) => sum + glyphs[key][0], 0)
const paths = keys.map((key) => {
  const [advance, d] = glyphs[key]
  const path = `<path transform="translate(${x.toFixed(2)} ${BASELINE})" d="${d}"/>`
  x += advance
  return path
})

mkdirSync(out, { recursive: true })
for (const [name, colour] of Object.entries(COLOURS)) {
  const card = readFileSync(new URL(`winc-${name}.svg`, source), 'utf8')
  const label = `<g fill="${colour}">${paths.join('')}</g>`
  writeFileSync(`${out}/winc-${name}.svg`, card.replace('<!--stars-->', label))
}
console.log(`${repo} ${count}`)
