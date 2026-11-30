<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({ label: String })
const el = ref(null)
let raf = 0
let x = -100, y = -100, tx = -100, ty = -100
const enabled = matchMedia('(hover: hover) and (pointer: fine)').matches

const move = (e) => { tx = e.clientX; ty = e.clientY }
const loop = () => {
  x += (tx - x) * 0.22
  y += (ty - y) * 0.22
  if (el.value) el.value.style.transform = `translate3d(${x}px, ${y}px, 0)`
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  if (!enabled) return
  window.addEventListener('pointermove', move)
  raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => {
  window.removeEventListener('pointermove', move)
  cancelAnimationFrame(raf)
})
</script>

<template>
  <div v-if="enabled" ref="el" class="cursor" :class="{ big: !!props.label }" aria-hidden="true">
    <span>{{ props.label }}</span>
  </div>
</template>

<style scoped>
.cursor { position: fixed; left: 0; top: 0; z-index: 40; pointer-events: none; }
.cursor span {
  position: absolute;
  left: 0; top: 0;
  width: 10px; height: 10px;
  margin: -5px 0 0 -5px;
  border-radius: 50%;
  background: var(--ink);
  color: var(--paper-hi);
  font-size: 0;
  display: grid; place-items: center;
  transition: width 0.45s var(--ease-out), height 0.45s var(--ease-out), margin 0.45s var(--ease-out), background 0.3s, font-size 0.2s;
}
.big span { width: 76px; height: 76px; margin: -38px 0 0 -38px; background: var(--burgundy); font-size: 14px; font-weight: 500; }
</style>
