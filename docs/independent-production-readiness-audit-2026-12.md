# LOGS independent production-readiness audit

Reviewed 12 December 2026 against GitHub `main` at `a485465f5beb4da3a1bbc4b116fe4c23fa8d8694`.

**Release recommendation.** Hold the public launch until LOGS preserves official places on screen, prevents incorrect athlete links, accounts for silently dropped finish rows, reconciles its Results and Records indexes, and verifies name redaction in the assets it publishes.

## Revision and verification

The original review used `056067c`. A fresh fetch found that GitHub had rewritten the branch. The tree diff affects 12 archived source files and nine result JSON files. Application code, ingestion scripts, documentation, dependencies and deployment configuration are identical. Applying the committed correction and status layer to each changed result JSON produces identical effective rows in both trees. This preserves the earlier browser and generated-profile reproductions for those surfaces. The privacy finding below reflects the current tree.

On `a485465`, the read-only strict archive audit and registry audit passed. The archive scan covered 756 result files and 544,250 rows. The strict check compares counts against a baseline that includes 14 position/time inversion findings. The isolated checkout had no generated athlete shards, so that rerun skipped profile checks. The earlier audit read 93,759 profiles, reproduced the search and ranking issues, and passed type checking, the derived-figure and age-grading checks, and an in-memory Vite build. All 11 unit tests passed on both revisions. ESLint on the original tree reported 24 warnings and zero errors. I repeated status generation and the affected Auckland conversions in memory against the current source inputs. Live hosting, a full mobile-device pass and an end-to-end regeneration remain unverified. `docs/contribution-list.md` was absent from both trees.

## 1. Confirmed bugs

### 1. High · Race tables and search can assign results to the wrong athlete

