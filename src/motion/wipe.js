import anime from 'animejs'

// A signal-orange panel that covers the screen, runs `swap`, then uncovers it.
export async function wipe(el, swap, reduce) {
  if (reduce || !el) {
    await swap()
    return
  }
  el.style.transformOrigin = '50% 100%'
  await anime({ targets: el, scaleY: [0, 1], duration: 520, easing: 'easeInOutQuart' }).finished
  await swap()
  el.style.transformOrigin = '50% 0%'
  await anime({ targets: el, scaleY: [1, 0], duration: 620, easing: 'easeInOutQuart' }).finished
}

// Lines of a heading rise out of their own masks.
export function rise(targets, delay = 0) {
  return anime({
    targets,
    translateY: ['105%', '0%'],
    duration: 1000,
    delay: anime.stagger(70, { start: delay }),
    easing: 'easeOutExpo',
  })
}
