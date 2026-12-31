export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export function getScrollBehavior(): ScrollBehavior {
  const reduced = document.documentElement.classList.contains('reduced-motion')
    || window.matchMedia(REDUCED_MOTION_QUERY).matches;
  return reduced ? 'instant' : 'smooth';
}
