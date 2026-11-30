<script setup>
// A torn edge between two sheets of paper. The strip is filled with the colour of the sheet
// below it, and its top edge is a ragged tear with a white fibre line and a soft shadow.
import { computed } from 'vue'

const props = defineProps({
  fill: { type: String, default: 'var(--paper)' },
  seed: { type: Number, default: 1 },
  height: { type: Number, default: 64 },
})

const W = 1440
const H = 64

// A seeded random walk, so each tear is different but the same on every load
function tearPoints(seed) {
  let s = (seed * 9973 + 12345) % 2147483647
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  const pts = []
  let y = H * 0.45
  for (let x = 0; x <= W + 8; x += 8) {
    y += (rand() - 0.5) * 7
    // occasional deeper bite out of the paper
    if (rand() > 0.985) y += (rand() - 0.5) * 22
    y = Math.min(H * 0.82, Math.max(H * 0.12, y))
    pts.push([x, y])
  }
  return pts
}

const points = computed(() => tearPoints(props.seed))
const line = computed(() => points.value.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`).join(' '))
const sheet = computed(() => `${line.value} L${W + 8} ${H} L0 ${H} Z`)
</script>

<template>
  <div class="tear" aria-hidden="true" :style="{ height: `${height}px` }">
    <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none">
      <path :d="sheet" :style="{ fill }" class="sheet" />
      <path :d="line" class="fibre" />
      <path :d="line" class="edge" />
    </svg>
  </div>
</template>

<style scoped>
.tear { position: relative; width: 100%; margin: 0; pointer-events: none; overflow: visible; }
svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }
.sheet { filter: drop-shadow(0 -2px 3px rgba(58, 24, 32, .14)); }
.fibre { fill: none; stroke: var(--paper-hi); stroke-width: 2.2; opacity: .7; transform: translateY(1.2px); vector-effect: non-scaling-stroke; }
.edge { fill: none; stroke: rgba(58, 24, 32, .32); stroke-width: 1.1; vector-effect: non-scaling-stroke; }
</style>
