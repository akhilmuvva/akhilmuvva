<script setup>
import { computed, ref } from 'vue'
import portrait from '../assets/hero-headshot.webp'

const props = defineProps({ profile: Object, ready: Boolean })
const parts = computed(() => props.profile.name.split(' '))

// The cut-out figure drifts slightly against the pointer, so it reads as standing in front of the page.
// Off for reduced-motion users.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const offset = ref({ x: 0, y: 0 })
function onMove(e) {
  if (reduceMotion.matches) return
  const r = e.currentTarget.getBoundingClientRect()
  offset.value = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }
}
function onLeave() {
  offset.value = { x: 0, y: 0 }
}
const figureStyle = computed(() => ({
  transform: `translate3d(${offset.value.x * -26}px, ${offset.value.y * -16}px, 0)`,
}))
</script>

<template>
  <section class="hero" aria-label="Introduction" @pointermove="onMove" @pointerleave="onLeave">
    <div class="inner" :class="{ on: ready }">
      <div class="intro">
        <p class="status"><span class="pulse" aria-hidden="true" />{{ profile.status }}</p>
        <h1 class="name" :aria-label="profile.name">
          <span class="line"><span v-for="(c, i) in parts[0]" :key="'a' + i" class="ch" :style="{ '--i': i }" aria-hidden="true">{{ c }}</span></span>{{ " " }}
          <span class="line"><span v-for="(c, i) in parts[1]" :key="'b' + i" class="ch" :style="{ '--i': i + parts[0].length }" aria-hidden="true">{{ c }}</span></span>
        </h1>
        <p class="role">{{ profile.role }}</p>
        <p class="stack mono">{{ profile.stack }}</p>
        <p class="summary">{{ profile.summary }}</p>
      </div>

      <aside class="ledger" aria-label="Contact">
        <figure class="portrait" :class="{ on: ready }">
          <img class="cutout" :src="portrait" :style="figureStyle" :alt="`Portrait of ${profile.name}`" width="760" height="1014" decoding="async" />
        </figure>

        <dl class="contact mono">
          <div>
            <dt>email</dt>
            <dd><a class="link" :href="`mailto:${profile.email}`">{{ profile.email }}</a></dd>
          </div>
          <div>
            <dt>based</dt>
            <dd>{{ profile.location }}</dd>
          </div>
        </dl>

      </aside>
    </div>
  </section>
</template>

<style scoped>
.hero { position: relative; min-height: 100svh; display: flex; align-items: center; overflow: hidden; background: var(--paper); }

.inner {
  position: relative; z-index: 1; width: 100%; max-width: 1280px; margin: 0 auto;
  padding: clamp(84px, 12vh, 104px) var(--gutter) clamp(24px, 4vh, 40px);
  display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); gap: clamp(40px, 6vw, 96px); align-items: end;
}
.status {
  display: inline-flex; align-items: center; gap: 10px;
  font-family: var(--mono); font-size: 13px; color: var(--ink-soft);
  padding: 8px 14px; border-radius: 999px; box-shadow: inset 0 0 0 1px var(--line);
  background: rgba(251, 244, 228, .7); backdrop-filter: blur(6px);
  opacity: 0; transition: opacity 1s .2s;
}
.on .status { opacity: 1; }
.pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--burgundy); animation: ping 2.2s infinite; }
@keyframes ping { 0% { box-shadow: 0 0 0 0 rgba(107, 31, 42, .5); } 70%, 100% { box-shadow: 0 0 0 12px rgba(107, 31, 42, 0); } }

/* Each letter rises into place, then reacts to the cursor */
.name { margin-top: 18px; font-size: clamp(56px, min(8.6vw, 14vh), 130px); font-weight: 300; line-height: .9; letter-spacing: -0.03em; color: var(--ink); }
.line { display: block; overflow: hidden; padding-bottom: .04em; }
.ch {
  display: inline-block; transform: translateY(110%); transition: transform 1.2s var(--ease-out), color .4s;
}
.on .ch { transform: none; transition-delay: calc(var(--i) * 40ms); }
.ch:hover { color: var(--burgundy); transform: translateY(-.05em); transition-delay: 0ms; }

.role { margin-top: 20px; font-family: var(--display); font-style: italic; font-size: clamp(26px, 2.6vw, 38px); line-height: 1.05; color: var(--burgundy); }
.stack { margin-top: 12px; font-size: 13px; color: var(--ink-soft); }
.summary { margin-top: 20px; max-width: 60ch; font-size: clamp(15px, 1.15vw, 17px); line-height: 1.5; color: var(--ink-soft); }

/* Right column: the cut-out figure above the contact details */
.ledger { display: flex; flex-direction: column; gap: clamp(28px, 4vh, 44px); }

/* The figure fades up after the name and drifts against the pointer */
.portrait { margin: 0; opacity: 0; transform: translateY(24px); transition: opacity 1.2s .3s, transform 1.2s .3s var(--ease-out); }
.portrait.on { opacity: 1; transform: none; }
.cutout {
  display: block; width: min(100%, 360px); height: auto; margin-left: auto;
  border-radius: 6px; box-shadow: 0 30px 50px -28px rgba(74, 20, 30, .45), 0 0 0 1px var(--line);
  transition: transform .45s var(--ease-out);
}

.contact { margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; font-size: 13px; }
.contact dt { color: var(--mute); margin-bottom: 6px; }
.contact dd { margin: 0; color: var(--ink); }
.contact .link { color: var(--burgundy); }


@media (max-width: 900px) {
  .inner { grid-template-columns: minmax(0, 1fr); align-items: start; }
  .cutout { width: min(100%, 280px); margin-left: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ch { transform: none; }
  .cutout { transform: none !important; transition: none; }
  .portrait { transition: none; }
}
</style>
