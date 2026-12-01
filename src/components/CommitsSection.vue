<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import seed from '../data/contributions.json'

const GITHUB = 'https://github.com/akhilmuvva'
// The calendar is written into the site at build time (scripts/fetch-contributions.mjs), so it always shows.
// In the visitor's browser this live copy is tried on top, and it is kept only if it loads.
const LIVE = 'https://github-contributions-api.jogruber.de/v4/akhilmuvva?y=last'
const REFRESH_MS = 60 * 60 * 1000

// Bronze ramp, from an empty day to the busiest one. Nothing darker than burgundy.
const RAMP = ['#e7dfcd', '#d9c59b', '#c2a46a', '#9a7a3c', '#6b1f2a']

const levelOf = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4)

const fmtTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'

const days = ref(seed.days ?? [])
const total = ref(seed.total ?? 0)
const source = ref(seed.fetchedAt ? 'GitHub, read at build' : '')
const updated = ref(seed.fetchedAt ? fmtTime(seed.fetchedAt) : '')
const ready = computed(() => days.value.length > 0)
let timer = 0

async function refreshLive() {
  try {
    const r = await fetch(LIVE)
    if (!r.ok) return
    const data = await r.json()
    const list = data.contributions ?? []
    if (!list.length) return
    days.value = list
    total.value = data.total?.lastYear ?? list.reduce((n, d) => n + d.count, 0)
    source.value = 'live from GitHub'
    updated.value = fmtTime(new Date().toISOString())
  } catch {
    // Blocked or offline: the calendar built into the site stays on screen
  }
}

onMounted(() => {
  refreshLive()
  timer = setInterval(refreshLive, REFRESH_MS)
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

    <div v-if="ready" class="board">
      <p class="total mono">
        <span class="num">{{ total.toLocaleString('en-US') }}</span> contributions in the last year
        <span class="live"><span class="dot" aria-hidden="true" /> {{ source }}<template v-if="updated">, updated {{ updated }}</template></span>
      </p>
      <div class="grid" role="img" aria-label="Contribution calendar">
        <div v-for="(col, w) in weeks" :key="w" class="col">
          <span
            v-for="(d, i) in col"
            :key="i"
            class="cell"
            :style="{ background: d ? RAMP[levelOf(d.count)] : 'transparent' }"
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

    <p v-else class="status">
      The contribution calendar is not in this build yet. <a class="link" :href="GITHUB" target="_blank" rel="noopener">See every commit on GitHub</a>.
    </p>
  </section>
</template>

<style scoped>
.commits { max-width: 1200px; margin: 0 auto; padding: clamp(96px, 14vh, 130px) var(--gutter) clamp(96px, 14vh, 150px); }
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
