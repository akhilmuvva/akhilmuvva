<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineProps({ profile: Object })

// A live clock in the timezone the work happens in
const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const now = ref(fmt.format(new Date()))
let timer = 0
onMounted(() => (timer = setInterval(() => (now.value = fmt.format(new Date())), 1000)))
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <footer id="contact" class="foot">
    <h2 class="ask">Let’s talk.</h2>
    <a class="mail" :href="`mailto:${profile.email}`">{{ profile.email }}</a>
    <div class="meta mono">
      <span>{{ profile.location }} &middot; <span class="num">{{ now }}</span> IST</span>
      <span>{{ profile.status }}</span>
    </div>
    <nav class="links" aria-label="Elsewhere">
      <a v-for="l in profile.links" :key="l.t" class="link" :href="l.u" target="_blank" rel="noopener">{{ l.t }}</a>
    </nav>
  </footer>
</template>

<style scoped>
.foot { padding: clamp(120px, 18vh, 200px) var(--gutter) 32px; background: var(--burgundy); color: var(--paper-hi); }
.ask { font-size: clamp(72px, 13vw, 210px); font-weight: 300; line-height: .9; letter-spacing: -0.03em; color: var(--paper-hi); }
.mail {
  display: inline-block; margin-top: 32px; font-family: var(--display); font-style: italic; font-size: clamp(24px, 2.8vw, 40px);
  color: var(--paper-hi); text-decoration: none; overflow-wrap: anywhere;
  background: linear-gradient(var(--signal), var(--signal)) 0 100% / 0 2px no-repeat; transition: background-size .8s var(--ease-out);
}
.mail:hover, .mail:focus-visible { background-size: 100% 2px; }
.meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px 24px; margin-top: clamp(64px, 10vh, 110px); padding-top: 20px; border-top: 1px solid rgba(251, 244, 228, .3); color: rgba(251, 244, 228, .75); }
.links { display: flex; flex-wrap: wrap; gap: 8px 28px; margin-top: 24px; }
.links .link { color: var(--paper-hi); }
.links .link:hover { color: #e6c98a; }
</style>
