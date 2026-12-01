<script setup>
// A stack of full-screen pages. The top page turns when the reader asks for the next one: a fire catches
// in the bottom-left corner and spreads across the page, leaving a charred, flickering edge. The turn is
// driven by a button, the wheel, keys or a swipe on the stack itself, not by window scroll.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ count: { type: Number, required: true } })

const root = ref(null)
const W = ref(1440)
const H = ref(900)
const D = computed(() => Math.hypot(W.value, H.value)) // corner to far corner: the fire must cover this
const index = ref(0) // the page on top
const busy = ref(false)
const isLast = computed(() => index.value >= props.count - 1)

const TURN_MS = 2200 // how long one burn takes, ignition to ash
const COOLDOWN_MS = 700 // ignore wheel momentum right after a turn
const PAD = 300 // filters and masks run past the page so the warped edge never hits a boundary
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

// p runs 0 to 1. The fire starts at the bottom-left corner, so the burn front is a ring that grows
// outward from there. Distances are fractions of D, the corner-to-corner length.
function setPhase(i, raw) {
  const p = Number.isFinite(raw) ? clamp01(raw) : 0
  const front = p * 1.04 // how far the fire has reached, as a share of D
  const hole = p > 0 ? 0 : 1 // before ignition the page is whole
  // The flame and char fade in at ignition and out at the end
  const fade = Math.min(1, p * 8, (1 - p) * 8)
  // Mask: the page is gone inside the front and fades back in just past it (the edge of the burn)
  setStops(`mg-${i}`, [[0, hole], [front, hole], [front + 0.025, 1], [1, 1]])
  // Smoke: a grey-brown haze that starts at the burn line and thins out well past the flame
  setStops(`sg-${i}`, [
    [0, 0],
    [front - 0.004, 0],
    [front + 0.01, 0.42 * fade],
    [front + 0.05, 0.3 * fade],
    [front + 0.09, 0.14 * fade],
    [front + 0.13, 0],
  ])
  // Flame: white-hot at the burn line, then orange, then a charred band, then nothing
  setStops(`fg-${i}`, [
    [0, 0],
    [front - 0.003, 0],
    [front, fade],
    [front + 0.012, 0.95 * fade],
    [front + 0.03, 0.75 * fade],
    [front + 0.055, 0.5 * fade],
    [front + 0.09, 0],
  ])
}

// The mask and the flame filter are attached only to the page that is burning. Resting pages carry no
// filters, so the costly SVG noise is computed for one page at a time.
function attachFire(el, i) {
  const burn = el.querySelector('.burn')
  burn.style.mask = `url(#burn-${i})`
  burn.style.webkitMask = `url(#burn-${i})`
  const fx = document.createElementNS(NS, 'svg')
  fx.setAttribute('class', 'flame-fx')
  fx.setAttribute('aria-hidden', 'true')
  fx.setAttribute('focusable', 'false')
  // Smoke first, so the flame sits on top of it
  const smoke = document.createElementNS(NS, 'rect')
  smoke.setAttribute('fill', `url(#sg-${i})`)
  smoke.setAttribute('filter', `url(#sm-${i})`)
  fx.appendChild(smoke)
  const rect = document.createElementNS(NS, 'rect')
  rect.setAttribute('fill', `url(#fg-${i})`)
  rect.setAttribute('filter', `url(#ff-${i})`)
  fx.appendChild(rect)
  el.appendChild(fx)
  sizeFlames()
}

function detachFire(el) {
  const burn = el.querySelector('.burn')
  burn.style.mask = ''
  burn.style.webkitMask = ''
  el.querySelectorAll('.flame-fx').forEach((fx) => fx.remove())
}

function turn() {
  if (busy.value || isLast.value) return
  const i = index.value
  const el = pages[i]
  if (!el) return
  busy.value = true
  const instant = reduce.matches
  setPhase(i, 0)
  if (!instant) attachFire(el, i)
  const start = performance.now()
  const step = () => {
    // Read the clock here rather than trusting the frame timestamp, which can be a little earlier than the start
    const now = performance.now()
    const t = instant ? 1 : clamp01((now - start) / TURN_MS)
    // Slow ignition, then the fire spreads faster as it takes hold
    setPhase(i, instant ? 1 : Math.pow(t, 1.5))
    if (t < 1) {
      frame = requestAnimationFrame(step)
      return
    }
    detachFire(el)
    el.classList.add('gone')
    index.value = i + 1
    busy.value = false
    lastEnd = performance.now()
  }
  frame = requestAnimationFrame(step)
}

// Jump straight to the page that holds element `id` (used by the nav). Pages before it are cleared;
// the target and the pages after it are restored unburnt, so the stack can be reached again from any page.
function jumpTo(id) {
  if (busy.value) return false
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
  if (dy <= 40) return
  // On phones a page scrolls on its own: a swipe turns it only once the reader is at its end
  if (narrow.matches && !atPageEnd()) return
  turn()
}
function atPageEnd() {
  const burn = pages[index.value]?.querySelector('.burn')
  return !burn || burn.scrollTop + burn.clientHeight >= burn.scrollHeight - 4
}

