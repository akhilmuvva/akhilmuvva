<script setup>
// A stack of full-screen pages. The top page turns when the reader asks for the next one: water soaks in from
// the bottom-left corner. The paper darkens into a wet stain that spreads across the page, and the page dissolves
// behind it, leaving a rough, uneven edge. The turn is driven by a button, the wheel, keys or a swipe on the
// stack itself, not by window scroll.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ count: { type: Number, required: true } })

const root = ref(null)
const W = ref(1440)
const H = ref(900)
const D = computed(() => Math.hypot(W.value, H.value)) // corner to far corner: the wet front must cover this
const index = ref(0) // the page on top
const busy = ref(false)
const isLast = computed(() => index.value >= props.count - 1)

const TURN_MS = 2600 // how long one drench takes, from the first drop to fully soaked
const COOLDOWN_MS = 700 // ignore wheel momentum right after a turn
const PAD = 300 // filters run past the page so the ragged edge never hits a boundary
const NS = 'http://www.w3.org/2000/svg'

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 900px)')

let pages = []
let frame = 0
let lastEnd = 0
let touchY = null

const clamp01 = (x) => Math.min(1, Math.max(0, x))

// Sets the offset and opacity of each stop in a gradient, in order
function setStops(id, stops) {
  const g = document.getElementById(id)
  if (!g) return
  const els = g.querySelectorAll('stop')
  stops.forEach(([offset, opacity], k) => {
    const s = els[k]
    if (!s) return
    s.setAttribute('offset', clamp01(offset).toFixed(4))
    s.setAttribute('stop-opacity', clamp01(opacity).toFixed(3))
  })
}

// p runs 0 to 1. The wet front is a ring that grows out from the bottom-left corner. Distances are fractions of D.
function setPhase(i, raw) {
  const p = Number.isFinite(raw) ? clamp01(raw) : 0
  const front = p * 1.04
  const hole = p > 0 ? 0 : 1 // before the first drop the page is whole
  const fade = Math.min(1, p * 8, (1 - p) * 8) // the stain comes in at the first drop and dries out at the end
  // Mask: the page is gone inside the front and comes back just past it, so the edge is the wet line
  setStops(`wm-${i}`, [[0, hole], [front, hole], [front + 0.03, 1], [1, 1]])
  // Stain: the paper darkens just past the front, where the water has soaked in, then the colour fades out
  setStops(`ws-${i}`, [
    [0, 0],
    [front - 0.04, 0],
    [front + 0.012, 0.42 * fade],
    [front + 0.05, 0.3 * fade],
    [front + 0.1, 0.12 * fade],
    [front + 0.15, 0],
  ])
}

// The mask and the stain are attached only to the page that is turning. Resting pages carry no filters.
function attachWet(el, i) {
  const burn = el.querySelector('.burn')
  burn.style.mask = `url(#wet-${i})`
  burn.style.webkitMask = `url(#wet-${i})`
  // The stain sits inside the masked page, so it only shows on paper that is still there
  const fx = document.createElementNS(NS, 'svg')
  fx.setAttribute('class', 'wet-fx')
  fx.setAttribute('aria-hidden', 'true')
  fx.setAttribute('focusable', 'false')
  const rect = document.createElementNS(NS, 'rect')
  rect.setAttribute('fill', `url(#ws-${i})`)
  rect.setAttribute('filter', `url(#wf-${i})`)
  fx.appendChild(rect)
  burn.appendChild(fx)
  sizeWet()
}

function detachWet(el) {
  const burn = el.querySelector('.burn')
  burn.style.mask = ''
  burn.style.webkitMask = ''
  el.querySelectorAll('.wet-fx').forEach((fx) => fx.remove())
}

function turn() {
  if (busy.value || isLast.value || narrow.matches) return
  const i = index.value
  const el = pages[i]
  if (!el) return
  busy.value = true
  const instant = reduce.matches
  setPhase(i, 0)
  if (!instant) attachWet(el, i)
  const start = performance.now()
  const step = () => {
    // Read the clock here rather than trusting the frame timestamp, which can be a little earlier than the start
    const now = performance.now()
    const t = instant ? 1 : clamp01((now - start) / TURN_MS)
    // The water is slow to start, then soaks faster
    setPhase(i, instant ? 1 : Math.pow(t, 1.3))
    if (t < 1) {
      frame = requestAnimationFrame(step)
      return
    }
    detachWet(el)
    el.classList.add('gone')
    index.value = i + 1
    busy.value = false
    lastEnd = performance.now()
  }
  frame = requestAnimationFrame(step)
}

