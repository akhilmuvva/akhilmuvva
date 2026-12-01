<script setup>
// A stack of full-screen pages. The top page turns when the reader asks for the next one: it burns
// away with a flame edge, and the page under it is revealed. The turn is driven by a button, the wheel,
// keys or a swipe on the stack itself, not by window scroll, so it works in any scroll container.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ count: { type: Number, required: true } })

const root = ref(null)
const W = ref(1440)
const H = ref(900)
const index = ref(0) // the page on top
const busy = ref(false)
const isLast = computed(() => index.value >= props.count - 1)

const TURN_MS = 1600 // how long one burn takes
const COOLDOWN_MS = 700 // ignore wheel momentum right after a turn
const EDGE = 0.024 // width of the flame band, in noise units

const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const narrow = matchMedia('(max-width: 900px)')

let pages = []
let frame = 0
let lastEnd = 0
let touchY = null

// p runs 0 to 1: how far the burn has swept across page i
function setPhase(i, p) {
  const set = (id, intercept) => {
    const el = document.getElementById(id)
    if (el) el.setAttribute('intercept', intercept.toFixed(4))
  }
  set(`bfa-${i}`, 0.5 - 30 * p) // burnt where the noise is below p
  set(`ffa-${i}`, 0.5 - 30 * (p - EDGE)) // flame band: just past the burn line
  set(`ffb-${i}`, 0.5 + 30 * p)
}

function turn() {
  if (busy.value || isLast.value || narrow.matches) return
  const i = index.value
  const el = pages[i]
  if (!el) return
  busy.value = true
  const instant = reduce.matches
  const start = performance.now()
  const step = (now) => {
    const t = instant ? 1 : Math.min(1, (now - start) / TURN_MS)
    setPhase(i, t)
    if (t < 1) {
      frame = requestAnimationFrame(step)
      return
    }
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
  if (narrow.matches || busy.value) return false
  const target = pages.indexOf(document.getElementById(id)?.closest('.page'))
  if (target < 0) return false
  pages.forEach((p, i) => {
    if (i < target) {
      p.classList.add('gone')
      return
    }
    p.classList.remove('gone')
    if (i < pages.length - 1) setPhase(i, 0)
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

function layout() {
  W.value = Math.ceil(innerWidth)
  H.value = Math.ceil(innerHeight)
}

onMounted(() => {
  layout()
  pages = Array.from(root.value.querySelectorAll(':scope > .page'))
  pages.forEach((el, i) => {
    el.style.zIndex = String(pages.length - i)
    if (i === pages.length - 1) return
    setPhase(i, 0)
    const burn = el.querySelector('.burn')
    burn.style.mask = `url(#burn-${i})`
    burn.style.webkitMask = `url(#burn-${i})`
    const flame = document.createElement('div')
    flame.className = 'flame'
    flame.style.mask = `url(#flame-${i})`
    flame.style.webkitMask = `url(#flame-${i})`
    el.appendChild(flame)
  })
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
        <!-- Burn: visible where the noise is above the burn line -->
        <filter :id="`bf-${i}`" filterUnits="userSpaceOnUse" x="0" y="0" :width="W" :height="H" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" :seed="i * 7 + 3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="nA" />
          <feComponentTransfer in="nA">
            <feFuncA :id="`bfa-${i}`" type="linear" slope="30" intercept="0.5" />
          </feComponentTransfer>
        </filter>
        <mask :id="`burn-${i}`" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" :width="W" :height="H" style="mask-type: alpha">
          <rect x="0" y="0" :width="W" :height="H" fill="#000" :filter="`url(#bf-${i})`" />
        </mask>

        <!-- Flame: the thin band of noise just behind the burn line -->
        <filter :id="`ff-${i}`" filterUnits="userSpaceOnUse" x="0" y="0" :width="W" :height="H" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" :seed="i * 7 + 3" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="nA" />
          <feComponentTransfer in="nA" result="a1">
            <feFuncA :id="`ffa-${i}`" type="linear" slope="30" intercept="0.5" />
          </feComponentTransfer>
          <feComponentTransfer in="nA" result="a2">
            <feFuncA :id="`ffb-${i}`" type="linear" slope="-30" intercept="0.5" />
          </feComponentTransfer>
          <feComposite in="a1" in2="a2" operator="in" />
        </filter>
        <mask :id="`flame-${i}`" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" :width="W" :height="H" style="mask-type: alpha">
          <rect x="0" y="0" :width="W" :height="H" fill="#000" :filter="`url(#ff-${i})`" />
        </mask>
      </g>
    </svg>

    <slot />

    <button v-if="!isLast" class="turn mono" :disabled="busy" @click="turn">Next page</button>
  </div>
</template>

<style>
/* Global on purpose: the flame element is created in script, so scoped styles would not reach it */
.defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.burn-stack { position: relative; height: 100svh; overflow: hidden; }
.page { position: absolute; inset: 0; overflow: hidden; }
.page.gone { display: none; }
.burn { position: relative; height: 100%; background: var(--sheet); }
.flame {
  position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(ellipse 60% 70% at 50% 60%, #fff3c4 0%, #ffb347 30%, #e9612b 60%, #7d1f1a 90%, transparent 100%);
  opacity: .95;
  animation: flicker .38s ease-in-out infinite alternate;
  transform-origin: 50% 100%;
}
@keyframes flicker {
  0% { opacity: .9; transform: scaleY(1); }
  100% { opacity: 1; transform: scaleY(1.03); }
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

/* Narrow screens: the pages flow one after another, without the burn */
@media (max-width: 900px) {
  .burn-stack { height: auto; overflow: visible; }
  .page { position: relative; inset: auto; height: auto; min-height: 100svh; overflow: visible; }
  .page.gone { display: block; }
  .burn { height: auto; min-height: 100svh; mask: none !important; -webkit-mask: none !important; }
  .flame, .turn { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .burn { mask: none !important; -webkit-mask: none !important; }
  .flame { display: none; }
}
</style>
