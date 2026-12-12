# Analytics

Built in and **switched off**. Code: `src/lib/analytics.ts`, started from `src/main.tsx`.

Nothing loads and nothing is sent unless it's a production build **and** both variables below are set. Local dev never tracks.

## Switching it on (launch day)

1. Create the site in the provider (Plausible or Umami Cloud).
2. In the host's environment settings (Vercel: Project → Settings → Environment Variables, Production), set:

   | Variable | Value |
   |---|---|
   | `VITE_ANALYTICS_PROVIDER` | `plausible` or `umami` |
   | `VITE_ANALYTICS_SITE_ID` | Plausible: the domain, e.g. `logs.co.nz`. Umami: the website ID |
   | `VITE_ANALYTICS_SRC` | Optional. Only for a self-hosted or proxied script |

3. Redeploy. Vite bakes these in at build time, so a redeploy is required.
4. Check the provider's live view while clicking around the site.

The launch checklist, including this, is section 0 of `TODO.md`.

To switch off, remove the variables and redeploy.

## What's counted

Page views, including in-app navigation (the provider scripts watch `history.pushState`). Custom events:

| Event | Props | Where |
|---|---|---|
| `Search` | `type`: `name` / `year` | `SearchOverlay`, once per time the overlay opens |
| `Search Result` | `kind`: `athlete` / `race` | `SearchOverlay`, a result picked |
| `Calculator Used` | none | `Calculator`, first input change per visit |
| `Compare` | `mode`: `athletes` / `racetime`; `source`: `link` / `picked` | `Compare`, once per head-to-head pair that loads (`link` = arrived on a shared `?a=&b=` link), and once per race-time visit |
| `Compare Shared` | none | `Compare`, the share (copy link) button |
| `404` | `path` | `NotFound` |

In Plausible, add each event as a Goal (Site settings → Goals → Custom event) to see it on the dashboard. Umami shows events without setup.

## Rules

- Never send search text, athlete names or other personal data in an event or its props. Page paths (which include public athlete slugs) are fine.
- Add new events with `track('Event Name', { prop: 'value' })` from `@/lib/analytics`; it's a no-op while analytics is off. List them in the table above.
- Plausible and Umami are cookieless, so no cookie banner is needed. Mention analytics on the methodology/privacy page at launch.