// Jump straight to the page that holds element `id` (used by the nav). Pages before it are cleared;
// the target and the pages after it are restored unturned, so the stack can be reached again from any page.
function jumpTo(id) {
  if (narrow.matches || busy.value) return false
  const target = pages.indexOf(document.getElementById(id)?.closest('.page'))
  if (target < 0) return false
  pages.forEach((p, i) => {
    p.classList.toggle('gone', i < target)
  })
  index.value = target
  return true
}
defineExpose({ jumpTo })

function onWheel(e) {
  if (narrow.matches || isLast.value || e.deltaY <= 0) return
  e.preventDefault()
  if (performance.now() - lastEnd < COOLDOWN_MS) return
  turn()
}

function onKey(e) {
  if (narrow.matches || isLast.value) return
  if (!['ArrowDown', 'PageDown', ' '].includes(e.key)) return
  const r = root.value.getBoundingClientRect()
  if (r.bottom < 0 || r.top > innerHeight * 0.6) return
  e.preventDefault()
  turn()
}

function onTouchStart(e) {
  touchY = e.touches[0].clientY
}
function onTouchEnd(e) {
  if (touchY === null) return
  const dy = touchY - e.changedTouches[0].clientY
  touchY = null
  if (dy > 40) turn()
}

// Keeps the stain layer the size of the viewport
function sizeWet() {
  root.value?.querySelectorAll('.wet-fx').forEach((fx) => {
    fx.setAttribute('viewBox', `0 0 ${W.value} ${H.value}`)
    fx.querySelectorAll('rect').forEach((r) => {
      r.setAttribute('x', String(-PAD))
      r.setAttribute('y', String(-PAD))
      r.setAttribute('width', String(W.value + PAD * 2))
      r.setAttribute('height', String(H.value + PAD * 2))
    })
  })
}

// A paper surface: soft, rough folds from smooth repeating noise, shaded like light falling across crumpled
// paper. It only darkens, never brightens, so there are no highlight lines. Drawn once and laid over the pages.
function makeWrinkles(size = 512) {
  let seed = 11
  const rnd = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  // Smooth value noise on a grid of `cells` cells that wraps around, so the tile repeats without a seam
  const layer = (cells, amp) => {
    const grid = Array.from({ length: cells * cells }, rnd)
    const at = (x, y) => grid[((y % cells) + cells) % cells * cells + (((x % cells) + cells) % cells)]
    const f = (u, v) => {
      const x0 = Math.floor(u)
      const y0 = Math.floor(v)
      const fx = u - x0
      const fy = v - y0
      const sx = fx * fx * (3 - 2 * fx)
      const sy = fy * fy * (3 - 2 * fy)
      const a = at(x0, y0)
      const b = at(x0 + 1, y0)
      const c = at(x0, y0 + 1)
      const d = at(x0 + 1, y0 + 1)
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
    }
    return { f, cells, amp }
  }
  const layers = [layer(3, 1), layer(6, 0.5), layer(12, 0.25), layer(24, 0.12)]

  // Height of the paper at each pixel
  const H = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0
      for (const l of layers) h += l.amp * l.f((x / size) * l.cells, (y / size) * l.cells)
      H[y * size + x] = h
    }
  }
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)]

  // Light from the top left: slopes that face away are shaded, and nothing is lifted above white
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const img = g.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = at(x + 1, y) - at(x - 1, y)
      const dy = at(x, y + 1) - at(x, y - 1)
      const shade = -(dx + dy) * 3 + (rnd() - 0.5) * 0.05
      const v = Math.round(255 * Math.min(1, Math.max(0.72, 1 + shade)))
      const i = (y * size + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
  }
  g.putImageData(img, 0, 0)
  return c.toDataURL('image/png')
}

function layout() {
  W.value = Math.ceil(innerWidth)
  H.value = Math.ceil(innerHeight)
  sizeWet()
}

