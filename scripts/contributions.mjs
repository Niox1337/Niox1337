import { mkdirSync, writeFileSync } from 'node:fs'

const [login, out] = process.argv.slice(2)
const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { contributionCount contributionLevel weekday } } }
    }
  }
}`

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'User-Agent': 'contributions' },
  body: JSON.stringify({ query, variables: { login } })
})
const { data, errors } = await response.json()
if (!data?.user) throw new Error(JSON.stringify(errors ?? response.status))
const { weeks } = data.user.contributionsCollection.contributionCalendar

const LEVELS = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE']
const RADII = [2, 3.6, 4.8, 6, 7.2]
const THEMES = {
  light: ['#ccd3df', '#a9b9ee', '#7f99ec', '#4f72ea', '#2f55e8'],
  dark: ['#333a48', '#3a4a86', '#4a63c4', '#6682ee', '#93abff']
}
const STEP = 15.8
const SWELL = 13
const SECONDS = 4.2
const WIDTH = weeks.length * STEP + 4
const HEIGHT = 7 * STEP + SWELL * 2 + 6

for (const [name, colours] of Object.entries(THEMES)) {
  const columns = weeks.map((week, w) => {
    const beads = week.contributionDays.map((day) => {
      const level = LEVELS.indexOf(day.contributionLevel)
      const y = SWELL + 10 + day.weekday * STEP
      return `<circle cx="${(w * STEP + 10).toFixed(1)}" cy="${y.toFixed(1)}" r="${RADII[level]}" fill="url(#b${level})"/>`
    })
    return `<g style="animation-delay:${((w / weeks.length) * 2 * SECONDS - 3 * SECONDS).toFixed(2)}s">${beads.join('')}</g>`
  })
  const gradients = colours.map(
    (colour, i) =>
      `<radialGradient id="b${i}" cx=".35" cy=".3" r=".75"><stop stop-color="${colour}" stop-opacity="${i ? 0.65 : 1}"/><stop offset=".5" stop-color="${colour}"/></radialGradient>`
  )
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH.toFixed(1)} ${HEIGHT.toFixed(1)}" role="img" aria-label="Contributions over the last year">
<style>g{animation:swell ${SECONDS}s ease-in-out infinite}@keyframes swell{0%,100%{transform:translateY(${SWELL}px)}50%{transform:translateY(-${SWELL}px)}}@media (prefers-reduced-motion:reduce){g{animation:none}}</style>
<defs>${gradients.join('')}</defs>
${columns.join('\n')}
</svg>
`
  mkdirSync(out, { recursive: true })
  writeFileSync(`${out}/contributions-${name}.svg`, svg)
}
