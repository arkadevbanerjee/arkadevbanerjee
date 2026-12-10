import './styles/tokens.css'
import './styles/base.css'
import './styles/sections.css'
import './styles/fallback.css'

const docEl = document.documentElement

// phone menu
const menuToggle = document.querySelector<HTMLButtonElement>('.menu-toggle')
const siteNav = document.getElementById('site-nav')
if (menuToggle && siteNav) {
  const setNavOpen = (open: boolean) => {
    menuToggle.setAttribute('aria-expanded', String(open))
    menuToggle.setAttribute('aria-label', open ? 'Close site navigation' : 'Open site navigation')
    siteNav.classList.toggle('is-open', open)
  }
  menuToggle.addEventListener('click', () => {
    setNavOpen(menuToggle.getAttribute('aria-expanded') !== 'true')
  })
  siteNav.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
    link.addEventListener('click', () => setNavOpen(false))
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
      setNavOpen(false)
      menuToggle.focus()
    }
  })
}

// the header turns cream while a cream section sits under it (all screen sizes)
const head = document.querySelector<HTMLElement>('.site-head')
const paper = document.querySelector<HTMLElement>('.paper-zone')
if (head && paper) {
  const flip = () => {
    const line = head.offsetHeight / 2
    const r = paper.getBoundingClientRect()
    head.classList.toggle('on-paper', r.top <= line && r.bottom > line)
  }
  addEventListener('scroll', flip, { passive: true })
  addEventListener('resize', flip)
  flip()
}

// phones and reduced-motion visitors get the plain page: no smooth scroll, no 3D
const still =
  matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(max-width: 768px)').matches
const hasWebGL2 =
  !still &&
  (() => {
    try {
      return !!document.createElement('canvas').getContext('webgl2')
    } catch {
      return false
    }
  })()
const lowEnd = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 3
const use3D = hasWebGL2 && !lowEnd

if (!use3D) docEl.classList.add('no-3d')

if (!still) {
  const [{ initLenis }, { initJourney }] = await Promise.all([
    import('./scroll/lenis-setup'),
    import('./scroll/journey'),
  ])
  initLenis()
  initJourney()

  if (use3D) {
    // three.js lives in its own chunk: visitors without 3D never download it
    import('./scene')
      .then(({ initScene }) => initScene(document.getElementById('scene') as HTMLCanvasElement))
      .catch((err) => {
        console.warn('3D scene unavailable, falling back to CSS backdrop', err)
        docEl.classList.add('no-3d')
      })
  }
}