onMounted(() => {
  layout()
  pages = Array.from(root.value.querySelectorAll(':scope > .page'))
  pages.forEach((el, i) => {
    el.style.zIndex = String(pages.length - i)
  })
  root.value.style.setProperty('--wrinkle', `url(${makeWrinkles()})`)
  window.addEventListener('keydown', onKey)
  window.addEventListener('resize', layout)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('resize', layout)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div
    ref="root"
    class="burn-stack"
    @wheel="onWheel"
    @touchstart.passive="onTouchStart"
    @touchend.passive="onTouchEnd"
  >
    <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
      <g v-for="(_, i) in Math.max(0, count - 1)" :key="i">
        <!-- Wet mask: the page is gone inside the front. The filter roughens the front into an uneven edge -->
        <radialGradient :id="`wm-${i}`" gradientUnits="userSpaceOnUse" cx="0" :cy="H" :r="D" fx="0" :fy="H">
          <stop offset="0" stop-color="#000" stop-opacity="1" />
          <stop offset="0" stop-color="#000" stop-opacity="1" />
          <stop offset="0.03" stop-color="#000" stop-opacity="1" />
          <stop offset="1" stop-color="#000" stop-opacity="1" />
        </radialGradient>
        <!-- Stain: a dark sepia band that soaks in just past the wet front, then dries out -->
        <radialGradient :id="`ws-${i}`" gradientUnits="userSpaceOnUse" cx="0" :cy="H" :r="D" fx="0" :fy="H">
          <stop offset="0" stop-color="#8a5a2b" stop-opacity="0" />
          <stop offset="0" stop-color="#8a5a2b" stop-opacity="0" />
          <stop offset="0" stop-color="#8a5a2b" stop-opacity="0" />
          <stop offset="0" stop-color="#8a5a2b" stop-opacity="0" />
          <stop offset="0" stop-color="#8a5a2b" stop-opacity="0" />
          <stop offset="0" stop-color="#8a5a2b" stop-opacity="0" />
        </radialGradient>
        <filter :id="`wf-${i}`" filterUnits="userSpaceOnUse" :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.011" numOctaves="3" :seed="i * 5 + 2" result="big" />
          <feDisplacementMap in="SourceGraphic" in2="big" scale="150" xChannelSelector="R" yChannelSelector="G" result="warp" />
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" :seed="i * 5 + 9" result="fine" />
          <feDisplacementMap in="warp" in2="fine" scale="46" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <mask :id="`wet-${i}`" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" style="mask-type: alpha">
          <rect :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" :fill="`url(#wm-${i})`" :filter="`url(#wf-${i})`" />
        </mask>
      </g>
    </svg>

    <slot />

    <button v-if="!isLast" class="turn mono" :disabled="busy" @click="turn">Next page</button>
  </div>
</template>

<style>
/* Global on purpose: the stain layer is created in script, so scoped styles would not reach it */
.defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.burn-stack { position: relative; height: 100svh; overflow: hidden; }
.page { position: absolute; inset: 0; overflow: hidden; }
.page.gone { display: none; }
.burn { position: relative; height: 100%; background: var(--sheet); }
/* Soft creases over the paper: multiplied in, so the text underneath keeps its colour */
.burn::before {
  content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background-image: var(--wrinkle); background-size: 640px 640px;
  mix-blend-mode: multiply; opacity: .35;
}
/* The wet stain: multiplied onto the paper, so it darkens it the way ink and water do */
.wet-fx {
  position: absolute; left: 0; top: 0; width: 100%; height: 100%;
  pointer-events: none; z-index: 2; mix-blend-mode: multiply;
}
.turn {
  position: absolute; left: 50%; bottom: clamp(18px, 3vh, 32px); transform: translateX(-50%); z-index: 999;
  min-height: 40px; padding: 0 20px; border-radius: 999px;
  background: rgba(251, 244, 228, .88); color: var(--burgundy);
  box-shadow: inset 0 0 0 1px var(--burgundy); font-size: 12px; letter-spacing: .04em;
  backdrop-filter: blur(6px); transition: background .4s, color .4s;
}
.turn:hover, .turn:focus-visible { background: var(--burgundy); color: var(--paper-hi); }
.turn:disabled { opacity: .5; }

/* Narrow screens: the pages flow one after another, without the drench */
@media (max-width: 900px) {
  .burn-stack { height: auto; overflow: visible; }
  .page { position: relative; inset: auto; height: auto; min-height: 100svh; overflow: visible; }
  .page.gone { display: block; }
  .burn { height: auto; min-height: 100svh; mask: none !important; -webkit-mask: none !important; }
  .wet-fx, .turn { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .burn { mask: none !important; -webkit-mask: none !important; }
  .wet-fx { display: none; }
}
</style>
