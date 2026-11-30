<script setup>
const props = defineProps({ project: Object, index: Number, total: Number })
const emit = defineEmits(['open', 'hover'])

const pad = (n) => String(n).padStart(2, '0')
</script>

<template>
  <article :id="project.slug" class="chapter">
    <div class="side">
      <p class="index mono">{{ pad(index + 1) }} / {{ pad(total) }} &middot; <span class="num">{{ project.year }}</span></p>
      <h3 class="name">{{ project.name }}</h3>
      <p class="role mono">{{ project.role }}</p>
      <p class="summary">{{ project.summary }}</p>

      <button
        class="open"
        :aria-label="`Open the ${project.name} case study`"
        @mouseenter="emit('hover', index)"
        @mouseleave="emit('hover', -1)"
        @focus="emit('hover', index)"
        @blur="emit('hover', -1)"
        @click="emit('open', index)"
      >Full case study</button>
    </div>

    <dl class="spec">
      <div class="row">
        <dt class="mono">problem</dt>
        <dd class="lead-text">{{ project.brief.problem }}</dd>
      </div>
      <div class="row">
        <dt class="mono">difference</dt>
        <dd>{{ project.brief.unique }}</dd>
      </div>
      <div class="row">
        <dt class="mono">stack</dt>
        <dd>
          <ul class="stack">
            <li v-for="s in project.stack" :key="s">{{ s }}</li>
          </ul>
        </dd>
      </div>
      <div class="row">
        <dt class="mono">facts</dt>
        <dd>
          <ul class="facts">
            <li v-for="f in project.facts" :key="f.v + f.k">
              <span class="fv">{{ f.v }}</span>
              <span class="fk">{{ f.k }}</span>
            </li>
          </ul>
        </dd>
      </div>
      <div class="row">
        <dt class="mono">links</dt>
        <dd class="links">
          <a v-for="l in project.links" :key="l.u" class="link" :href="l.u" target="_blank" rel="noopener">{{ l.t }}</a>
        </dd>
      </div>
    </dl>
  </article>
</template>

<style scoped>
.chapter {
  display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.25fr); gap: clamp(32px, 6vw, 96px);
  width: 100%; max-width: 1200px; margin: 0 auto; padding: clamp(96px, 14vh, 130px) var(--gutter) clamp(32px, 5vh, 56px);
}
.side { display: flex; flex-direction: column; gap: 0; }
.index { font-size: 12px; }
.name { margin-top: 18px; font-size: clamp(56px, 6vw, 96px); font-weight: 400; letter-spacing: -0.025em; line-height: .92; }
.role { margin-top: 16px; font-size: 12px; }
.summary { margin-top: 20px; max-width: 34ch; hyphens: manual; font-family: var(--display); font-style: italic; font-size: clamp(22px, 2vw, 28px); line-height: 1.2; color: var(--ink-soft); }

.open {
  align-self: flex-start; margin-top: 28px; min-height: 48px; padding: 0 22px; border-radius: 999px;
  color: var(--burgundy); box-shadow: inset 0 0 0 1px var(--burgundy); font-weight: 600; font-size: 15px;
  transition: background .4s, color .4s, box-shadow .4s;
}
.open:hover, .open:focus-visible { background: var(--burgundy); color: var(--paper-hi); }

.spec { margin: 0; }
.row {
  display: grid; grid-template-columns: minmax(0, 0.3fr) minmax(0, 1fr); gap: 16px;
  padding: 14px 0; border-bottom: 1px solid var(--line);
}
.row:first-child { padding-top: 0; }
dt { font-size: 12px; color: var(--mute); padding-top: 6px; }
dd { margin: 0; font-size: 16px; line-height: 1.6; color: var(--ink); max-width: 60ch; }
.lead-text { font-family: var(--display); font-style: italic; font-size: clamp(22px, 2.1vw, 30px); line-height: 1.22; color: var(--ink); max-width: 30ch; }

.stack { display: flex; flex-wrap: wrap; gap: 8px 14px; list-style: none; margin: 0; padding: 0; }
.stack li { font-family: var(--mono); font-size: 12px; color: var(--ink-soft); }
.stack li::before { content: '— '; color: var(--signal); }

/* Fixed value column, so the labels start on one line and every row keeps the same height */
.facts { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.facts li { display: grid; grid-template-columns: minmax(96px, 0.42fr) minmax(0, 1fr); align-items: baseline; gap: 16px; }
.fv { font-family: var(--display); font-style: italic; font-size: 26px; line-height: 1; color: var(--signal); white-space: nowrap; }
.fk { font-size: 14px; line-height: 1.45; color: var(--ink-soft); }

.links { display: flex; flex-wrap: wrap; gap: 4px 24px; }
.links .link { padding: 2px 0; font-size: 15px; color: var(--burgundy); }

@media (max-width: 900px) {
  .chapter { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .row { grid-template-columns: minmax(0, 1fr); gap: 6px; }
  dt { padding-top: 0; }
}
</style>
