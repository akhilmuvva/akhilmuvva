<script setup>
defineProps({ profile: Object })
</script>

<template>
  <section id="research" class="research" aria-label="Research and certifications">
    <p class="mono">Published research &middot; <span class="venue">{{ profile.paper.venue }}</span></p>
    <h2 class="title">{{ profile.paper.title }}</h2>
    <div class="row">
      <p class="note">{{ profile.paper.note }}</p>
      <a class="btn ghost" :href="profile.paper.url" target="_blank" rel="noopener">Read on IEEE Xplore</a>
    </div>

    <h3 class="sub">Certifications</h3>
    <dl class="certs">
      <div v-for="c in profile.certs" :key="c.v" class="cert">
        <dt class="mono">{{ c.k }}</dt>
        <dd>{{ c.v }}</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.research { max-width: 1200px; margin: 0 auto; padding: clamp(24px, 4.5vh, 64px) var(--gutter) clamp(32px, 5.5vh, 96px); }
.venue { color: var(--burgundy); }
.title { margin-top: clamp(12px, 2.5vh, 22px); max-width: 24ch; font-size: clamp(40px, min(5vw, 8.5vh), 80px); font-weight: 400; line-height: 1; }
.row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 24px; margin-top: clamp(20px, 4vh, 36px); }
.note { max-width: 56ch; color: var(--ink-soft); }
.sub { margin-top: clamp(28px, 6vh, 72px); font-size: clamp(30px, min(3.6vw, 6.2vh), 56px); font-weight: 400; }
.certs { margin: 28px 0 0; border-top: 1px solid var(--burgundy); }
.cert { display: grid; grid-template-columns: minmax(0, 0.4fr) minmax(0, 1fr); gap: 18px; padding: clamp(8px, 1.6vh, 14px) 0; border-bottom: 1px solid var(--line); align-items: baseline; }
.cert dt { font-size: 13px; color: var(--mute); }
.cert dd { margin: 0; font-family: var(--display); font-style: italic; font-size: clamp(22px, 2vw, 28px); line-height: 1.2; color: var(--ink); }
@media (max-width: 560px) { .cert { grid-template-columns: minmax(0, 1fr); gap: 4px; } }
</style>
