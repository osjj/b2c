import { navigationStart, navigationTarget } from './i18n/navigation-feedback'

// Next dispatches push and replace inside the router's React transition.
// Notify synchronously so the indicator shares its lifetime, even if a menu closes.
export function onRouterTransitionStart(href: string, type: 'push' | 'replace' | 'traverse') {
  if (type === 'traverse') return
  const target = navigationTarget(href, new URL(window.location.href))
  if (target) window.dispatchEvent(new CustomEvent(navigationStart, { detail: target }))
}
