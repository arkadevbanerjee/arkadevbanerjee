// Shared scroll state: written by scroll/journey.ts, read by the 3D scene
// each frame. Keeps the scene chunk fully decoupled from GSAP wiring.
export const scrollState = {
  /** 0 at the top of the page; rises a little as the first screen scrolls away */
  film: 0,
  /** 0 to 1 across the contact section (descent over the night city) */
  finale: 0,
  /** false while the cream sections cover the scene: the scene stops drawing */
  visible: true,
}
