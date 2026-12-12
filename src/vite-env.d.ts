/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Analytics provider: 'plausible' or 'umami'. Unset = analytics off. See docs/ANALYTICS.md. */
  readonly VITE_ANALYTICS_PROVIDER?: string;
  /** Plausible: the site's domain. Umami: the website ID. Unset = analytics off. */
  readonly VITE_ANALYTICS_SITE_ID?: string;
  /** Optional script URL for a self-hosted or proxied script. */
  readonly VITE_ANALYTICS_SRC?: string;
}
