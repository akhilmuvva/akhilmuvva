// Writes the portfolio's text into the built index.html, so search engines and link previews can read it
// without running JavaScript. The app replaces this markup when it mounts, so visitors see the same page.
// Runs after `vite build`, reading the same data files the components use.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { profile } from '../src/data/profile.js'
import { projects } from '../src/data/projects.js'

const OUT = fileURLToPath(new URL('../dist/index.html', import.meta.url))
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const links = (profile.links ?? []).map((l) => `<a href="${esc(l.u)}" rel="noopener">${esc(l.t)}</a>`).join(' · ')

const projectHtml = projects
  .map(
    (p) => `
  <article>
    <h3>${esc(p.name)} <small>${esc(p.year)}</small></h3>
    <p>${esc(p.role)}. ${esc(p.summary)}</p>
    ${p.brief ? `<p>${esc(p.brief.problem)} ${esc(p.brief.unique)}</p>` : ''}
    ${(p.body ?? []).map((b) => `<p>${esc(b)}</p>`).join('')}
    ${p.stack?.length ? `<p>Stack: ${esc(p.stack.join(', '))}</p>` : ''}
    <dl>${(p.facts ?? []).map((f) => `<dt>${esc(f.v)}</dt><dd>${esc(f.k)}</dd>`).join('')}</dl>
  </article>`,
  )
  .join('')

const html = `
<main class="seo-static">
  <section>
    <h1>${esc(profile.name)}</h1>
    <p><strong>${esc(profile.role)}</strong></p>
    <p>${esc(profile.stack)}</p>
    <p>${esc(profile.summary)}</p>
    <p>${esc(profile.location)}</p>
    <nav>${links}</nav>
  </section>

  <section>
    <h2>Projects</h2>
    ${projectHtml}
  </section>

  <section>
    <h2>Research</h2>
    ${profile.paper ? `<h3>${esc(profile.paper.title)}</h3><p>${esc(profile.paper.venue)}. ${esc(profile.paper.note)}</p><p><a href="${esc(profile.paper.url)}" rel="noopener">Read the paper</a></p>` : ''}
    <h3>Certifications</h3>
    <ul>${(profile.certs ?? []).map((c) => `<li>${esc(c.v)} (${esc(c.k)})</li>`).join('')}</ul>
  </section>

  <section>
    <h2>Experience</h2>
    <ul>${(profile.experience ?? []).map((e) => `<li>${esc(e.when)}: ${esc(e.title)}, ${esc(e.org)}. ${esc(e.note)}</li>`).join('')}</ul>
    <h3>Education</h3>
    <ul>${(profile.education ?? []).map((e) => `<li>${esc(e.when)}: ${esc(e.title)}, ${esc(e.org)}</li>`).join('')}</ul>
  </section>

  <section>
    <h2>Skills</h2>
    <ul>${(profile.skills ?? []).map((s) => `<li>${esc(s.k)}: ${esc(s.v)}</li>`).join('')}</ul>
  </section>

  <section>
    <h2>Commits</h2>
    <p>Contribution calendar and recent commits on <a href="https://github.com/akhilmuvva" rel="noopener">GitHub</a>.</p>
  </section>
</main>`

const page = readFileSync(OUT, 'utf8')
const marker = '<div id="app"></div>'
if (!page.includes(marker)) {
  throw new Error('prerender: the app container was not found in dist/index.html')
}
writeFileSync(OUT, page.replace(marker, `<div id="app">${html}</div>`))
console.log(`Pre-rendered ${projects.length} projects and the profile into dist/index.html.`)
