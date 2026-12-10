import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scrollState } from './state'

gsap.registerPlugin(ScrollTrigger)

export function initJourney() {
  // the one page-load moment: the first screen's copy rises in
  gsap.from('.hero-copy > *', {
    autoAlpha: 0,
    y: 28,
    duration: 0.9,
    ease: 'power3.out',
    stagger: 0.12,
    delay: 0.15,
  })

  // the scene drifts forward a little as the first screen scrolls away
  ScrollTrigger.create({
    trigger: '#top',
    start: 'top top',
    end: 'bottom top',
    scrub: true,
    onUpdate(self) {
      scrollState.film = self.progress * 0.05
    },
  })

  // The scene fades out as the cream sections arrive and back in for contact.
  // One fade value from both triggers: two tweens on the same opacity left the
  // scene hidden after a jump from the bottom back up (menu link, Home key).
  let paperOut = 0
  let finaleIn = 0
  const applyFade = () => {
    const opacity = Math.max(1 - paperOut, finaleIn)
    scrollState.visible = opacity > 0
    gsap.set('#scene', { opacity })
  }
  const fade = (trigger: string, start: string, end: string, set: (p: number) => void) => {
    const update = (self: ScrollTrigger) => {
      set(self.progress)
      applyFade()
    }
    ScrollTrigger.create({ trigger, start, end, onUpdate: update, onRefresh: update })
  }
  fade('.paper-zone', 'top 80%', 'top 20%', (p) => (paperOut = p))
  fade('#contact', 'top 95%', 'top 35%', (p) => (finaleIn = p))

  // contact: the camera comes down over the night city
  ScrollTrigger.create({
    trigger: '#contact',
    start: 'top bottom',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      scrollState.finale = self.progress
    },
  })

  // header progress line
  gsap.to('.scroll-progress span', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: true },
  })
}
