<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineProps({ profile: Object, ready: Boolean })
const emit = defineEmits(['nav', 'resume'])

const solid = ref(false)
const onScroll = () => (solid.value = scrollY > 40)
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="top" :class="{ on: ready, solid }">
    <a class="logo" href="#" @click.prevent="emit('nav', 'top')">AM<span>/</span></a>
    <nav aria-label="Sections">
      <a class="link" href="#work" @click.prevent="emit('nav', 'work')">Projects</a>
      <a class="link" href="#research" @click.prevent="emit('nav', 'research')">Research</a>
      <a class="link" href="#commits" @click.prevent="emit('nav', 'commits')">Commits</a>
      <button class="btn ghost small" @click="emit('resume')">Résumé</button>
      <a class="btn small" href="#contact" @click.prevent="emit('nav', 'contact')">Contact</a>
    </nav>
  </header>
</template>

<style scoped>
.top {
  position: fixed; z-index: 30; top: 0; left: 0; right: 0;
  display: flex; justify-content: space-between; align-items: center; gap: 16px;
  padding: 16px var(--gutter);
  background: rgba(241, 230, 208, .92); backdrop-filter: blur(14px);
  box-shadow: 0 1px 0 var(--line);
  opacity: 0; transition: opacity .8s .4s, box-shadow .4s;
}
.top.on { opacity: 1; }
.top.solid { box-shadow: 0 1px 0 var(--line), 0 12px 30px -20px rgba(58, 24, 32, .35); }
.logo { font-family: var(--display); font-style: italic; font-weight: 500; font-size: 28px; letter-spacing: -0.02em; text-decoration: none; color: var(--burgundy); }
.logo span { color: var(--signal); }
nav { display: flex; align-items: center; gap: clamp(14px, 2.2vw, 28px); font-size: 14px; }
nav .link { text-decoration: none; color: var(--ink-soft); }
nav .link:hover { color: var(--burgundy); }
.small { min-height: 38px; padding: 0 16px; font-size: 13px; }
@media (max-width: 760px) {
  nav .link { display: none; }
}
</style>
