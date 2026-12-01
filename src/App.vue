<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { projects } from './data/projects.js'
import { profile } from './data/profile.js'
import { wipe } from './motion/wipe.js'
import Preloader from './components/Preloader.vue'
import TopBar from './components/TopBar.vue'
import Hero from './components/Hero.vue'
import BurnStack from './components/BurnStack.vue'
import Chapter from './components/Chapter.vue'
import ProofSection from './components/ProofSection.vue'
import CommitsSection from './components/CommitsSection.vue'
import SiteFooter from './components/SiteFooter.vue'
import Cursor from './components/Cursor.vue'
import ProjectView from './components/ProjectView.vue'
import ResumeView from './components/ResumeView.vue'

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches

const curtain = ref(null)
const stack = ref(null)
const view = ref('home') // home | project | resume
const index = ref(0)
const hover = ref(-1)
const ready = ref(false)
let busy = false

// Routes are plain hashes: #polylance, #resume. Anything else is the home page.
function readHash() {
  const h = location.hash.slice(1)
  const i = projects.findIndex((p) => p.slug === h)
  if (i > -1) return { view: 'project', index: i }
  if (h === 'resume') return { view: 'resume' }
  return { view: 'home' }
}

function apply(route) {
  view.value = route.view
  if (route.index !== undefined) index.value = route.index
  document.title =
    route.view === 'project' ? `${projects[route.index].name}, Akhil Muvva`
      : route.view === 'resume' ? 'Résumé, Akhil Muvva'
        : 'Akhil Muvva, blockchain and ICP protocol engineer'
}

function setHash(h) {
  history.pushState(null, '', h ? `#${h}` : location.pathname + location.search)
}

// Opening a case study or the résumé runs a burgundy wipe across the page
async function go(route, hash) {
  if (busy) return
  busy = true
  await wipe(curtain.value, () => { setHash(hash); apply(route) }, reduce)
  busy = false
}

const openProject = (i) => go({ view: 'project', index: i }, projects[i].slug)
const openResume = () => go({ view: 'resume' }, 'resume')
const close = () => go({ view: 'home' }, '')

// Every section is a page in the stack, so the nav jumps to the page that holds the section
function scrollTo(id) {
  if (stack.value?.jumpTo(id)) return
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
}

// The page underneath stays put while a case study or the résumé is open.
watch(view, (v) => document.documentElement.classList.toggle('locked', v !== 'home'), { immediate: true })

const onPop = () => apply(readHash())

onMounted(() => {
  apply(readHash())
  window.addEventListener('popstate', onPop)
})
onBeforeUnmount(() => window.removeEventListener('popstate', onPop))
</script>

<template>
  <Preloader :reduce="reduce" @done="ready = true" />
  <TopBar :profile="profile" :ready="ready" @nav="scrollTo" @resume="openResume" />

  <main>
    <!-- Every section is a page: hero, the projects, research, commits, then the footer -->
    <BurnStack ref="stack" :count="projects.length + 4">
      <div id="top" class="page"><div class="burn"><Hero :profile="profile" :ready="ready" /></div></div>
      <div v-for="(p, i) in projects" :id="i === 0 ? 'work' : undefined" :key="p.slug" class="page">
        <div class="burn">
          <Chapter :project="p" :index="i" :total="projects.length" @open="openProject" @hover="(h) => (hover = h)" />
        </div>
      </div>
      <div class="page"><div class="burn"><ProofSection :profile="profile" /></div></div>
      <div class="page"><div class="burn"><CommitsSection /></div></div>
      <div class="page page-end"><div class="burn"><SiteFooter :profile="profile" /></div></div>
    </BurnStack>
  </main>

  <ProjectView :projects="projects" :index="index" :open="view === 'project'" :reduce="reduce" @close="close" @go="openProject" />
  <ResumeView :profile="profile" :open="view === 'resume'" :reduce="reduce" @close="close" />

  <div ref="curtain" class="curtain" aria-hidden="true" />
  <Cursor :label="view === 'home' && hover > -1 ? 'Open' : ''" />
</template>

<style scoped>
.curtain { position: fixed; inset: 0; z-index: 45; background: var(--burgundy); transform: scaleY(0); pointer-events: none; }
/* The footer is the last page, so it fills the whole screen */
.page-end > .burn > :deep(footer) { height: 100%; }
@media (hover: hover) and (pointer: fine) {
  :global(html), :global(html *) { cursor: none !important; }
}
</style>
