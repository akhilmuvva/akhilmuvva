<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import Swiper from 'swiper'
import { Keyboard, Navigation } from 'swiper/modules'
import 'swiper/css'
import { rise } from '../motion/wipe.js'

const props = defineProps({ projects: Array, index: Number, open: Boolean, reduce: Boolean })
const emit = defineEmits(['close', 'go'])

const p = computed(() => props.projects[props.index])
const total = computed(() => props.projects.length)
const next = computed(() => (props.index + 1) % total.value)
const pad = (n) => String(n).padStart(2, '0')

const scroller = ref(null)
const strip = ref(null)
const prevBtn = ref(null)
const nextBtn = ref(null)
let swiper = null

async function enter() {
  await nextTick()
  if (scroller.value) scroller.value.scrollTop = 0
  swiper?.destroy(true, true)
  swiper = new Swiper(strip.value, {
    modules: [Keyboard, Navigation],
    slidesPerView: 'auto',
    spaceBetween: 16,
    grabCursor: true,
    keyboard: { enabled: true },
    navigation: { prevEl: prevBtn.value, nextEl: nextBtn.value },
  })
  if (!props.reduce) rise(scroller.value.querySelectorAll('.mask > span'), 150)
}

watch(() => [props.open, props.index], ([o]) => o && enter())
onBeforeUnmount(() => swiper?.destroy(true, true))
</script>

<template>
  <section ref="scroller" class="view" :class="{ open }" :aria-hidden="!open" aria-label="Project">
    <header class="bar">
      <button class="link" @click="emit('close')">Back to projects</button>
      <span class="num">{{ pad(index + 1) }} / {{ pad(total) }}</span>
    </header>

    <article v-if="p" class="wrap">
      <h1 class="title display"><span class="mask"><span>{{ p.name }}</span></span></h1>
      <p class="summary"><span class="mask"><span>{{ p.summary }}</span></span></p>

      <dl class="meta">
        <div><dt>Role</dt><dd>{{ p.role }}</dd></div>
        <div><dt>Year</dt><dd class="num">{{ p.year }}</dd></div>
        <div><dt>Stack</dt><dd>{{ p.stack.join(', ') }}</dd></div>
        <div>
          <dt>Links</dt>
          <dd class="links"><a v-for="l in p.links" :key="l.u" class="link" :href="l.u" target="_blank" rel="noopener">{{ l.t }}</a></dd>
        </div>
      </dl>

      <section class="brief" aria-label="Project brief">
        <div>
          <h2>The problem</h2>
          <p>{{ p.brief.problem }}</p>
        </div>
        <div>
          <h2>What makes it different</h2>
          <p>{{ p.brief.unique }}</p>
        </div>
      </section>
      <div class="overview">
        <h2>Overview</h2>
        <div><p v-for="t in p.body" :key="t">{{ t }}</p></div>
      </div>

      <div class="frames">
        <div class="frames-head">
          <h2>In numbers</h2>
          <div class="arrows">
            <button ref="prevBtn" aria-label="Previous">Prev</button>
            <button ref="nextBtn" aria-label="Next">Next</button>
          </div>
        </div>
        <div ref="strip" class="swiper">
          <div class="swiper-wrapper">
            <div v-for="f in p.facts" :key="f.v + f.k" class="swiper-slide frame">
              <strong>{{ f.v }}</strong>
              <span>{{ f.k }}</span>
            </div>
          </div>
        </div>
      </div>

      <button class="next" @click="emit('go', next)">
        <span class="num">Next, {{ pad(next + 1) }}</span>
        <span class="next-name">{{ projects[next].name }}</span>
      </button>
    </article>
  </section>
</template>

<style scoped>
.view {
  position: fixed;
  inset: 0;
  z-index: 20;
  background: var(--paper);
  overflow-y: auto;
  visibility: hidden;
}
.view.open { visibility: visible; }

.bar {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px var(--gutter);
  background: var(--paper);
  border-bottom: 1px solid var(--line);
  font-size: 15px;
}
.bar .num { color: var(--mute); font-size: 13px; }

