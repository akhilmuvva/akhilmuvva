<script setup>
// A stack of full-screen pages. The top page turns when the reader asks for the next one: a soft diagonal wipe
// sweeps in from the bottom-left corner and reveals the page beneath. The turn is driven by a button, the wheel,
// keys or a swipe on the stack itself, not by window scroll.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ count: { type: Number, required: true } })

const root = ref(null)
const index = ref(0) // the page on top
const busy = ref(false)
const isLast = computed(() => index.value >= props.count - 1)

const TURN_MS = 1400 // how long one wipe takes
const COOLDOWN_MS = 700 // ignore wheel momentum right after a turn
const EDGE = 8 // width of the soft edge of the wipe, in percent

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 900px)')

let pages = []
let frame = 0
let lastEnd = 0
let touchY = null

const clamp01 = (x) => Math.min(1, Math.max(0, x))
const ease = (t) => t * t * (3 - 2 * t) // smooth start and finish

// p runs 0 to 1. The page is fully shown at 0 and fully gone at 1. The wipe runs from the bottom-left
// corner toward the top-right, so the soft edge moves across the page as a diagonal line.
function setWipe(el, p) {
  const burn = el.querySelector('.burn')
  const a = -EDGE + clamp01(p) * (100 + EDGE * 2) // where the soft edge sits, in percent of the diagonal
  const mask = `linear-gradient(to top right, transparent ${a}%, #000 ${a + EDGE}%)`
  burn.style.maskImage = mask
  burn.style.webkitMaskImage = mask
}

function clearWipe(el) {
  const burn = el.querySelector('.burn')
  burn.style.maskImage = ''
  burn.style.webkitMaskImage = ''
}

function turn() {
  if (busy.value || isLast.value || narrow.matches) return
  const i = index.value
  const el = pages[i]
  if (!el) return
  busy.value = true
  const instant = reduce.matches
  if (!instant) setWipe(el, 0)
  const start = performance.now()
  const step = () => {
    // Read the clock here rather than trusting the frame timestamp, which can be a little earlier than the start
    const now = performance.now()
    const t = instant ? 1 : clamp01((now - start) / TURN_MS)
    if (!instant) setWipe(el, ease(t))
    if (t < 1) {
      frame = requestAnimationFrame(step)
      return
    }
    clearWipe(el)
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

onMounted(() => {
  pages = Array.from(root.value.querySelectorAll(':scope > .page'))
  pages.forEach((el, i) => {
    el.style.zIndex = String(pages.length - i)
  })
  root.value.style.setProperty('--wrinkle', `url(${makeWrinkles()})`)
  window.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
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
    <slot />

    <button v-if="!isLast" class="turn mono" :disabled="busy" @click="turn">Next page</button>
  </div>
</template>

<style>
/* Global on purpose: the wipe is applied in script, so the page styles stay in one place */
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
.turn {
  position: absolute; left: 50%; bottom: clamp(18px, 3vh, 32px); transform: translateX(-50%); z-index: 999;
  min-height: 40px; padding: 0 20px; border-radius: 999px;
  background: rgba(251, 244, 228, .88); color: var(--burgundy);
  box-shadow: inset 0 0 0 1px var(--burgundy); font-size: 12px; letter-spacing: .04em;
  backdrop-filter: blur(6px); transition: background .4s, color .4s;
}
.turn:hover, .turn:focus-visible { background: var(--burgundy); color: var(--paper-hi); }
.turn:disabled { opacity: .5; }

/* Narrow screens: the pages flow one after another, without the wipe */
@media (max-width: 900px) {
  .burn-stack { height: auto; overflow: visible; }
  .page { position: relative; inset: auto; height: auto; min-height: 100svh; overflow: visible; }
  .page.gone { display: block; }
  .burn { height: auto; min-height: 100svh; mask-image: none !important; -webkit-mask-image: none !important; }
  .turn { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .burn { mask-image: none !important; -webkit-mask-image: none !important; }
}
</style>
