/** Preferência de movimento: a do aparelho ou a do app, o que pedir menos. */
export const MOTION_COOKIE = 'motion'
export const parseReduceMotion = (value: string | undefined) => value === 'reduce'
export const motionValue = (reduce: boolean) => (reduce ? 'reduce' : 'auto')

const CHANGED = 'orbitu:motion'
const system = () => matchMedia('(prefers-reduced-motion: reduce)')

export const isStill = () =>
  document.documentElement.dataset.motion === 'reduce' || system().matches

export function applyReduceMotion(reduce: boolean) {
  document.documentElement.dataset.motion = motionValue(reduce)
  dispatchEvent(new Event(CHANGED))
}

export function onMotionChange(listener: () => void) {
  const query = system()
  query.addEventListener('change', listener)
  addEventListener(CHANGED, listener)
  return () => {
    query.removeEventListener('change', listener)
    removeEventListener(CHANGED, listener)
  }
}
