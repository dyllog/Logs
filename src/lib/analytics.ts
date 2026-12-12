/**
 * Analytics: built in, switched off until configured.
 *
 * Nothing loads and nothing is sent unless BOTH are true:
 *   1. this is a production build (`vite build`), and
 *   2. VITE_ANALYTICS_PROVIDER and VITE_ANALYTICS_SITE_ID are set.
 *
 * To switch on at launch, set these in the host's environment settings and redeploy:
 *   VITE_ANALYTICS_PROVIDER = plausible | umami
 *   VITE_ANALYTICS_SITE_ID  = the site's domain (Plausible) or website ID (Umami)
 *   VITE_ANALYTICS_SRC      = optional script URL, for a self-hosted or proxied script
 *
 * Both providers count page views themselves, including React Router navigations
 * (they watch history.pushState), so pages need no code. Call `track()` for
 * actions a page view doesn't show. Never put search text, names or other
 * personal data in an event or its props.
 */

type Provider = 'plausible' | 'umami';
type Props = Record<string, string | number | boolean>;

const DEFAULT_SRC: Record<Provider, string> = {
  plausible: 'https://plausible.io/js/script.js',
  umami: 'https://cloud.umami.is/script.js',
};

declare global {
  interface Window {
    plausible?: ((event: string, options?: { props?: Props }) => void) & { q?: unknown[] };
    umami?: { track: (event: string, data?: Props) => void };
  }
}

const env = import.meta.env;
const provider = String(env.VITE_ANALYTICS_PROVIDER ?? '').trim().toLowerCase() as Provider;
const siteId = String(env.VITE_ANALYTICS_SITE_ID ?? '').trim();

/** True only on a production build with a known provider and a site ID. */
export const analyticsEnabled =
  env.PROD && (provider === 'plausible' || provider === 'umami') && siteId !== '';

// Events fired before Umami's script loads wait here (Plausible queues on its own stub).
const pending: Array<[string, Props | undefined]> = [];
let initialised = false;

/** Inject the provider's script once. A no-op when analytics is off. */
export function initAnalytics(): void {
  if (!analyticsEnabled || initialised || typeof document === 'undefined') return;
  initialised = true;

  const script = document.createElement('script');
  script.defer = true;
  script.src = String(env.VITE_ANALYTICS_SRC ?? '').trim() || DEFAULT_SRC[provider];

  if (provider === 'plausible') {
    script.setAttribute('data-domain', siteId);
    // Official queue stub, so track() calls made before the script loads aren't lost.
    window.plausible =
      window.plausible ||
      Object.assign((...args: unknown[]) => { (window.plausible!.q = window.plausible!.q || []).push(args); }, {});
  } else {
    script.setAttribute('data-website-id', siteId);
    script.addEventListener('load', () => {
      while (pending.length) {
        const [event, props] = pending.shift()!;
        window.umami?.track(event, props);
      }
    });
  }

  document.head.appendChild(script);
}

/** Record a custom event. Safe to call anywhere: does nothing while analytics is off. */
export function track(event: string, props?: Props): void {
  if (!analyticsEnabled) return;
  try {
    if (provider === 'plausible') {
      window.plausible?.(event, props ? { props } : undefined);
    } else if (window.umami) {
      window.umami.track(event, props);
    } else {
      pending.push([event, props]);
    }
  } catch {
    // Analytics must never break the page.
  }
}
