# Race Results Scraper (Chrome extension)

Exports race results from timing sites to CSV (or Google Sheets) for the LOGS
archive. These files become the raw sources in Drive and `Race Files/`.

**Install:** `chrome://extensions` → Developer mode → **Load unpacked** → pick
this folder. After pulling a new version, press the reload icon on the card.

**Sites:** see the "Supported sites" list in the popup, or `manifest.json`.
A site that isn't in the manifest's `content_scripts.matches` gets no scraper
at all. That was the v33 failure on RaceTime NZ.

**Versions:** `manifest.json` `version` plus `CHANGES.txt`. The last folder
copy before this one was `race-scraper-extension-v33`. Changes are tracked in
git from v34 (1.2.0) on, so edit this folder in place rather than copying it.

`manifest.json` holds a placeholder OAuth client id
(`REPLACE_WITH_YOUR_CLIENT_ID`). Google Sheets export needs a real one. Keep it
out of git if it's ever treated as private.
