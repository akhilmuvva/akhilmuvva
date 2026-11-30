<script setup>
// Stacked full-screen pages. Each page burns away, with a flame edge, as the page after it rises.
// Pages are sticky and the later ones sit underneath, so the burn shows the next page through the holes.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ count: { type: Number, required: true } })

const root = ref(null)
const W = ref(1440)
const H = ref(900)
const burning = computed(() => Math.max(0, props.count - 1))

const EDGE = 0.024 // width of the flame band, in noise units (thin, so it reads as a glowing edge)
const SLOPE = 30 // how sharp the burn edge is
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

let pages = []
let frame = 0

function setAttr(id, slope, intercept) {
  const el = document.getElementById(id)
  if (!el) return
  el.setAttribute('slope', slope.toFixed(2))
  el.setAttribute('intercept', intercept.toFixed(3))
}

// Progress 0 to 1: how far the page after page i has risen over it
function update() {
  frame = 0
  const vh = innerHeight
  for (let i = 0; i < pages.length - 1; i++) {
    const top = pages[i + 1].getBoundingClientRect().top
    const p = Math.min(1, Math.max(0, 1 - top / vh))
    // The burn itself: visible where noise is above p
    setAttr(`bfa-${i}`, SLOPE, 0.5 - SLOPE * p)
    // The flame: glowing where noise sits just below p, inside the burned area
    setAttr(`ffa-${i}`, SLOPE, 0.5 - SLOPE * (p - EDGE))
    setAttr(`ffb-${i}`, -SLOPE, 0.5 + SLOPE * p)
  }
}

function onScroll() {
  if (!frame) frame = requestAnimationFrame(update)
}

function layout() {
  W.value = Math.ceil(innerWidth)
  H.value = Math.ceil(innerHeight)
  update()
}

function setup() {
  pages = Array.from(root.value.querySelectorAll(':scope > .page'))
  pages.forEach((el, i) => {
    el.style.zIndex = String(pages.length - i)
    if (i === pages.length - 1 || reduce) return
    const burn = el.querySelector('.burn')
    burn.style.mask = `url(#burn-${i})`
    burn.style.webkitMask = `url(#burn-${i})`
    const flame = document.createElement('div')
    flame.className = 'flame'
    flame.style.mask = `url(#flame-${i})`
    flame.style.webkitMask = `url(#flame-${i})`
    el.appendChild(flame)
  })
  update()
}

function onResize() {
  layout()
}

onMounted(() => {
  layout()
  setup()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  cancelAnimationFrame(frame)
})
</script>

<template>
  <div ref="root" class="burn-stack">
    <svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
      <g v-for="(_, i) in burning" :key="i">
        <!-- Burn: alpha is high where the noise is above the burn line -->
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

        <!-- Flame: the band of noise just behind the burn line -->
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
  </div>
</template>

<style>
/* Global on purpose: the flame element is created in script, so scoped styles would not reach it */
.defs { position: absolute; width: 0; height: 0; overflow: hidden; }
.burn-stack { position: relative; }
.page { position: sticky; top: 0; height: 100svh; overflow: hidden; }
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
/* Narrow screens: the pages flow normally, without the burn */
@media (max-width: 900px) {
  .page { position: relative; height: auto; overflow: visible; }
  .burn { height: auto; min-height: 100svh; mask: none !important; -webkit-mask: none !important; }
  .flame { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .burn { mask: none !important; -webkit-mask: none !important; }
  .flame { display: none; }
}
</style>
