<script setup>
import { onMounted, ref } from 'vue'
import anime from 'animejs'

const props = defineProps({ reduce: Boolean })
const emit = defineEmits(['done'])
const root = ref(null)
const count = ref(0)
const gone = ref(false)

onMounted(async () => {
  const fonts = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve()
  if (props.reduce) {
    await fonts
    gone.value = true
    emit('done')
    return
  }
  const c = { v: 0 }
  await Promise.all([
    fonts,
    anime({ targets: c, v: 100, duration: 1500, easing: 'easeInOutCubic', round: 1, update: () => (count.value = c.v) }).finished,
  ])
  await anime({ targets: root.value, opacity: [1, 0], duration: 600, easing: 'easeOutQuad' }).finished
  // Remove the overlay from the layout, so it stops catching wheel and pointer events
  gone.value = true
  emit('done')
})
</script>

<template>
  <div v-if="!gone" ref="root" class="pre" aria-hidden="true">
    <span class="mono">Loading</span>
    <span class="count num">{{ String(count).padStart(3, '0') }}</span>
    <span class="bar"><b :style="{ transform: `scaleX(${count / 100})` }" /></span>
  </div>
</template>

<style scoped>
.pre {
  position: fixed; inset: 0; z-index: 50; background: var(--paper);
  display: grid; grid-template-rows: auto 1fr auto; padding: var(--gutter);
}
.count { align-self: center; justify-self: start; font-family: var(--display); font-style: italic; font-weight: 300; font-size: clamp(90px, 22vw, 320px); color: var(--burgundy); letter-spacing: -0.03em; line-height: 1; }
.bar { height: 1px; background: var(--line); }
.bar b { display: block; height: 100%; background: var(--burgundy); transform-origin: left; }
</style>
