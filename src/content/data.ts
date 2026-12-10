// Scene layout along the -Z axis, and the camera keyframes that fly it.

/** the ring and swarm seen in the distance from the first screen */
export const INGRESS_Z = -34
/** the yard the contact shot starts above */
export const DEPOT_Z = -170
/** the night city behind the contact section */
export const CITY_Z = -210

// Camera path for the first screen. Scroll only travels the first few percent.
export const CAMERA_KEYS: [number, number, number][] = [
  [0.0, 2.6, 9.5], // low over the conveyor
  [-2.6, 2.2, -25],
]
export const TARGET_KEYS: [number, number, number][] = [
  [0, 1.2, 0],
  [-3.6, 1.2, -34.5],
]

// Contact: come down over the night city toward one doorstep.
export const FINALE_CAM: [number, number, number][] = [
  [0, 10.0, -158],
  [0, 26, -186],
  [0.5, 7, -202],
]
export const FINALE_TARGET: [number, number, number][] = [
  [0, 1.0, -170],
  [0, 0, -210],
  [0.5, 0.4, -211],
]
