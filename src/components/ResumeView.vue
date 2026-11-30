<script setup>
import { nextTick, ref, watch } from 'vue'
import { rise } from '../motion/wipe.js'

const props = defineProps({ profile: Object, open: Boolean, reduce: Boolean })
const emit = defineEmits(['close'])
const scroller = ref(null)

watch(() => props.open, async (o) => {
  if (!o) return
  await nextTick()
  scroller.value.scrollTop = 0
  if (!props.reduce) rise(scroller.value.querySelectorAll('.mask > span'), 150)
})
</script>

<template>
  <section ref="scroller" class="view" :class="{ open }" :aria-hidden="!open" aria-label="Résumé">
    <header class="bar">
      <button class="link" @click="emit('close')">Back to the site</button>
      <a class="link" :href="`mailto:${profile.email}`">{{ profile.email }}</a>
    </header>

    <div class="wrap">
      <h1 class="title display"><span class="mask"><span>{{ profile.name }}</span></span></h1>
      <div class="intro">
        <p v-for="t in profile.about" :key="t">{{ t }}</p>
      </div>

      <section class="block">
        <h2>Experience</h2>
        <ol class="rows">
          <li v-for="r in profile.experience" :key="r.title + r.org">
            <span class="num when">{{ r.when }}</span>
            <span class="what"><strong>{{ r.title }}</strong>, {{ r.org }}</span>
            <span class="note">{{ r.note }}</span>
          </li>
        </ol>
      </section>

      <section class="block">
        <h2>Education</h2>
        <ol class="rows">
          <li v-for="e in profile.education" :key="e.title">
            <span class="num when">{{ e.when }}</span>
            <span class="what"><strong>{{ e.title }}</strong></span>
            <span class="note">{{ e.org }}</span>
          </li>
          <li>
            <span class="num when">2025</span>
            <span class="what"><strong>{{ profile.paper.venue }}</strong></span>
            <span class="note"><a class="link inline" :href="profile.paper.url" target="_blank" rel="noopener">{{ profile.paper.title }}</a></span>
          </li>
        </ol>
      </section>

      <section class="block two">
        <div>
          <h2>Skills</h2>
          <dl class="pairs"><div v-for="s in profile.skills" :key="s.k"><dt>{{ s.k }}</dt><dd>{{ s.v }}</dd></div></dl>
        </div>
        <div>
          <h2>Certifications</h2>
          <dl class="pairs"><div v-for="c in profile.certs" :key="c.v"><dt>{{ c.k }}</dt><dd>{{ c.v }}</dd></div></dl>
        </div>
      </section>

      <footer class="foot">
        <span>{{ profile.location }}</span>
        <span class="elsewhere"><a v-for="l in profile.links" :key="l.u" class="link" :href="l.u" target="_blank" rel="noopener">{{ l.t }}</a></span>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.view { position: fixed; inset: 0; z-index: 20; background: var(--paper); overflow-y: auto; visibility: hidden; }
.view.open { visibility: visible; }
.bar {
  position: sticky; top: 0; z-index: 2;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 14px var(--gutter);
  background: var(--paper);
  border-bottom: 1px solid var(--line);
  font-size: 15px;
}
.wrap { padding: clamp(40px, 7vw, 96px) var(--gutter) 0; max-width: 1440px; margin: 0 auto; }
.mask { display: block; overflow: hidden; padding-bottom: 0.06em; }
.mask > span { display: block; }
.title { font-size: clamp(64px, 12vw, 190px); font-weight: 300; letter-spacing: -0.02em; line-height: 0.9; }
.intro { margin-top: 32px; max-width: 46ch; font-size: clamp(19px, 1.7vw, 24px); line-height: 1.35; letter-spacing: -0.015em; }
.intro p + p { margin-top: 0.8em; }

.block { margin-top: clamp(64px, 8vw, 120px); }
.block h2 { font-family: var(--mono); font-style: normal; font-size: 12px; font-weight: 400; color: var(--mute); margin-bottom: 14px; }
.rows { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--burgundy); }
.rows li {
  display: grid;
  grid-template-columns: 8rem minmax(0, 1.2fr) minmax(0, 1fr);
  gap: 8px 24px;
  padding: 16px 0;
  border-bottom: 1px solid var(--line);
  font-size: 16px;
}
.when { font-size: 13px; color: var(--mute); padding-top: 3px; }
.what strong { font-weight: 600; }
.note { color: var(--ink-soft); }
.inline { padding: 0; }
.inline::after { bottom: -2px; }

.two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(24px, 4vw, 64px); }
.pairs { margin: 0; border-top: 1px solid var(--burgundy); }
.pairs div { display: grid; grid-template-columns: 8rem minmax(0, 1fr); gap: 4px 16px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.pairs dt { color: var(--mute); font-size: 14px; }
.pairs dd { margin: 0; }

.foot {
  display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px 24px;
  margin-top: clamp(80px, 10vw, 140px);
  padding: 24px 0 40px;
  border-top: 1px solid var(--burgundy);
  font-size: 15px;
}
.elsewhere { display: flex; gap: 24px; }

@media (max-width: 760px) {
  .rows li, .pairs div { grid-template-columns: minmax(0, 1fr); }
  .two { grid-template-columns: minmax(0, 1fr); }
  .bar .link:last-child { font-size: 13px; }
}
</style>
