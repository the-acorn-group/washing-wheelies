/**
 * Custom analytics events: phone and email clicks, and which forms bring in
 * enquiries.
 *
 * Cloudflare Web Analytics (the page-view beacon) has no custom events, so
 * events go to Cloudflare Zaraz when it is switched on for the zone, which
 * puts `zaraz.track` on the page. Without it this does nothing.
 */
type Props = Record<string, string>;

declare global {
  interface Window {
    zaraz?: { track: (name: string, props?: Props) => void };
  }
}

export function track(name: string, props?: Props) {
  try {
    window.zaraz?.track(name, props);
  } catch {
    // Analytics must never break the page.
  }
}
