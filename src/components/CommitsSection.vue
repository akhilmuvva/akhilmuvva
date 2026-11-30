<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const GITHUB = 'https://github.com/akhilmuvva'
// Primary: the full-year contribution calendar, the same numbers as GitHub's own graph
const CALENDAR = 'https://github-contributions-api.jogruber.de/v4/akhilmuvva?y=last'
// Secondary: GitHub's public REST events, used when the calendar service is down. Covers about 90 days.
const EVENTS = 'https://api.github.com/users/akhilmuvva/events/public?per_page=100'
const REFRESH_MS = 15 * 60 * 1000

// Bronze ramp, from an empty day to the busiest one. Nothing darker than burgundy.
const RAMP = ['#e7dfcd', '#d9c59b', '#c2a46a', '#9a7a3c', '#6b1f2a']

const days = ref([])
const total = ref(0)
const period = ref('in the last year')
const source = ref('')
const updated = ref('')
const state = ref('loading') // loading | ready | fallback
let timer = 0

const levelOf = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4)

async function fromCalendar() {
  const r = await fetch(CALENDAR)
  if (!r.ok) throw new Error(String(r.status))
  const data = await r.json()
  const list = data.contributions ?? []
  if (!list.length) throw new Error('empty')
  return {
    days: list,
    total: data.total?.lastYear ?? list.reduce((n, d) => n + d.count, 0),
    period: 'in the last year',
    source: 'GitHub contribution calendar',
  }
}

async function fromEvents() {
  const r = await fetch(EVENTS, { headers: { Accept: 'application/vnd.github+json' } })
  if (!r.ok) throw new Error(String(r.status))
  const events = await r.json()
  const counts = new Map()
  for (const e of events) {
    if (e.type !== 'PushEvent') continue
    const key = e.created_at.slice(0, 10)
    counts.set(key, (counts.get(key) ?? 0) + (e.payload?.size ?? e.payload?.commits?.length ?? 0))
  }
  // Build 91 consecutive UTC days, ending today
  const now = new Date()
  const list = []
  for (let i = 90; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i))
    const date = d.toISOString().slice(0, 10)
    const count = counts.get(date) ?? 0
    list.push({ date, count, level: levelOf(count) })
  }
  return {
    days: list,
    total: list.reduce((n, d) => n + d.count, 0),
    period: 'in the last 90 days',
    source: 'GitHub public activity',
  }
}

async function load() {
  let result = null
  for (const pull of [fromCalendar, fromEvents]) {
    try {
      result = await pull()
      break
    } catch {
      // try the next source
    }
  }
  if (result) {
    days.value = result.days
    total.value = result.total
    period.value = result.period
    source.value = result.source
    updated.value = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'
    state.value = 'ready'
  } else if (state.value !== 'ready') {
    // Keep the last good data on a failed refresh. Only show the fallback when nothing has loaded yet.
    state.value = 'fallback'
  }
}

onMounted(() => {
  load()
  timer = setInterval(load, REFRESH_MS)
})
onBeforeUnmount(() => clearInterval(timer))

// Columns of seven days, Sunday at the top, padded so the first day lands on its weekday
const weeks = computed(() => {
  const list = days.value
  if (!list.length) return []
  const lead = new Date(`${list[0].date}T00:00:00Z`).getUTCDay()
  const cells = [...Array(lead).fill(null), ...list]
  const cols = []
  for (let i = 0; i < cells.length; i += 7) cols.push(cells.slice(i, i + 7))
  return cols
})

const fmtDate = (s) => new Date(`${s}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
</script>

<template>
  <section id="commits" class="commits" aria-label="GitHub commits">
    <header class="head">
      <h2 class="title">Commits</h2>
      <p class="lede">Every day of building over the last year, straight from GitHub.</p>
    </header>

    <div v-if="state === 'ready'" class="board">
      <p class="total mono">
        <span class="num">{{ total.toLocaleString('en-US') }}</span> contributions {{ period }}
        <span class="live"><span class="dot" aria-hidden="true" /> live from {{ source }}, updated {{ updated }}</span>
      </p>
      <div class="grid" role="img" aria-label="Contribution calendar">
        <div v-for="(col, w) in weeks" :key="w" class="col">
          <span
            v-for="(d, i) in col"
            :key="i"
            class="cell"
            :style="{ background: d ? RAMP[d.level] : 'transparent' }"
            :title="d ? `${d.count} contribution${d.count === 1 ? '' : 's'} on ${fmtDate(d.date)}` : ''"
          />
        </div>
      </div>
      <div class="legend mono">
        <span>less</span>
        <span v-for="(c, i) in RAMP" :key="i" class="swatch" :style="{ background: c }" />
        <span>more</span>
      </div>
    </div>

    <p v-else-if="state === 'loading'" class="status mono">Loading the calendar</p>
    <p v-else class="status">
      The live calendar could not load here. <a class="link" :href="GITHUB" target="_blank" rel="noopener">See every commit on GitHub</a>.
    </p>
  </section>
</template>

<style scoped>
.commits { max-width: 1200px; margin: 0 auto; padding: clamp(40px, 6vh, 64px) var(--gutter) clamp(96px, 14vh, 150px); }
.title { font-size: clamp(56px, 7.5vw, 124px); font-weight: 300; }
.lede { margin-top: 18px; font-size: clamp(18px, 1.6vw, 22px); color: var(--ink-soft); }

.board { margin-top: clamp(40px, 6vh, 64px); padding: clamp(20px, 3vw, 36px); background: var(--paper-hi); box-shadow: inset 0 0 0 1px var(--line); border-radius: 4px; }
.total { font-size: 13px; color: var(--ink-soft); display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 16px; }
.total .num { font-family: var(--display); font-style: italic; font-size: 30px; color: var(--burgundy); margin-right: 6px; }
.live { display: inline-flex; align-items: center; gap: 8px; color: var(--mute); }
.dot { width: 7px; height: 7px; border-radius: 50%; background: var(--burgundy); animation: ping 2.2s infinite; }
@keyframes ping { 0% { box-shadow: 0 0 0 0 rgba(107, 31, 42, .5); } 70%, 100% { box-shadow: 0 0 0 9px rgba(107, 31, 42, 0); } }
.grid { display: flex; gap: 4px; margin-top: 24px; overflow-x: auto; padding-bottom: 6px; }
.col { display: grid; grid-template-rows: repeat(7, 1fr); gap: 4px; flex: 0 0 auto; }
.cell { display: block; width: clamp(9px, 1.1vw, 14px); aspect-ratio: 1; border-radius: 2px; }
.legend { display: flex; align-items: center; gap: 6px; justify-content: flex-end; margin-top: 16px; font-size: 12px; }
.swatch { display: inline-block; width: 12px; height: 12px; border-radius: 2px; }

.status { margin-top: 40px; font-size: 16px; color: var(--ink-soft); }
.status .link { color: var(--burgundy); }
@media (prefers-reduced-motion: reduce) { .dot { animation: none; } }
</style>