.wrap { padding: clamp(40px, 7vw, 96px) var(--gutter) 0; max-width: 1440px; margin: 0 auto; }
.mask { display: block; overflow: hidden; padding-bottom: 0.06em; }
.mask > span { display: block; }
.title { font-size: clamp(64px, 12vw, 190px); font-weight: 300; letter-spacing: -0.02em; line-height: 0.9; }
.summary { margin-top: 28px; font-family: var(--display); font-style: italic; font-size: clamp(24px, 2.8vw, 38px); line-height: 1.15; max-width: 26ch; color: var(--ink-soft); }

.meta {
  margin: clamp(48px, 7vw, 96px) 0 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  border-top: 1px solid var(--burgundy);
}
.meta div { padding: 16px 24px 0 0; }
.meta dt { font-size: 13px; color: var(--mute); }
.meta dd { margin: 6px 0 0; font-size: 15px; }
.links { display: flex; flex-direction: column; align-items: flex-start; }
.links .link { padding: 2px 0; }
.links .link::after { bottom: 0; }

.overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 24px;
  margin-top: clamp(64px, 9vw, 140px);
}
.overview h2, .frames h2 { font-family: var(--mono); font-style: normal; font-size: 12px; font-weight: 400; color: var(--mute); }
.overview p { font-size: clamp(18px, 1.5vw, 21px); line-height: 1.5; max-width: 60ch; }
.overview p + p { margin-top: 1em; }

.frames { margin-top: clamp(64px, 9vw, 140px); }
.frames-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.arrows { display: flex; gap: 8px; }
.arrows button { min-height: 44px; padding: 0 18px; border: 1px solid var(--ink); border-radius: 999px; font-size: 14px; transition: background 0.3s, color 0.3s; }
.arrows button:hover { background: var(--ink); color: var(--paper-hi); }
.arrows button:global(.swiper-button-disabled) { opacity: 0.3; pointer-events: none; }
.swiper { overflow: hidden; }
.frame {
  width: min(340px, 78vw);
  height: auto;
  aspect-ratio: 4 / 3;
  background: var(--paper-hi);
  color: var(--ink);
  box-shadow: inset 0 0 0 1px var(--line);
  border-radius: 6px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.frame strong { font-family: var(--display); font-style: italic; font-size: clamp(44px, 4.6vw, 68px); font-weight: 500; line-height: 0.95; color: var(--burgundy); }
.frame span { font-size: 15px; color: var(--ink-soft); max-width: 24ch; }

.next {
  display: block;
  width: 100%;
  text-align: left;
  margin-top: clamp(80px, 10vw, 160px);
  padding: 28px 0 clamp(40px, 6vw, 80px);
  border-top: 1px solid var(--burgundy);
}
.next .num { font-size: 13px; color: var(--mute); }
.next-name {
  display: block;
  margin-top: 8px;
  font-family: var(--display);
  font-style: italic;
  font-size: clamp(56px, 11vw, 170px);
  font-weight: 300;
  letter-spacing: -0.02em;
  line-height: 0.9;
  transition: color 0.4s, transform 0.7s var(--ease-out);
}
.next:hover .next-name { color: var(--burgundy); transform: translateX(16px); }

@media (max-width: 760px) {
  .meta { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 20px; }
  .overview { grid-template-columns: minmax(0, 1fr); }
}
.brief { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px clamp(32px, 6vw, 96px); margin-top: clamp(40px, 7vh, 72px); padding-top: 32px; border-top: 1px solid var(--burgundy); }
.brief h2 { font-family: var(--mono); font-style: normal; font-size: 12px; font-weight: 400; color: var(--mute); margin-bottom: 12px; }
.brief p { font-family: var(--display); font-style: italic; font-size: clamp(24px, 2.2vw, 32px); line-height: 1.2; color: var(--ink); max-width: 30ch; }
@media (max-width: 760px) { .brief { grid-template-columns: minmax(0, 1fr); } }
</style>