A race row resolves a name to the canon profile with the most results, even when the canon contains multiple profiles for that name. Devonport Half 2024 place 355, Chris Taylor in `W 40–49`, links to `chris-taylor`. The canon carries that finish under `chris-taylor-2`. The original canon scan found 100 normalised names with both a men's and a women's multi-result profile. That count describes one set of collisions. [Canon index](../scripts/buildAthleteCanon.mjs#L617) · [Race row link](../src/components/RaceResultsBlock.tsx#L363) · [Devonport source](../Race%20Files/Auckland%20Half%20Marathon%20Series/Devonport%20Half%20Marathon/Devonport%20Half%20-%20Half%20Results%20-%202024.csv#L356)

The documented Kylie Brown split also breaks detail retrieval. The hit advertising 20 results retrieves 23, including the three attributed to the other runner. The hit advertising three retrieves zero. The builder suppresses detail by name, while the client assigns a profile to only the first hit. [Disambiguation](../src/data/nameDisambiguation.mjs#L16) · [Pointer generation](../scripts/build-search-index.mjs#L219) · [Detail retrieval](../src/lib/searchIndex.ts#L196)

**Recommended fix and test.** Resolve links from canonical result assignments and leave ambiguous rows unlinked. Give each search hit its own verified profile or detail reference. Test both examples, assert that expanded results agree with their hit counts, and require every linked finish to belong to its destination profile.

### 2. High · The official table renumbers places and deep links can open an empty page

The official view displays the row index as the place. Position deep links calculate a page from official place even when the archive omitted walkers or other entries. In the local preview, searching for Renee Macdonald in Cambridge Quarter 2025 displayed 155th for published place 186. Her result link opened page 19 of 16 and displayed “No finishers recorded in 2025.” Her profile calculation reported top 120%, and Compare calculated −4.8% average field beaten. In the original scan, 213 road rows across 31 files had a published place greater than the retained-row count. [Display standard](display-standard.md#L32) · [Official view](../src/lib/useClockView.ts#L16) · [Deep-link pagination](../src/components/RaceResultsBlock.tsx#L217) · [Profile percentile](../src/lib/athleteProfileModel.ts#L135) · [Compare field share](../src/lib/compareModel.ts#L77) · [Cambridge source](../Race%20Files/Cambridge%20Half%20Marathon/Quarter%20Marathon%20Results%20-%202025.csv#L187)

**Recommended fix and test.** Display organiser-published places in the overall official view. Resolve the deep-link page from the retained row's index. Compute percentages from the represented field and label that basis, or omit percentages when field coverage makes them misleading. Test gaps, shared places, a last-page result and the alternate-clock view.

### 3. High · Auckland conversion silently drops distinct source entries

The converter filters on name and official seconds. The 2019 Auckland Half source includes two Andrew McMillan finishes at 3:10:12, with distinct bibs, published places and gender categories. The row at place 4805, bib 14288, disappears. The 2014 and 2022 Auckland marathons each lose another distinct-bib source row. The three drops were reproduced in memory. The data establish that the entries are distinct source rows. Their real-world identities remain unverified. [Deduplication](../scripts/csvToJson.mjs#L167) · [2019 half source](../Race%20Files/Auckland%20Marathon/Auckland%20Marathon%20-%20Half%20Results%20-%202019.csv#L4805) · [2014 marathon source](../Race%20Files/Auckland%20Marathon/Auckland%20Marathon%20-%20Marathon%20Results%20-%202014.csv#L2173) · [2022 marathon source](../Race%20Files/Auckland%20Marathon/Auckland%20Marathon%20-%20Marathon%20Results%20-%202022.csv#L1052)

**Recommended fix and test.** Retain entries with distinct source identifiers, bibs or published places. Report ambiguous duplicates and record each deliberate collapse. Test distinct-bib ties and exact duplicate lines, then check the other road and trail converters for the same pattern.

### 4. High · The top-level Results and Records pages contradict the archive

The Results page lists Oska Inkster-Baynes as first in the 2026 Christchurch Marathon at 2:20:20. Both the tracked organiser export and the archive put Taishiro Kawano first at 2:24:19. The Records page calls Ingrid Cree's 2:46:47 the current Hawke's Bay women's marathon mark. The race page shows Alice Mason's 2:45:44 in 2026 and identifies Cree's time as the previous mark. Both indexes use hard-coded lists independent of the race pages. [Results list](../src/pages/Results.tsx#L7) · [Christchurch source](../Race%20Files/Christchurch%20Marathon/Christchurch%20Marathon%20-%20Marathon%20Results%20-%202026.csv#L2) · [Records list](../src/pages/Records.tsx#L17) · [Hawke's Bay record](../src/data/raceMeta.ts#L638)

**Recommended fix and test.** Populate the recent-results selection from corrected edition rows and the records index from approved race-page marks. Keep labels for confirmed course records and fastest performances on file. Assert that index entries agree with their destination editions for athlete, place, time and record status.

### 5. Medium · Links can open the wrong distance or trail edition

Year-search routes omit the road distance and append another `?` to trail routes that already contain a query. Auckland Half 2026 opens the marathon tab. Tarawera Miler year links contain `?sub=miler?year=2026`. Road athlete-history links also omit distance, and the road profile only reapplies the initial distance when the race slug changes. [Race directory](../src/data/raceDirectory.ts#L46) · [Trail routes](../src/data/raceDirectory.ts#L129) · [Year search](../src/components/InlineSearch.tsx#L110) · [Athlete history](../src/pages/AthleteProfile.tsx#L633) · [Road route state](../src/pages/RaceProfile.tsx#L47)

**Recommended fix and test.** Build edition URLs from registered event identifiers and synchronise the existing race page with the selected URL. Test a non-default road distance, an older trail edition and back/forward navigation within one race family.

## 2. Potential data-integrity risks

### 6. Medium · A correction can survive replacement of its target row

The builder checks for a unique match on edition, published place and seconds. It has no structured check for the expected original bib or field value. Replacing the Waterfront 2024 10k row at place 264 with a synthetic runner at the same place and time still applied the real correction to the synthetic row. This is a reproduced failure mode. I found no evidence of a current mistargeted correction. [Target matching](../scripts/buildResultStatus.mjs#L69) · [Example correction](../src/data/resultCorrections.json#L16)

**Recommended fix and test.** Bind value-changing corrections to expected source values or an auditable row fingerprint. Require review on a mismatch. Test replacement at the same place and time, an unchanged row in a reordered file, and an exact tie.

## 3. Weak or missing automated safeguards

### 7. Medium · The strict gate can admit new findings

The strict audit compares counts per check. Closing one finding and introducing another under the same check leaves the total unchanged. The default build runs generation and the archive audit. Lint, type checking and tests are separate commands, and the repository has no checked-in CI. Current unit tests cover status and the second clock. Search details, official places and public artifact redaction lack equivalent integration checks. [Strict comparison](../scripts/auditArchive.mjs#L397) · [Build scripts](../package.json#L6) · [Status tests](../scripts/tests/resultStatus.test.mjs#L16)

**Recommended fix and test.** Track accepted findings by check and target and add a clean-build release job. Assert that a newly affected target fails even when the total holds steady. Include checks for a withheld name, an ambiguous profile link and a gapped official leaderboard against the release artifacts.

## 4. Performance and usability improvements

### 8. Medium · Global search and result sorting have keyboard barriers

The browser accessibility tree exposes global search suggestions as text. The suggestion, race and finisher rows are click-only elements. The overlay has no dialog semantics or focus containment. Full Results sort headers are also click-only. The search input is reachable, but its primary actions lack keyboard equivalents. This is a confirmed interaction defect. [Global search markup](../src/components/SearchOverlay.tsx#L194) · [Finisher actions](../src/components/SearchOverlay.tsx#L246) · [Full Results sorting](../src/components/FullResultsOverlay.tsx#L216)

**Recommended fix and test.** Use links for navigation, buttons for expansion and sorting, and a named dialog with focus entry, containment and return. Verify keyboard-only open, search, expand, navigate, sort and close at desktop and narrow widths.

### 9. Low · Every route ships in the initial bundle

An in-memory production build emitted one 646 kB JavaScript bundle, 176 kB gzipped, with all 14 page modules and no dynamic imports. It includes Compare, Calculator and Athlete Report on the initial load. Bundle shape and size are confirmed. The effect on interaction time has not been measured. [Eager route imports](../src/App.tsx#L18)

**Recommended fix and test.** Load the heavier routes on demand and keep the existing data sharding. Compare homepage transfer and interaction time under mobile throttling, then test cold deep links and route-load failure handling.

## 5. Security and privacy concerns

### 10. High · Name redaction happens after the release asset reaches the browser

The current tree still has 11 email-like name fields in public result JSON. Nine values changed between revisions and still contain address-shaped text. I did not verify ownership or deliverability of those replacement values. Status regeneration also flags all 11 for withholding after the affected Auckland sources are reconverted. On the original revision, a direct local HTTP request returned the raw field while the race page showed the bib-only label. The current configuration uses the same client-side withholding path. The publication gap is confirmed. Exposure of a current private mailbox and the state of any existing live deployment remain unverified. The build audit counts UI withholding as handled. [Result loader](../src/data/logsDataExt.ts#L21) · [Status application](../src/lib/resultStatus.mjs#L95) · [Audit treatment](../scripts/auditArchive.mjs#L202) · [Deployment rewrite](../vercel.json#L2)

**Recommended fix and test.** Keep sensitive source values in restricted storage and publish a redacted projection that preserves the finish, bib, place and time. Scan the built files and direct preview responses to verify that withheld inputs are absent from result JSON, search shards and public provenance. Check old deployments and repository history if private data were previously published.

### 11. Low · Two lockfile entries are in published advisory ranges

React Router resolves to 6.30.1 and Vite to 5.4.20. The cited React Router advisory requires untrusted input to reach navigation. The cited Vite advisory requires a Windows development server exposed to the network. The checked-in launcher uses localhost. The version matches are confirmed and public-deployment applicability remains unverified. [React Router lock entry](../package-lock.json#L5455) · [Vite lock entry](../package-lock.json#L6300) · [Local launcher](../launch.bat#L15) · [React Router advisory](https://github.com/remix-run/react-router/security/advisories/GHSA-9jcx-v3wj-wh4m) · [Vite advisory](https://github.com/vitejs/vite/security/advisories/GHSA-93m4-6634-74q7)

**Recommended fix and test.** Upgrade to releases that clear applicable advisories. Verify resolved versions from a fresh install and rerun navigation and production-build smoke checks.

## 6. Areas to preserve

- **Source provenance and corrections.** Retain organiser-published places and clocks and keep corrections sourced and reversible. Apply privacy decisions before publication. [Display standard](display-standard.md#L32) · [Correction policy](proposal-result-corrections.md#L98)
- **Conservative identity review.** Retain the same-edition merger guard, shared-name disclosure and manual fuzzy review. Repair the links without bulk identity changes. [Merge guard](../scripts/buildAthleteCanon.mjs#L147) · [Fuzzy review](../scripts/buildAthleteCanon.mjs#L650)
- **Performance eligibility.** Keep unverified finishes in histories while excluding them from road PBs and derived top performances. Preserve separate course eras and contingency handling for trail. [PB eligibility](../scripts/buildAthleteCanon.mjs#L545) · [Race insights](../scripts/buildRaceInsights.mjs#L181) · [Trail records](../src/pages/TrailRaceProfile.tsx#L626)
- **Sharded retrieval and reproducible reference data.** Retain on-demand search detail and the validated derivation from archived WMA workbooks. [Search design](../src/lib/searchIndex.ts#L8) · [WMA derivation](../scripts/buildWmaTables.mjs#L19)

## Prioritised action plan

| Priority | Work |
| --- | --- |
| Must fix before public launch | Verify name redaction in the actual public artifact. Fix result-to-athlete attribution and Kylie Brown search detail. Preserve official places and working position links. Account for the three missing Auckland finish rows and reconcile the public Results and Records indexes. |
| Should fix before public launch | Repair edition URLs and keyboard controls. Bind corrections to expected source values. Gate release on new finding targets and artifact checks. Update affected dependencies. |
| Worth improving later | Split the initial route bundle, measure mobile performance and expand browser coverage across representative road and trail editions. |
| Not worth changing | Preserve organiser positions and clocks, traceable corrections, conservative identity review and records scoped to trail course eras. |