// Keeps the flame layers the size of the viewport
function sizeFlames() {
  root.value?.querySelectorAll('.flame-fx').forEach((fx) => {
    fx.setAttribute('viewBox', `0 0 ${W.value} ${H.value}`)
    // Every layer in the fire (smoke, then flame) covers the whole viewport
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
  sizeFlames()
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
        <!-- Burn mask: the fire ignites at the bottom-left corner. The gradient sets where the page is gone;
             the two filters warp that edge into a rough, uneven char line -->
        <radialGradient :id="`mg-${i}`" gradientUnits="userSpaceOnUse" cx="0" :cy="H" :r="D" fx="0" :fy="H">
          <stop offset="0" stop-color="#000" stop-opacity="1" />
          <stop offset="0" stop-color="#000" stop-opacity="1" />
          <stop offset="0.025" stop-color="#000" stop-opacity="1" />
          <stop offset="1" stop-color="#000" stop-opacity="1" />
        </radialGradient>
        <filter :id="`bf-${i}`" filterUnits="userSpaceOnUse" :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" :seed="i * 7 + 3" result="big" />
          <feDisplacementMap in="SourceGraphic" in2="big" scale="220" xChannelSelector="R" yChannelSelector="G" result="warp" />
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" :seed="i * 7 + 4" result="fine" />
          <feDisplacementMap in="warp" in2="fine" scale="54" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <mask :id="`burn-${i}`" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" style="mask-type: alpha">
          <rect :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" :fill="`url(#mg-${i})`" :filter="`url(#bf-${i})`" />
        </mask>

        <!-- Flame: a hot line at the burn edge, orange flame above it, then charred paper. The edge warp is the
             same as the burn mask, so the flame sits exactly on the burn line. A second, animated warp makes
             the flame lick upward in tongues, and a soft halo adds the glow -->
        <!-- Smoke: a wide, thin haze that rises from the burn line, wisps and fades -->
        <radialGradient :id="`sg-${i}`" gradientUnits="userSpaceOnUse" cx="0" :cy="H" :r="D" fx="0" :fy="H">
          <stop offset="0" stop-color="#5e4f44" stop-opacity="0" />
          <stop offset="0" stop-color="#5e4f44" stop-opacity="0" />
          <stop offset="0.01" stop-color="#5e4f44" stop-opacity="0.42" />
          <stop offset="0.05" stop-color="#7d6d60" stop-opacity="0.3" />
          <stop offset="0.09" stop-color="#a89a8a" stop-opacity="0.14" />
          <stop offset="0.13" stop-color="#c9bdac" stop-opacity="0" />
        </radialGradient>
        <filter :id="`sm-${i}`" filterUnits="userSpaceOnUse" :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves="3" :seed="i * 13 + 7" result="wisp" color-interpolation-filters="sRGB">
            <animate attributeName="baseFrequency" dur="6s" values="0.004 0.012;0.0055 0.015;0.004 0.012" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="wisp" scale="150" xChannelSelector="R" yChannelSelector="G" result="drift" color-interpolation-filters="sRGB" />
          <feGaussianBlur in="drift" stdDeviation="10" result="soft" color-interpolation-filters="sRGB" />
          <feOffset in="soft" dx="0" dy="-24" result="rise" color-interpolation-filters="sRGB" />
        </filter>
        <radialGradient :id="`fg-${i}`" gradientUnits="userSpaceOnUse" cx="0" :cy="H" :r="D" fx="0" :fy="H">
          <stop offset="0" stop-color="#ffd27a" stop-opacity="0" />
          <stop offset="0" stop-color="#ffd27a" stop-opacity="0" />
          <stop offset="0" stop-color="#ffd27a" stop-opacity="1" />
          <stop offset="0.012" stop-color="#ffb347" stop-opacity="0.95" />
          <stop offset="0.03" stop-color="#e9612b" stop-opacity="0.75" />
          <stop offset="0.055" stop-color="#5a1a10" stop-opacity="0.5" />
          <stop offset="0.09" stop-color="#2a0d08" stop-opacity="0" />
        </radialGradient>
        <filter :id="`ff-${i}`" filterUnits="userSpaceOnUse" :x="-PAD" :y="-PAD" :width="W + PAD * 2" :height="H + PAD * 2" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="2" :seed="i * 7 + 3" result="big" />
          <feDisplacementMap in="SourceGraphic" in2="big" scale="220" xChannelSelector="R" yChannelSelector="G" result="warp" />
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" :seed="i * 7 + 4" result="fine" />
          <feDisplacementMap in="warp" in2="fine" scale="54" xChannelSelector="R" yChannelSelector="G" result="edge" color-interpolation-filters="sRGB" />
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.008" numOctaves="2" :seed="i * 11 + 5" result="lick" color-interpolation-filters="sRGB">
            <animate attributeName="baseFrequency" dur="0.9s" values="0.035 0.008;0.046 0.011;0.03 0.007;0.035 0.008" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="edge" in2="lick" scale="26" xChannelSelector="R" yChannelSelector="G" result="tongue" color-interpolation-filters="sRGB" />
          <feGaussianBlur in="tongue" stdDeviation="7" result="halo" color-interpolation-filters="sRGB" />
          <feMerge>
            <feMergeNode in="halo" />
            <feMergeNode in="tongue" />
          </feMerge>
        </filter>
      </g>
    </svg>

    <slot />

    <button v-if="!isLast" class="turn mono" :disabled="busy" @click="turn">Next page</button>
  </div>
</template>

<style>
/* Global on purpose: the flame layers are created in script, so scoped styles would not reach them */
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
.flame-fx {
  position: absolute; left: 0; top: 0; width: 100%; height: 100%;
  pointer-events: none;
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

/* Phones: every page still burns. Its content scrolls inside the page, and the button sits above the end */
@media (max-width: 900px) {
  .burn { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding-bottom: 96px; }
  .burn::before { position: fixed; }
}
@media (prefers-reduced-motion: reduce) {
  .burn { mask: none !important; -webkit-mask: none !important; }
  .flame-fx { display: none; }
}
</style>
