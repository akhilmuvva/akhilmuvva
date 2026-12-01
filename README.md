# Akhil Muvva, portfolio

A single-page portfolio for Akhil Muvva, blockchain and ICP protocol engineer. Each section is a sheet of paper: the hero, the seven projects, the research and certifications, the GitHub commit calendar, and the contact footer. Clicking **Next page** (or scrolling, pressing space or arrow down, or swiping up) burns the current sheet away with a flame edge to reveal the next one. The nav jumps straight to any section.

## Sections

1. **Hero:** name, role, professional summary and contact details.
2. **Projects:** one page per project, with the problem, what makes it different, stack, key figures and links.
3. **Research:** the IEEE iSSSC 2025 paper and certifications.
4. **Commits:** a contribution calendar for the last year, from GitHub.
5. **Contact:** the footer, with a live clock for India time.

## Stack

Vue 3 and Vite, with Anime.js for the reveal motion, Swiper for the project facts, and SVG noise filters for the burn. Fonts are Cormorant Garamond, Manrope and JetBrains Mono.

## Run it

```bash
npm install
npm run dev       # local development server
npm run build     # production build into dist/
npm run preview   # serve the production build
```

## Content

Everything the page shows lives in two files:

- `src/data/profile.js`: name, role, summary, contact, research paper, certifications and skills.
- `src/data/projects.js`: the seven projects, their problem statements, stacks, facts and links.

## Deploy

`.github/workflows/deploy.yml` builds the site and publishes `dist/` to GitHub Pages on every push to the `portfolio` branch. In the repository settings, Pages must use **GitHub Actions** as its source.
