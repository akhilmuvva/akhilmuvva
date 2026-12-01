// Writes src/data/contributions.json from GitHub's contribution calendar (the same numbers as the graph
// on the profile). Runs in the deploy workflow before the build, where GITHUB_TOKEN is available, so the
// site ships with the calendar already inside it and does not depend on a visitor's browser reaching an API.
// If the request fails, the existing file is kept and the deploy still goes ahead.
import { writeFileSync } from 'node:fs'

const LOGIN = 'akhilmuvva'
const OUT = new URL('../src/data/contributions.json', import.meta.url)
const token = process.env.GITHUB_TOKEN

if (!token) {
  console.log('No GITHUB_TOKEN set; keeping the existing contributions file.')
  process.exit(0)
}

const query = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`

try {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'akhilmuvva-portfolio',
    },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors[0].message)

  const cal = json.data.user.contributionsCollection.contributionCalendar
  const days = cal.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount }))
  if (!days.length) throw new Error('calendar came back empty')

  writeFileSync(
    OUT,
    JSON.stringify({ fetchedAt: new Date().toISOString(), login: LOGIN, total: cal.totalContributions, days }) + '\n',
  )
  console.log(`Wrote ${days.length} days, ${cal.totalContributions} contributions.`)
} catch (err) {
  console.warn(`Could not refresh contributions (${err.message}). Keeping the existing file.`)
}
