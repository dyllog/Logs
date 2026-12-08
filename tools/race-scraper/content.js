// Race Results Scraper - Content Script v18 (adds RaceTime NZ)
// Clean DOM scraper - no API interception (blocked by Cloudflare/CSP)

(function () {
  const SITE = detectSite();

  function detectSite() {
    const h = location.hostname;
    if (h.includes('sportsplits.com')) return 'sportsplits';
    if (h.includes('timingsports.com')) return 'timingsports';
    if (h.includes('sporthive.com')) return 'sporthive';
    if (h.includes('raceroster.com')) return 'raceroster';
    if (h.includes('webscorer.com')) return 'webscorer';
    if (h.includes('racesplitter.com')) return 'racesplitter';
    if (h.includes('raceresult.com')) return 'raceresult';
    if (h.includes('thetimingteamresults.co.nz')) return 'timingteam';
    if (h.includes('runningevents.co.nz')) return 'runningevents';
    if (h.includes('werun.nz')) return 'runningevents';
    if (h.includes('barefootsport.co.nz') || h.includes('onetime.sport')) return 'onetime';
    if (h.includes('bgm.nz')) return 'bgm';
    if (h.includes('active.com')) return 'active';
    if (h.includes('racetimenz.com')) return 'racetime';
    return 'generic';
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.action === 'ping') { sendResponse({ ok: true, site: SITE, url: location.href }); return true; }
    if (msg.action === 'scrape') {
      if (SITE === 'raceresult') {
        // preferDom: set once "show all" has expanded the full field into the DOM.
        // The RRPublish API is unreliable per-event, so read the rendered table directly.
        if (msg.preferDom) {
          try {
            const r = scrapeRaceResultDOM(msg.contestHint || null);
            sendResponse({ ok: true, results: r, site: SITE, count: r.length, debug: r._rrDebug || null });
          }
          catch (e) { sendResponse({ ok: false, error: e.message }); }
          return true;
        }
        scrapeRaceResultAsync(msg.contestHint || null)
          .then(r => sendResponse({ ok: true, results: r, site: SITE, count: r.length, debug: r._rrDebug || null }))
          .catch(e => sendResponse({ ok: false, error: e.message }));
      } else if (SITE === 'active') {
        // ACTIVE renders only the "Top 10" into the DOM — go straight to its JSON API.
        scrapeActiveAsync(msg.contestHint || null)
          .then(r => sendResponse({ ok: true, results: r, site: SITE, count: r.length, debug: r._activeInfo || null }))
          .catch(e => sendResponse({ ok: false, error: e.message }));
      } else if (SITE === 'racetime') {
        // RaceTime NZ is a React app whose table collapses each contest to its
        // top 3 and pages the rest. The whole event comes from one same-origin
        // JSON feed, so read that instead of the DOM.
        scrapeRaceTimeAsync(msg.contestHint || null)
          .then(r => sendResponse({ ok: true, results: r, site: SITE, count: r.length, debug: r._rtInfo || null }))
          .catch(e => sendResponse({ ok: false, error: e.message }));
      } else if (SITE === 'raceroster') {
        // Race Roster is a React SPA: ?page=N is ignored and pagination is a
        // client-side "Load more". Read its same-origin JSON API instead.
        scrapeRaceRosterAsync()
          .then(r => sendResponse({ ok: true, results: r, site: SITE, count: r.length, debug: r._rrrInfo || null }))
          .catch(e => sendResponse({ ok: false, error: e.message }));
      } else if (SITE === 'sporthive') {
        // Sporthive (MYLAPS) renders only 10 rows/page into the DOM — read the
        // MYLAPS results API instead. Falls back to the DOM for any old layout.
        scrapeSporthiveAsync()
          .then(r => sendResponse({ ok: true, results: r, site: SITE, count: r.length, debug: r._shInfo || null }))
          .catch(e => sendResponse({ ok: false, error: e.message }));
      } else {
        try { const r = scrape(); sendResponse({ ok: true, results: r, site: SITE, count: r.length }); }
        catch (e) { sendResponse({ ok: false, error: e.message }); }
      }
      return true;
    }
    if (msg.action === 'scrapeAll') {
      // Try to get ALL results visible on the current page - used after per_page manipulation
      try {
        const r = scrapeAll();
        sendResponse({ ok: true, results: r, count: r.length });
      } catch(e) { sendResponse({ ok: false, error: e.message }); }
      return true;
    }
    if (msg.action === 'setPerPage') {
      // Try to navigate to a version of the page showing more results per page
      const newUrl = setPerPageParam(msg.perPage);
      sendResponse({ ok: true, url: newUrl });
      return true;
    }
    if (msg.action === 'clickNextPage') { sendResponse(clickNextPage()); return true; }
    if (msg.action === 'goToFirstPage') { sendResponse(goToFirstPage()); return true; }
    if (msg.action === 'getRowRange') { sendResponse(getRowRange()); return true; }
    if (msg.action === 'getPageInfo') { sendResponse(getPageInfo()); return true; }
    if (msg.action === 'check429') {
      const body = document.body ? document.body.innerText : '';
      const title = document.title || '';
      const is429 = body.includes('429') || body.toLowerCase().includes('too many requests') || title.includes('429');
      // 404 is NOT a rate limit - it means no more pages
      const is404 = body.toLowerCase().includes('page not found') || body.toLowerCase().includes('not found') || title.includes('404') || body.includes('404');
      const hasTable = document.querySelector('table') !== null;
      const hasResults = document.querySelectorAll('table tbody tr').length > 0;
      const hasSportsplitsResults = document.querySelectorAll('[class*="result"],[class*="row"],[class*="athlete"]').length > 5;
      sendResponse({ is429, is404, hasTable, hasResults: hasResults || hasSportsplitsResults });
      return true;
    }
    if (msg.action === 'debugDom') { sendResponse(debugDom()); return true; }
    if (msg.action === 'expandAll') { sendResponse(expandAllResults(msg.contestHint || null)); return true; }
    if (msg.action === 'getRowCount') { sendResponse({ count: countResultRows() }); return true; }
    if (msg.action === 'selectContest') { sendResponse(selectContest(msg.contestHint)); return true; }
    if (msg.action === 'resolveEventSummary') { sendResponse(resolveEventSummary()); return true; }
  });

  // ── thetimingteamresults.co.nz: event_summary → full result list ────────────
  // /pages/event_summary/NNN/ is a podium landing page (a top-5 table per race),
  // NOT the results — scraping it yields ~30 rows instead of the full field.
  // Each race block links to its own /pages/result_list/NNNN/all/all/. Resolve to
  // the main "… - Run" list, skipping Family/Kids/Team variants.
  function resolveEventSummary() {
    const links = Array.from(document.querySelectorAll('a'))
      .filter(a => /\/result_list\//.test(a.getAttribute('href') || ''));
    if (!links.length) return { ok: false, reason: 'no result_list links on this page' };

    const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
      .filter(h => h.textContent.trim() && !/show all races/i.test(h.textContent));

    // Pair each link with the nearest heading that precedes it
    const races = links.map(a => {
      let heading = '';
      for (const h of headings) {
        if (h.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) {
          heading = h.textContent.replace(/\s+/g, ' ').trim();
        }
      }
      return { url: a.href, heading };
    });

    const isPrimary = h => !/family|kids|junior|school|team/i.test(h);
    const pick = races.find(r => /\brun\b/i.test(r.heading) && isPrimary(r.heading))
              || races.find(r => /\brun\b/i.test(r.heading))
              || races[0];

    return {
      ok: true,
      url: pick.url,
      heading: pick.heading || 'first race',
      others: races.filter(r => r !== pick).map(r => r.heading).filter(Boolean)
    };
  }

  // ── Expand collapsed result lists ("show all N participants" links) ─────────
  // my.raceresult.com renders only the first 10 rows with a "show all" link;
  // this clicks it so the full field is in the DOM before scraping.
  // Link text varies with the event's UI language (?lang=). popup.js forces
  // lang=en, but match the common languages too so a stray locale still works.
  const SHOW_ALL_RE  = /^(show all|mostrar todos|mostrar todo|ver todos|alle anzeigen|afficher tou|mostra tutti|visa alla|toon alle|vis alle)/i;
  const SHOW_MORE_RE = /^(show more|mostrar mais|mostrar m[aá]s|ver mais|mehr anzeigen|afficher plus|mostra altri|visa fler|toon meer|vis mere)$/i;

  function isExpandRow(tr) {
    return Array.from(tr.querySelectorAll('a')).some(a => {
      const t = a.textContent.trim();
      return SHOW_ALL_RE.test(t) || SHOW_MORE_RE.test(t);
    });
  }

  // Split the results table into contest sections. Layouts vary: some events show
  // ONE list (with a contest dropdown), others stack every contest into a single
  // table, each preceded by a 1-cell title row and followed by a "show all N" link.
  function getRaceResultSections() {
    const tables = Array.from(document.querySelectorAll('table'))
      .sort((a, b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length);
    if (!tables.length) return [];
    const table = tables[0];
    const sections = [];
    let cur = null;
    for (const tr of Array.from(table.querySelectorAll('tbody tr'))) {
      const tds = Array.from(tr.querySelectorAll('td'));
      const text = tr.textContent.replace(/\s+/g, ' ').trim();
      if (tds.length >= 3) {
        if (!cur) { cur = { name: '', rows: [], expandLink: null }; sections.push(cur); }
        cur.rows.push(tr);
        continue;
      }
      if (!text) continue;
      if (isExpandRow(tr)) {
        const link = Array.from(tr.querySelectorAll('a')).find(a => SHOW_ALL_RE.test(a.textContent.trim()))
                  || Array.from(tr.querySelectorAll('a')).find(a => SHOW_MORE_RE.test(a.textContent.trim()));
        if (cur && link) cur.expandLink = link;
        continue;
      }
      cur = { name: text, rows: [], expandLink: null }; // 1-cell title row
      sections.push(cur);
    }
    return sections.filter(s => s.rows.length || s.expandLink);
  }

  // Which contest to take when a page stacks several. A hint wins; otherwise
  // default to the half-marathon RUN, skipping walk/kids variants.
  function pickRaceResultSection(sections, hint) {
    if (sections.length <= 1) return sections[0] || null;
    const norm = s => (s || '').toLowerCase().replace(/[\s\-_|]/g, '');
    if (hint) {
      const nh = norm(hint);
      const exact = sections.find(s => norm(s.name) === nh);
      if (exact) return exact;
      const fuzzy = sections.find(s => norm(s.name) && (norm(s.name).includes(nh) || nh.includes(norm(s.name))));
      if (fuzzy) return fuzzy;
    }
    const isRun = s => !/walk/i.test(s.name) && !/kids|junior/i.test(s.name);
    const isHalf = s => /half\s*marathon|21\s*k/i.test(s.name);
    return sections.find(s => isHalf(s) && isRun(s)) || sections.find(s => isRun(s)) || sections[0];
  }

  function expandAllResults(contestHint) {
    // Section-aware: expand only the contest we're going to scrape.
    const sections = getRaceResultSections();
    if (sections.length) {
      const target = pickRaceResultSection(sections, contestHint);
      if (target && target.expandLink) {
        const label = target.expandLink.textContent.trim();
        target.expandLink.click();
        return {
          ok: true,
          clicked: label,
          section: target.name || null,
          sections: sections.map(s => s.name).filter(Boolean)
        };
      }
      if (target && !target.expandLink) {
        return { ok: false, reason: 'contest "' + (target.name || 'results') + '" has no show-all link (already full?)' };
      }
    }
    // Fallback: any show-all/show-more control anywhere on the page
    const candidates = Array.from(document.querySelectorAll('a, span, div, button')).filter(el => {
      if (el.children.length > 1) return false;
      const t = el.textContent.trim();
      return SHOW_ALL_RE.test(t) || SHOW_MORE_RE.test(t);
    });
    if (!candidates.length) return { ok: false, reason: 'no show-all link on page' };
    candidates.sort((a, b) => (SHOW_ALL_RE.test(a.textContent.trim()) ? 0 : 1) - (SHOW_ALL_RE.test(b.textContent.trim()) ? 0 : 1));
    const el = candidates[0];
    const label = el.textContent.trim();
    el.click();
    return { ok: true, clicked: label };
  }

  // ── Select a contest/distance from the dropdown (my.raceresult.com) ─────────
  // Contests (21KM / 10KM / 5KM) share ONE url — the choice is native <select>
  // state, not in the URL. Re-select it at scrape time so each queued job pulls
  // the right field. hint is a label ("10KM") or "idx:N" from the URL hash.
  function selectContest(hint) {
    if (!hint) return { ok: false, reason: 'no contest hint' };
    const norm = s => (s || '').toLowerCase().replace(/[\s\-_.]/g, '');
    const idxM = String(hint).match(/^idx:(\d+)$/);
    const nh = norm(hint);
    const selects = Array.from(document.querySelectorAll('select')).filter(s => s.options && s.options.length >= 2);
    for (const sel of selects) {
      let opt = null;
      if (idxM) {
        opt = sel.options[parseInt(idxM[1])] || null;
      } else {
        const opts = Array.from(sel.options);
        // Prefer an exact normalised match; only then fall back to substring
        opt = opts.find(o => norm(o.text) === nh)
           || opts.find(o => { const nt = norm(o.text); return nt && (nt.includes(nh) || nh.includes(nt)); })
           || null;
      }
      if (!opt) continue;
      const options = Array.from(sel.options).map(o => o.text.trim());
      if (sel.selectedIndex === opt.index) return { ok: true, selected: opt.text.trim(), already: true, options };
      sel.value = opt.value;
      sel.selectedIndex = opt.index;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, selected: opt.text.trim(), already: false, options };
    }
    return {
      ok: false,
      reason: 'no matching contest option',
      selects: selects.map(s => Array.from(s.options).map(o => o.text.trim()))
    };
  }

  function countResultRows() {
    const t = Math.max(document.querySelectorAll('table tbody tr').length, document.querySelectorAll('table tr').length);
    const d = document.querySelectorAll('[class*="MRRResultRow"], [class*="result-row"], [class*="ResultRow"]').length;
    return Math.max(t, d);
  }

  // ── Try to get ALL results at once by manipulating per_page in URL ──────────
  function setPerPageParam(perPage) {
    const u = new URL(location.href);
    // Try common per-page params
    u.searchParams.set('per_page', perPage);
    u.searchParams.set('page', 1);
    return u.toString();
  }

  // ── Scrape everything visible on page (for large-per-page views) ────────────
  function scrapeAll() {
    // Same as scrape but explicitly gets ALL table rows without limit
    return scrape();
  }

  // ── Main scrape router ──────────────────────────────────────────────────────
  function scrape() {
    if (SITE === 'sportsplits') return scrapeSportSplits();
    if (SITE === 'timingsports') return scrapeTimingSports();
    if (SITE === 'timingteam') return scrapeTimingTeam();
    if (SITE === 'runningevents') return scrapeRunningEvents();
    if (SITE === 'onetime') return scrapeOneTime();
    if (SITE === 'bgm') return scrapeBGM();
    if (SITE === 'webscorer') return scrapeWebscorer();
    if (SITE === 'racesplitter') return scrapeRaceSplitter();
    return scrapeGeneric();
  }

  // ── ONETIME platform (events.onetime.sport, events.barefootsport.co.nz) ──────
  // Same system, different branding/columns. Table has NO <thead> — the header
  // is the first <tr> (of <th> cells). Real data rows lead with a numeric
  // position; the DOM also holds hidden 1–3 cell spacer/detail rows, which we
  // skip. Columns vary by event (barefoot: Pos|Bib|Time|Name|Category|Team|
  // Country|City; onetime: Pos|Time|Name|Category|Local). Contests are separate
  // URLs (?round=NNNN); pagination is ?page=N (50/page).
  function scrapeOneTime() {
    const tables = Array.from(document.querySelectorAll('table'))
      .sort((a, b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length);
    if (!tables.length) throw new Error('No results table found on ONETIME page.');
    const table = tables[0];
    const trs = Array.from(table.querySelectorAll('tr'));

    // Header = first row with ≥3 <th> cells (falls back to the first row)
    const headerRow = trs.find(tr => tr.querySelectorAll('th').length >= 3) || trs[0];
    const headers = Array.from(headerRow.querySelectorAll('th, td'))
      .map(h => normaliseOneTimeHeader(h.textContent.trim()));

    const results = [];
    for (const tr of trs) {
      if (tr === headerRow) continue;
      const cells = Array.from(tr.querySelectorAll('td'));
      if (cells.length < 3) continue;                               // skip spacer/detail rows
      if (!/^\d+$/.test(cells[0].textContent.trim())) continue;     // real rows lead with a numeric position
      const obj = {};
      cells.forEach((cell, i) => {
        const key = headers[i] || ('col' + i);
        if (!key || key === 'ignore') return;
        const text = cell.textContent.replace(/\s+/g, ' ').trim();
        if (text) obj[key] = text;
      });
      // Category embeds gender: "(M) 45-54yrs", "20-39yrs Male", "Vet Female Overall 35yrs+"
      if (obj.Category) {
        const g = splitCategoryGender(obj.Category);
        if (g.gender) { obj.Gender = g.gender; obj.Category = g.category; }
      }
      if (obj.Name || obj.Position) results.push(obj);
    }
    if (!results.length) throw new Error('ONETIME: table found but no data rows recognised.');
    return results;
  }

  function normaliseOneTimeHeader(raw) {
    const r = raw.toLowerCase().replace(/\.$/, '').trim();
    const MAP = {
      'pos': 'Position', 'position': 'Position', 'place': 'Position', 'rank': 'Position',
      'bibno': 'Bib', 'bib no': 'Bib', 'bib': 'Bib', 'race no': 'Bib', 'no': 'Bib',
      'finish time': 'Time', 'time': 'Time', 'net time': 'Time', 'chip time': 'Time', 'gun time': 'Time',
      'participant': 'Name', 'name': 'Name', 'athlete': 'Name',
      'category': 'Category', 'cat': 'Category', 'division': 'Category', 'age group': 'Category',
      'team': 'Club', 'club': 'Club',
      'country': 'Nationality', 'nationality': 'Nationality', 'nat': 'Nationality',
      'city': 'City', 'town': 'City', 'local': 'City',
      'gender': 'Gender', 'sex': 'Gender',
    };
    return MAP[r] || raw;
  }

  // Pull the gender out of a category string, returning {gender, category}.
  // Handles "(M) 45-54yrs" and "(F) …" (strip prefix), "20-39yrs Male" /
  // "20-34yrs Female" (strip trailing word), and descriptive strings like
  // "Vet Female Overall 35yrs+" (tag gender, leave the category text intact).
  function splitCategoryGender(cat) {
    let m;
    if (m = cat.match(/^\(([MF])\)\s*(.+)$/i)) return { gender: /m/i.test(m[1]) ? 'Male' : 'Female', category: m[2].trim() };
    if (m = cat.match(/^(.*?)\s+(male|female)$/i)) return { gender: /female/i.test(m[2]) ? 'Female' : 'Male', category: m[1].trim() };
    if (/\bfemale\b/i.test(cat)) return { gender: 'Female', category: cat };
    if (/\bmale\b/i.test(cat)) return { gender: 'Male', category: cat };
    return { gender: null, category: cat };
  }

  // ── bgm.nz (Buller Gorge Marathon — TablePress + DataTables, Divi tabs) ──────
  // Every contest is its own <table class="tablepress">, all present in the DOM
  // at once (only the active Divi tab is visible), with every row already
  // rendered. We read them all in one pass, tagging each row with its Contest
  // (from the Divi tab label). No pagination — single-shot.
  function scrapeBGM() {
    const controls = document.querySelector('.et_pb_tabs_controls');
    const tabNames = controls
      ? Array.from(controls.querySelectorAll('li')).map(li => li.textContent.replace(/\s+/g, ' ').trim())
      : [];
    const tables = Array.from(document.querySelectorAll('table.tablepress'))
      .filter(t => t.querySelectorAll('tbody tr').length > 0);
    if (!tables.length) throw new Error('bgm.nz: no result tables with data found.');

    const results = [];
    const seen = new Set();
    for (const table of tables) {
      // Contest name from the containing Divi tab panel index
      let contest = '';
      const panel = table.closest('.et_pb_tab');
      const pm = panel && (panel.className.match(/et_pb_tab_(\d+)/) || [])[1];
      if (pm !== undefined && pm !== false && tabNames[parseInt(pm)]) contest = tabNames[parseInt(pm)];

      // Skip DataTables' duplicate header/clone tables for the same contest
      const tid = ((table.className.match(/tablepress-id-\d+/) || [])[0] || table.id || '') + '|' + contest;
      if (seen.has(tid)) continue;
      seen.add(tid);

      const headers = Array.from(table.querySelectorAll('thead th'))
        .map(h => normaliseBGMHeader(h.textContent.trim()));

      for (const row of table.querySelectorAll('tbody tr')) {
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length < 3) continue;
        const obj = {};
        if (contest) obj.Contest = contest;
        cells.forEach((cell, i) => {
          const key = headers[i] || ('col' + i);
          if (!key || key === 'ignore') return;
          const text = cell.textContent.replace(/\s+/g, ' ').trim();
          if (text) obj[key] = text;
        });
        // Gender cell is "F: 1" / "M: 3" / "MIX: 1" (gender + rank within gender)
        if (obj.Gender) {
          const m = obj.Gender.match(/^(MIX|M|F|X)\s*:?\s*(\d+)?$/i);
          if (m) {
            const g = m[1].toUpperCase();
            obj.Gender = g === 'F' ? 'Female' : (g === 'M' ? 'Male' : 'Mixed');
            if (m[2]) obj['Gender Position'] = m[2];
          }
        }
        if (obj.Name || obj.Position) results.push(obj);
      }
    }
    if (!results.length) throw new Error('bgm.nz: tables found but no data rows recognised.');
    return results;
  }

  function normaliseBGMHeader(raw) {
    const r = raw.toLowerCase().replace(/\s+/g, ' ').trim();
    const MAP = {
      'place': 'Position', 'pos': 'Position', 'position': 'Position', 'rank': 'Position',
      'name': 'Name', 'participant': 'Name', 'athlete': 'Name', 'team name': 'Name', 'team': 'Name',
      'hometown': 'City', 'city': 'City', 'town': 'City',
      'gender': 'Gender', 'gender : rank': 'Gender', 'gender : place': 'Gender', 'sex': 'Gender',
      'bib #': 'Bib', 'bib#': 'Bib', 'bib': 'Bib', 'bib no': 'Bib', 'bibno': 'Bib', 'race no': 'Bib',
      'time': 'Time', 'finish time': 'Time', 'net time': 'Time', 'chip time': 'Time', 'gun time': 'Time',
      'division rank': 'Category', 'division place': 'Category', 'division': 'Category', 'div': 'Category', 'category': 'Category',
    };
    return MAP[r] || raw;
  }

  // ── Webscorer (webscorer.com) ───────────────────────────────────────────────
  // Server-rendered: the whole field is one HTML table (#RaceTable, class
  // "results-table") on a single page — no pagination, no JS render wait. Cells
  // carry stable semantic classes (r-place, r-bibnumber, r-racername, r-category,
  // r-age, r-gender, r-finish-time, r-difference), so map each cell by its class
  // first — robust to column reordering and to the messy composite "Difference"
  // column (a stack of sel_ddDiffCol spans) which we drop. Fall back to the header
  // label for any column without a known class. The name cell can hold a team in a
  // nested .team-name span → pull it out as Club. URLs: /racedetails?raceid=NNN&
  // did=NNN (one distance) and /racealldetails?raceid=NNN (all distances).
  const WEBSCORER_CELL_MAP = {
    'r-place': 'Position', 'r-rank': 'Position',
    'r-bibnumber': 'Bib', 'r-bib': 'Bib',
    'r-racername': 'Name', 'r-name': 'Name',
    'r-team': 'Club', 'r-teamname': 'Club',
    'r-category': 'Category',
    'r-age': 'Age',
    'r-gender': 'Gender',
    'r-finish-time': 'Time', 'r-time': 'Time', 'r-elapsed': 'Time', 'r-nettime': 'Time',
    'r-distance': 'Race', 'r-pace': 'Pace', 'r-city': 'City',
    'r-difference': 'ignore', 'r-diff': 'ignore', 'r-start-time': 'ignore', 'r-starttime': 'ignore',
  };

  function scrapeWebscorer() {
    const table = document.querySelector('#RaceTable')
      || document.querySelector('table.results-table')
      || Array.from(document.querySelectorAll('table')).sort((a, b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];
    if (!table) throw new Error('Webscorer: no results table found.');

    const headerRow = table.querySelector('thead tr') || table.querySelector('tr');
    const headers = Array.from(headerRow.querySelectorAll('th, td'))
      .map(h => normaliseWebscorerHeader(h.textContent.replace(/\s+/g, ' ').trim()));

    const results = [];
    for (const tr of Array.from(table.querySelectorAll('tbody tr'))) {
      // Skip category/group header rows and blanks — real rows have a place or name cell.
      if (!tr.querySelector('.r-place') && !tr.querySelector('.r-racername')) continue;
      const cells = Array.from(tr.querySelectorAll('td'));
      if (!cells.length) continue;
      const obj = {};
      cells.forEach((td, i) => {
        let field = null;
        for (const c of (td.className || '').trim().split(/\s+/)) { if (WEBSCORER_CELL_MAP[c]) { field = WEBSCORER_CELL_MAP[c]; break; } }
        if (!field) field = headers[i] || ('col' + i);
        if (!field || field === 'ignore') return;
        let text;
        if (field === 'Name') {
          // The name cell may append a team in a nested span — capture it as Club,
          // then read the name without it.
          const clone = td.cloneNode(true);
          const teamEl = clone.querySelector('.team-name, .r-team');
          const team = teamEl ? teamEl.textContent.replace(/\s+/g, ' ').trim() : '';
          clone.querySelectorAll('.team-name, .r-team').forEach(e => e.remove());
          text = clone.textContent.replace(/\s+/g, ' ').trim();
          if (team && !obj.Club) obj.Club = team;
        } else {
          text = td.textContent.replace(/\s+/g, ' ').trim();
        }
        if (text) obj[field] = text;
      });
      // Gender comes as a single letter — normalise to Male/Female to stay
      // consistent with the other scrapers (leave anything else untouched).
      if (obj.Gender) {
        const g = obj.Gender.trim().toUpperCase();
        if (g === 'M' || g === 'MALE' || g === 'MEN') obj.Gender = 'Male';
        else if (g === 'F' || g === 'W' || g === 'FEMALE' || g === 'WOMEN') obj.Gender = 'Female';
      }
      if (obj.Name || obj.Position) results.push(obj);
    }
    if (!results.length) throw new Error('Webscorer: results table found but no data rows recognised.');
    return results;
  }

  function normaliseWebscorerHeader(raw) {
    const r = String(raw).toLowerCase().replace(/\s+/g, ' ').trim();
    // The Difference column's header is a long composite ("Difference % back …").
    if (/^difference/.test(r)) return 'ignore';
    const MAP = {
      'place': 'Position', 'rank': 'Position', 'pos': 'Position', 'position': 'Position',
      'bib': 'Bib', 'bib #': 'Bib', 'bib#': 'Bib', 'bib number': 'Bib',
      'name': 'Name', 'racer': 'Name', 'racer name': 'Name', 'participant': 'Name',
      'category': 'Category', 'cat': 'Category', 'division': 'Category', 'class': 'Category',
      'age': 'Age',
      'gender': 'Gender', 'sex': 'Gender',
      'finish time': 'Time', 'time': 'Time', 'elapsed': 'Time', 'elapsed time': 'Time',
      'chip time': 'Time', 'net time': 'Time', 'gun time': 'Time', 'result': 'Time',
      'distance': 'Race', 'race': 'Race',
      'pace': 'Pace', 'speed': 'Speed',
      'city': 'City', 'hometown': 'City', 'location': 'City',
      'team': 'Club', 'club': 'Club',
      'country': 'Nationality', 'nationality': 'Nationality',
    };
    return MAP[r] || raw;
  }

  // ── sportsplits DOM scraper ─────────────────────────────────────────────────
  function scrapeSportSplits() {
    const r1 = strategyHeaderScan();
    if (r1 && r1.length > 0) return r1;
    const r2 = strategyTable();
    if (r2 && r2.length > 0) return r2;
    const r3 = strategyTimeRows();
    if (r3 && r3.length > 0) return r3;
    throw new Error(
      'No results found. tables=' + document.querySelectorAll('table').length +
      ' tr=' + document.querySelectorAll('tr').length +
      ' time-els=' + Array.from(document.querySelectorAll('*')).filter(e => /^\d{1,2}:\d{2}:\d{2}$/.test(e.textContent.trim())).length
    );
  }

  function strategyHeaderScan() {
    let headerEl = null;
    for (const el of document.querySelectorAll('*')) {
      if (el.children.length < 3 || el.children.length > 12) continue;
      const texts = Array.from(el.children).map(c => c.textContent.trim().toLowerCase());
      if (texts.some(t => ['pos','position','#','rank','place'].includes(t)) &&
          texts.some(t => t.includes('name') || t.includes('athlete')) &&
          texts.some(t => t.includes('time'))) { headerEl = el; break; }
    }
    if (!headerEl) return null;
    const headers = Array.from(headerEl.children).map(c => normaliseHeader(c.textContent.trim()));
    const container = headerEl.parentElement;
    if (!container) return null;
    const dataRows = Array.from(container.children).filter(c => c !== headerEl);
    if (!dataRows.length) return null;
    return dataRows.map(row => {
      const raw = {};
      Array.from(row.children).forEach((cell, i) => { raw[headers[i] || 'col'+i] = cell.textContent.trim(); });
      return parseRow(raw);
    }).filter(r => r.Position !== undefined || r.Name);
  }

  function strategyTable() {
    const tables = Array.from(document.querySelectorAll('table'));
    if (!tables.length) return null;
    const table = tables.sort((a,b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];
    const hEls = table.querySelectorAll('thead th, thead td');
    const headers = hEls.length
      ? Array.from(hEls).map(h => normaliseHeader(h.textContent.trim()))
      : Array.from(table.querySelectorAll('tr:first-child th, tr:first-child td')).map(h => normaliseHeader(h.textContent.trim()));
    const rows = table.querySelectorAll('tbody tr');
    const data = rows.length ? rows : Array.from(table.querySelectorAll('tr')).slice(1);
    return Array.from(data).map(row => {
      const raw = {};
      Array.from(row.querySelectorAll('td')).forEach((td, i) => { raw[headers[i]||'col'+i] = td.textContent.trim(); });
      return parseRow(raw);
    }).filter(r => r.Position !== undefined || r.Name);
  }

  function strategyTimeRows() {
    const timeRe = /\d{1,2}:\d{2}:\d{2}/;
    const candidates = [];
    for (const el of document.querySelectorAll('*')) {
      const direct = Array.from(el.children);
      if (direct.length >= 3 && direct.length <= 12 && direct.some(c => timeRe.test(c.textContent.trim())))
        candidates.push(el);
    }
    if (candidates.length < 2) return null;
    const byParent = {};
    candidates.forEach(el => {
      const pid = el.parentElement ? el.parentElement.tagName + (el.parentElement.className||'').substring(0,30) : 'root';
      if (!byParent[pid]) byParent[pid] = [];
      byParent[pid].push(el);
    });
    const best = Object.values(byParent).sort((a,b) => b.length - a.length)[0];
    return best.map(row => extractByPattern(row)).filter(r => r && (r.Position || r.Name || r.Time));
  }

  function extractByPattern(el) {
    const obj = {};
    Array.from(el.children).forEach(child => {
      const t = child.textContent.trim();
      if (!t || t.length > 80) return;
      if (!obj.Time && /^\d{1,2}:\d{2}:\d{2}$/.test(t)) { obj.Time = t; return; }
      if (!obj.Position && /^\d{1,4}$/.test(t) && parseInt(t) > 0) { obj.Position = parseInt(t); return; }
      if (!obj.Name) {
        const m = t.match(/^([A-Z][A-Z\s\-'.]+?)\s*\(#?(\w+)\)$/i);
        if (m) { obj.Name = m[1].trim(); obj.Bib = m[2]; return; }
        if (/^[A-Z][A-Z\s\-'.]{2,40}$/.test(t)) { obj.Name = t; return; }
      }
      if (!obj.Gender) { const gm = t.match(/^(Male|Female)\s*(?:\((\d+)\))?$/i); if (gm) { obj.Gender = gm[1]; if (gm[2]) obj['Gender Position'] = gm[2]; return; } }
      if (!obj.Category) { const cm = t.match(/^(.+?)\s*\((\d+)\)$/); if (cm && !/^\d{1,2}:\d{2}/.test(t)) { obj.Category = cm[1].trim(); obj['Category Position'] = cm[2]; return; } }
      if (!obj.Nationality && /^[A-Z]{2,3}$/.test(t)) { obj.Nationality = t; }
    });
    return obj;
  }

  // ── timingsports scraper ────────────────────────────────────────────────────
  function scrapeTimingSports() {
    const tables = Array.from(document.querySelectorAll('table'));
    if (!tables.length) throw new Error('No table found.');
    const table = tables.sort((a, b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];
    const hEls = table.querySelectorAll('thead th, thead td');
    const headers = (hEls.length
      ? Array.from(hEls) : Array.from(table.querySelectorAll('tr:first-child th,tr:first-child td')))
      .map(h => normaliseTimingHeader(h.textContent.trim()));
    const rows = table.querySelectorAll('tbody tr');
    const data = rows.length ? rows : Array.from(table.querySelectorAll('tr')).slice(1);
    const results = [];
    Array.from(data).forEach(row => {
      const cells = Array.from(row.querySelectorAll('td'));
      if (cells.length < 3) return;
      const obj = {};
      cells.forEach((cell, i) => {
        const key = headers[i] || 'col'+i;
        if (key === 'ignore') return;
        const text = cell.textContent.trim().replace(/[\u25B6]\s*view/i, '').trim();
        if (text) obj[key] = text;
      });
      if (obj.Name || obj.Position) results.push(obj);
    });
    return results;
  }

  function normaliseTimingHeader(raw) {
    const MAP = {
      '#':'ignore','bib':'Bib','name':'Name','athlete':'Name',
      'finish time':'Time','finishtime':'Time','time':'Time','chip time':'Time','gun time':'Time',
      'place':'Position','pos':'Position','position':'Position','overall':'Position',
      'gender':'Gender','sex':'Gender',
      'g/pl':'Gender Position','gpl':'Gender Position','gender place':'Gender Position',
      'division':'Category','div':'Category','age group':'Category','category':'Category',
      'd/pl':'Category Position','dpl':'Category Position','div place':'Category Position',
      'nationality':'Nationality','nat':'Nationality','country':'Nationality',
      'club':'Club','team':'Club',
    };
    return MAP[raw.toLowerCase().trim()] || raw;
  }


  // ── thetimingteamresults.co.nz scraper ─────────────────────────────────────
  // URL pattern: /pages/result_list/{id}/all/all/
  // Table: Place | Name | Time | Category | Division Place (varies by event)
  // Pagination: URL-based - replace last /all/ segment with page number
  //   e.g. /pages/result_list/841/all/all/ -> /pages/result_list/841/all/2/
  function scrapeTimingTeam() {
    // Try standard table first
    const tables = Array.from(document.querySelectorAll('table'));
    if (tables.length > 0) {
      const table = tables.sort((a,b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];
      const hEls = table.querySelectorAll('thead th, thead td');
      const headers = hEls.length
        ? Array.from(hEls).map(h => normaliseTimingTeamHeader(h.textContent.trim()))
        : Array.from(table.querySelectorAll('tr:first-child th, tr:first-child td')).map(h => normaliseTimingTeamHeader(h.textContent.trim()));
      const rows = table.querySelectorAll('tbody tr');
      const data = rows.length ? rows : Array.from(table.querySelectorAll('tr')).slice(1);
      if (data.length > 0) {
        const results = Array.from(data).map(row => {
          const cells = Array.from(row.querySelectorAll('td, th'));
          if (cells.length < 2) return null;
          const obj = {};
          cells.forEach((cell, i) => {
            const key = headers[i] || 'col' + i;
            if (key === 'ignore') return;
            const text = cell.textContent.trim();
            if (text) obj[key] = text;
          });
          return (obj.Name || obj.Position) ? obj : null;
        }).filter(Boolean);
        if (results.length > 0) return results;
      }
    }

    // Fallback: look for result rows by structure (Place + Name pattern)
    const rows = [];
    // Look for elements containing ordinal place (1st, 2nd, 3rd, 4th...)
    const placeRe = /^(\d+)(st|nd|rd|th)$/i;
    document.querySelectorAll('tr, [class*="row"], [class*="result"]').forEach(el => {
      const cells = Array.from(el.querySelectorAll('td, th, [class*="cell"]'));
      if (cells.length < 2) return;
      const texts = cells.map(c => c.textContent.trim());
      const hasPlace = texts.some(t => placeRe.test(t) || /^\d+$/.test(t));
      const hasName = texts.some(t => t.length > 3 && /^[A-Z]/.test(t) && !/^\d/.test(t));
      if (hasPlace && hasName) {
        const obj = {};
        texts.forEach((t, i) => {
          if (placeRe.test(t)) obj.Position = t.replace(/(st|nd|rd|th)$/i, '');
          else if (/^\d+$/.test(t) && !obj.Position) obj.Position = t;
          else if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(t)) obj.Time = t;
          else if (t.length > 2 && /^[A-Z]/.test(t) && !obj.Name) obj.Name = t;
          else if (t) obj['col'+i] = t;
        });
        if (obj.Name || obj.Position) rows.push(obj);
      }
    });
    if (rows.length > 0) return rows;
    throw new Error('No results found on thetimingteamresults page');
  }

  // Convert ordinal position "1st" -> "1", "2nd" -> "2" etc in data values
  function cleanTimingTeamValue(key, val) {
    if (key === 'Position') return val.replace(/(st|nd|rd|th)$/i, '');
    return val;
  }

  function normaliseTimingTeamHeader(raw) {
    const r = raw.toLowerCase().trim();
    const MAP = {
      'place': 'Position', 'pos': 'Position', 'position': 'Position', 'rank': 'Position', '#': 'Position',
      'name': 'Name', 'athlete': 'Name', 'participant': 'Name',
      'time': 'Time', 'finish time': 'Time', 'net time': 'Time', 'chip time': 'Time', 'gun time': 'Time',
      'gender': 'Gender', 'sex': 'Gender',
      'category': 'Category', 'division': 'Category', 'age group': 'Category', 'cat': 'Category',
      'division place': 'Category Position', 'cat place': 'Category Position', 'div place': 'Category Position',
      'gender place': 'Gender Position', 'gender pos': 'Gender Position',
      'nationality': 'Nationality', 'country': 'Nationality', 'nat': 'Nationality',
      'club': 'Club', 'team': 'Club', 'bib': 'Bib', 'bib no': 'Bib', 'race no': 'Bib',
    };
    return MAP[r] || raw;
  }


  // ── results.runningevents.co.nz ─────────────────────────────────────────────
  // Table: # | Bib | NAME | Time | Place | Gender | G/Pl | Division | D/Pl | View
  // Cells contain badges/icons — must extract text carefully, ignoring SVG/img nodes
  function scrapeRunningEvents() {
    const tables = Array.from(document.querySelectorAll('table'));
    if (!tables.length) throw new Error('No table on runningevents page. Try scrolling down first.');

    const table = tables.sort((a,b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];

    // Get headers from thead or first row
    let hEls = Array.from(table.querySelectorAll('thead th, thead td'));
    if (!hEls.length) hEls = Array.from(table.querySelectorAll('tr:first-child th, tr:first-child td'));
    const headers = hEls.map(h => {
      const clone = h.cloneNode(true);
      clone.querySelectorAll('svg, [class*="sort"], [class*="icon"], [class*="arrow"]').forEach(el => el.remove());
      return normaliseRunningEventsHeader(clone.textContent.trim());
    });

    const bodyRows = table.querySelectorAll('tbody tr');
    const data = bodyRows.length ? Array.from(bodyRows) : Array.from(table.querySelectorAll('tr')).slice(1);
    if (!data.length) throw new Error('Table found but no rows');

    return data.map(row => {
      const cells = Array.from(row.querySelectorAll('td'));
      if (cells.length < 3) return null;
      const obj = {};
      cells.forEach((cell, i) => {
        const key = headers[i] || 'col' + i;
        if (key === 'ignore') return;
        // Extract only direct text nodes, skip icons/badges/images
        const text = extractCellText(cell);
        if (text) obj[key] = text;
      });
      return (obj.Name || obj.Position || obj.Bib) ? obj : null;
    }).filter(Boolean);
  }

  // Extract clean text from a cell, ignoring SVG icons, img tags, and badge elements
  function extractCellText(cell) {
    // Clone so we don't mutate the DOM
    const clone = cell.cloneNode(true);
    // Remove SVG, img, button elements
    clone.querySelectorAll('svg, img, button, .btn, [class*="icon"], [class*="trophy"], [class*="medal"]').forEach(el => el.remove());
    const text = clone.textContent.replace(/\s+/g, ' ').trim();
    // For Gender column: extract just M/F or Male/Female, strip badge noise
    const genderMatch = text.match(/^(Male|Female|M|F)$/i);
    if (genderMatch) return genderMatch[1];
    return text;
  }

  function normaliseRunningEventsHeader(raw) {
    const r = raw.toLowerCase().trim();
    const MAP = {
      '#': 'Position', 'pos': 'Position', 'place': 'Position', 'overall': 'Position', 'rank': 'Position',
      'bib': 'Bib', 'bib no': 'Bib', 'name': 'Name', 'athlete': 'Name',
      'time': 'Time', 'finish time': 'Time', 'net time': 'Time', 'chip time': 'Time', 'gun time': 'Time',
      'gender': 'Gender', 'sex': 'Gender', 'm/f': 'Gender',
      'g/pl': 'Gender Position', 'gender pos': 'Gender Position', 'gender place': 'Gender Position',
      'division': 'Category', 'div': 'Category', 'age group': 'Category', 'category': 'Category',
      'd/pl': 'Category Position', 'div place': 'Category Position',
      'nationality': 'Nationality', 'nat': 'Nationality',
      'club': 'Club', 'team': 'Club',
      'view': 'ignore', 'action': 'ignore', '': 'ignore',
    };
    return MAP[r] || raw;
  }

  // ── Generic fallback ────────────────────────────────────────────────────────
  function scrapeGeneric() { return strategyTable() || strategyTimeRows() || []; }

  // ── ACTIVE Results (resultscui.active.com) ──────────────────────────────────
  // The page is an SPA that only renders the "Top 10" view into the DOM, so the
  // DOM is useless for scraping. It's backed by a same-origin JSON API:
  //   /api/results/events/{slug}                → event config (routes + groups)
  //   /api/results/events/{slug}/participants   → results (limit capped at 100)
  // Each route = a Course (21km Run, 10km Walk, …); each route's "Overall - …"
  // group is the full field for that course. Results come back in finishing
  // order with no rank field, so Position = offset + index + 1.
  async function scrapeActiveAsync(contestHint) {
    const slug = (location.pathname.match(/\/events\/([^/?#]+)/) || [])[1];
    if (!slug) throw new Error('ACTIVE: could not read the event slug from the URL.');

    const ev = await fetchActiveJson('/api/results/events/' + encodeURIComponent(slug));
    const routes = (ev && ev.routes) || [];
    if (!routes.length) throw new Error('ACTIVE: no courses found for this event.');

    const route = pickActiveRoute(routes, contestHint);
    const group = (route.groups || []).find(g => /^overall\s*-/i.test(g.name || ''))
               || (route.groups || [])[0];
    if (!group) throw new Error('ACTIVE: no division found for course "' + route.name + '".');

    const LIMIT = 100; // API rejects limit > 100
    const rows = [];
    let offset = 0, total = Infinity;
    while (offset < total && offset < 50000) {
      const qs = 'groupId=' + group.id + '&routeId=' + route.id + '&offset=' + offset + '&limit=' + LIMIT;
      const page = await fetchActiveJson('/api/results/events/' + encodeURIComponent(slug) + '/participants?' + qs);
      const items = (page && page.items) || [];
      if (page && page.meta && page.meta.totalCount != null) total = page.meta.totalCount;
      if (!items.length) break;
      items.forEach((p, i) => rows.push(mapActiveRow(p, offset + i + 1, route.name)));
      offset += items.length;
      if (items.length < LIMIT) break;
    }
    if (!rows.length) throw new Error('ACTIVE: the API returned no participants for "' + route.name + '".');

    rows._activeInfo = 'Course "' + route.name + '" — ' + rows.length +
      (total !== Infinity ? ' of ' + total : '') + ' results.' +
      (routes.length > 1 ? ' Other courses: ' + routes.filter(r => r !== route).map(r => r.name).join(', ') : '');
    return rows;
  }

  // Choose which course to scrape: an explicit hint wins; otherwise default to
  // the half-marathon RUN (named "21km Run" or "Half marathon" depending on the
  // year), skipping walk and kids events.
  function pickActiveRoute(routes, hint) {
    const norm = s => (s || '').toLowerCase().replace(/[\s\-_|]/g, '');
    if (hint) {
      const nh = norm(hint);
      const exact = routes.find(r => norm(r.name) === nh);
      if (exact) return exact;
      const fuzzy = routes.find(r => norm(r.name).includes(nh) || nh.includes(norm(r.name)));
      if (fuzzy) return fuzzy;
    }
    const isRun = r => !/walk/i.test(r.name) && !/kids|dash/i.test(r.name);
    const isHalf = r => /half\s*marathon|21\s*k/i.test(r.name);
    return routes.find(r => isHalf(r) && isRun(r)) || routes.find(r => isRun(r)) || routes[0];
  }

  function mapActiveRow(p, position, courseName) {
    const person = p.person || {};
    const fr = p.finalResult || {};
    const addr = person.address || {};
    const obj = {
      Position: String(position),
      Bib: p.bib || '',
      Name: [person.firstName, person.lastName].filter(Boolean).join(' ').trim(),
    };
    const time = isoDurationToClock(fr.finalResult || fr.chipTimeResult || fr.gunTimeResult);
    if (time) obj.Time = time;
    if (person.gender) obj.Gender = person.gender;
    if (person.age != null && person.age !== '') obj.Age = String(person.age);
    if (fr.displayPace) obj.Pace = fr.displayPace;
    if (addr.city) obj.City = addr.city;
    if (addr.country) obj.Nationality = addr.country;
    if (fr.disqualified) obj.Status = 'DQ';
    if (courseName) obj.Course = courseName;
    return obj;
  }

  // "PT1H10M27.45S" → "01:10:27"
  function isoDurationToClock(d) {
    if (!d) return '';
    const m = /^P(?:\d+D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?)?$/.exec(d);
    if (!m) return '';
    const h = parseInt(m[1] || 0, 10), mi = parseInt(m[2] || 0, 10), s = Math.floor(parseFloat(m[3] || 0));
    return [h, mi, s].map(n => String(n).padStart(2, '0')).join(':');
  }

  async function fetchActiveJson(url) {
    const res = await fetch(url, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('ACTIVE API returned ' + res.status + ' for ' + url.split('?')[0]);
    return res.json();
  }

  // ── RaceTime NZ (racetimenz.com) ─────────────────────────────────────────────
  // Taupō Marathon's results moved here in 2026. The page is a React SPA
  // (results at /events/{eventId}/results); every contest of the event is
  // served at once by
  //   /api/event-results/{eventId}
  //     → { data: [row…], fieldMapping: [{label, apiField}…], tabs: [...], cachedAt }
  // Row keys are raceresult-style field names ("AUTORANK.p", "{Selector}.CHIP",
  // "AGEGROUP.NAME") which can differ per event, so each column is found by its
  // DISPLAY LABEL in fieldMapping, with the 2026 Taupō names as a fallback.
  //
  // NON-FINISHERS ARE RANKED. Runners who stopped are given places after the
  // finishers, ordered by the furthest split they reached, and their "Time" is
  // the time at that split (2026 marathon: places 536–561 stopped at 41.6 km,
  // 31 km, … or never left the start). The "Last Split" column is exported so
  // they can be told apart: only "Finish" is a finish.
  //
  // contestHint (the Contest dropdown at add-time) picks one contest. With no
  // hint — the page showing all contests — every contest is exported, with a
  // Contest column.
  async function scrapeRaceTimeAsync(contestHint) {
    const eventId = (location.pathname.match(/\/events\/([^/?#]+)/) || [])[1];
    if (!eventId) throw new Error('RaceTime: could not read the event id from the URL (expected /events/{id}/results).');

    const res = await fetch('/api/event-results/' + encodeURIComponent(eventId), { credentials: 'same-origin' });
    if (res.status === 404) throw new Error('RaceTime: no results published for event ' + eventId + '.');
    if (!res.ok) throw new Error('RaceTime: results feed returned ' + res.status + '.');
    const feed = await res.json();

    // Rows: the top-level data, or every tab's data if the top level is empty.
    let data = Array.isArray(feed.data) ? feed.data : [];
    let mapping = Array.isArray(feed.fieldMapping) ? feed.fieldMapping : [];
    if (!data.length && Array.isArray(feed.tabs)) {
      for (const t of feed.tabs) {
        if (Array.isArray(t.data)) data = data.concat(t.data);
        if (!mapping.length && Array.isArray(t.fieldMapping)) mapping = t.fieldMapping;
      }
    }
    if (!data.length) throw new Error('RaceTime: the results feed is empty for event ' + eventId + '.');

    const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const byLabel = {};
    mapping.forEach(f => { if (f && f.label && f.apiField) byLabel[norm(f.label)] = f.apiField; });
    const field = (labels, fallback) => {
      for (const l of labels) if (byLabel[norm(l)]) return byLabel[norm(l)];
      return fallback;
    };
    const F = {
      place:    field(['Place', 'Position', 'Rank'], 'AUTORANK.p'),
      bib:      field(['Bib'], 'BIB'),
      name:     field(['Name'], 'DisplayName'),
      gender:   field(['Gender'], 'GenderMF'),
      gPlace:   field(['Gender Place'], 'GenderRank.p'),
      cat:      field(['AG', 'Age Group', 'Category'], 'AGEGROUP.NAME'),
      cPlace:   field(['AG Place', 'Category Place'], 'AgeGroupRank.p'),
      club:     field(['Team/Club', 'Club', 'Team'], 'CLUB'),
      time:     field(['Time', 'Finish Time', 'Chip Time'], '{Selector}.CHIP'),
      last:     field(['lastsplit', 'Last Split'], '{Selector}.LABEL'),
      contest:  field(['Contest'], '__contest__'),
    };
    const known = new Set(Object.values(F).concat(['ID', 'NATION.FLAG']));
    // Intermediate splits. Taken from the ROW KEYS, not fieldMapping: Taupō
    // 2026's mapping names "41.6" where the rows hold "41.6km", and labels the
    // "21km" key as "20.6km", so a mapping-driven list silently drops columns.
    // A key's mapping label is used only when it carries a unit; otherwise the
    // key itself. Ordered by distance.
    const splitKeys = [...new Set(data.flatMap(r => Object.keys(r)))]
      .filter(k => !known.has(k) && /^\d+(\.\d+)?\s*(km|k|mi)$/i.test(k));
    const splits = splitKeys
      .map(k => {
        const f = mapping.find(m => m && m.apiField === k);
        const lab = f && /\d\s*(km|mi)\b/i.test(f.label) ? f.label : k;
        return { apiField: k, label: lab, d: parseFloat(k) };
      })
      .sort((a, b) => a.d - b.d);

    const contests = [...new Set(data.map(r => r[F.contest]).filter(Boolean))];
    let chosen = null;
    if (contestHint && !/^all\b/i.test(contestHint)) {
      const nh = norm(contestHint);
      chosen = contests.find(c => norm(c) === nh) || contests.find(c => norm(c).includes(nh) || nh.includes(norm(c)));
      if (!chosen) throw new Error('RaceTime: no contest matches "' + contestHint + '". Contests: ' + contests.join(', '));
    }

    const placeNum = v => { const m = String(v || '').match(/^\s*(\d+)/); return m ? parseInt(m[1], 10) : null; };
    const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
    // "{DE:Moderator|EN:17.6km|IT:Annunciatore}" → "17.6km"; no EN → first value.
    const label = v => {
      const s = clean(v);
      const m = s.match(/^\{(.*)\}$/);
      if (!m) return s;
      const parts = m[1].split('|').map(p => p.split(':'));
      const en = parts.find(p => p[0] === 'EN');
      return clean((en || parts[0]).slice(1).join(':'));
    };
    const genderWord = g => /^m$/i.test(g) ? 'Male' : /^f$/i.test(g) ? 'Female' : clean(g);

    const picked = data.filter(r => !chosen || r[F.contest] === chosen);
    // Published order: by contest (feed order), then place; unplaced last.
    const order = new Map(contests.map((c, i) => [c, i]));
    picked.sort((a, b) => {
      const ca = order.get(a[F.contest]) ?? 0, cb = order.get(b[F.contest]) ?? 0;
      if (ca !== cb) return ca - cb;
      const pa = placeNum(a[F.place]), pb = placeNum(b[F.place]);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return pa - pb;
    });

    const rows = picked.map(r => {
      const p = placeNum(r[F.place]);
      const o = {
        Position: p === null ? '' : String(p),
        Name: clean(r[F.name]),
        Bib: clean(r[F.bib]),
        Time: clean(r[F.time]),
        Category: clean(r[F.cat]),
        'Category Position': placeNum(r[F.cPlace]) === null ? '' : String(placeNum(r[F.cPlace])),
        Gender: genderWord(r[F.gender]),
        'Gender Position': placeNum(r[F.gPlace]) === null ? '' : String(placeNum(r[F.gPlace])),
        'Team/Club': clean(r[F.club]),
        'Last Split': label(r[F.last]),
      };
      splits.forEach(f => { o[clean(f.label)] = clean(r[f.apiField]); });
      if (!chosen) o.Contest = clean(r[F.contest]);
      return o;
    });

    const finished = rows.filter(r => /^finish/i.test(r['Last Split'])).length;
    rows._rtInfo = (chosen ? 'Contest "' + chosen + '"' : 'All ' + contests.length + ' contests') +
      ' — ' + rows.length + ' rows, ' + finished + ' finished; the rest stopped early or did not start ' +
      '(see Last Split).' + (feed.cachedAt ? ' Feed cached ' + feed.cachedAt + '.' : '') +
      (chosen && contests.length > 1 ? ' Other contests: ' + contests.filter(c => c !== chosen).join(', ') : '');
    return rows;
  }

  // ── Race Roster (results.raceroster.com) ────────────────────────────────────
  // React SPA. The visible table is responsive (collapses columns at narrow
  // widths) and pages via a "Load more" button that appends batches — the
  // ?page=N in the URL is ignored. Rather than fight the DOM, read the public
  // same-origin JSON API:
  //   1. /v2/api/events/{eventUniqueCode}/sub-events/{subEventId}   → resultEventId
  //   2. /v2/api/result-events/{resultEventId}/sub-events/{subEventId}/results
  //        ?filter_search=&limit=10000   (limit is capped at 10000 server-side;
  //        offset/page params are rejected, but 10000 covers the whole field in
  //        one request for any realistic event, so we pull it in a single shot).
  // Data keys are event-specific (bib, name, custom24513105, division, …), so map
  // each key to its display label via the results' meta.flattenedColumns, then
  // normalise the label to our standard field names.
  async function scrapeRaceRosterAsync() {
    const m = location.pathname.match(/\/events\/([^/]+)\/race\/(\d+)/);
    if (!m) throw new Error('Race Roster: could not read the event/race id from the URL.');
    const eventUniqueCode = m[1], subEventId = m[2];

    const api = path => fetch(location.origin + path, {
      headers: { accept: 'application/json' }, credentials: 'same-origin'
    }).then(r => { if (!r.ok) throw new Error('Race Roster API ' + r.status + ' for ' + path.split('?')[0]); return r.json(); });

    // Step 1: resolve the numeric resultEventId for this sub-event.
    const meta = await api('/v2/api/events/' + eventUniqueCode + '/sub-events/' + subEventId);
    const resultEventId = meta && meta.data && meta.data.resultEventId;
    if (!resultEventId) throw new Error('Race Roster: no resultEventId in the sub-event metadata.');
    const total = (meta.data.resultCount != null) ? meta.data.resultCount : null;

    // Step 2: pull the whole field in one request (server caps limit at 10000).
    const res = await api('/v2/api/result-events/' + resultEventId + '/sub-events/' + subEventId + '/results?filter_search=&limit=10000');
    const rows = (res && res.data) || [];
    // col key → display label, e.g. custom24513105 → "Elapsed", division → "Age Group"
    const labelByCol = {};
    ((res && res.meta && res.meta.flattenedColumns) || []).forEach(c => { if (c && c.col) labelByCol[c.col] = c.label || c.col; });

    const SKIP = new Set(['id', 'advertising', 'initials']); // internal, non-display fields
    const results = [];
    for (const row of rows) {
      const obj = {};
      for (const [key, val] of Object.entries(row)) {
        if (SKIP.has(key)) continue;
        const label = labelByCol[key];
        if (!label) continue;                 // only emit columns the site actually displays
        const field = normaliseRaceRosterHeader(label);
        if (!field || field === 'ignore') continue;
        let text = (val == null ? '' : String(val)).replace(/\s+/g, ' ').trim();
        if (field === 'Position') text = text.replace(/(\d+)(st|nd|rd|th)$/i, '$1'); // "1st" → "1"
        if (text) obj[field] = text;
      }
      // Age Group / division fuses gender as a trailing letter: "20-39 OM",
      // "40-49 VetF", ".WalkOM", "70+ SeaM". Keep the full label as Category
      // (stripping the letter would leave meaningless stubs) and tag the gender.
      if (obj.Category) {
        const g = splitCategoryGender(obj.Category);
        if (g.gender) obj.Gender = g.gender;
        else { const t = obj.Category.match(/([MF])\s*$/); if (t) obj.Gender = /f/i.test(t[1]) ? 'Female' : 'Male'; }
      }
      if (obj.Name || obj.Position) results.push(obj);
    }
    if (!results.length) throw new Error('Race Roster: the API returned no result rows.');
    results._rrrInfo = 'raceroster: ' + results.length + (total != null ? ' of ' + total : '') + ' results via API.';
    return results;
  }

  function normaliseRaceRosterHeader(raw) {
    const r = String(raw).toLowerCase().replace(/\.$/, '').replace(/\s+/g, ' ').trim();
    const MAP = {
      'no': 'Position', 'pos': 'Position', 'position': 'Position', 'place': 'Position',
      'rank': 'Position', 'overall': 'Position', 'overall place': 'Position', 'overall position': 'Position',
      'bib': 'Bib', 'bib no': 'Bib', 'bib number': 'Bib', 'race no': 'Bib',
      'name': 'Name', 'participant': 'Name', 'athlete': 'Name', 'full name': 'Name',
      'elapsed': 'Time', 'elapsed time': 'Time', 'time': 'Time', 'finish': 'Time', 'finish time': 'Time',
      'chip time': 'Time', 'gun time': 'Time', 'net time': 'Time', 'clock time': 'Time',
      'race': 'Race', 'distance': 'Race', 'event': 'Race',
      'age group': 'Category', 'division': 'Category', 'category': 'Category', 'cat': 'Category', 'class': 'Category',
      'gender': 'Gender', 'sex': 'Gender',
      'age': 'Age',
      'city': 'City', 'town': 'City', 'location': 'City',
      'team': 'Club', 'club': 'Club',
      'country': 'Nationality', 'nationality': 'Nationality',
      'pace': 'Pace',
    };
    return MAP[r] || raw;
  }

  // ── Sporthive / MYLAPS (sporthive.com) ──────────────────────────────────────
  // Vue SPA that renders only 10 rows per page into the DOM behind a paginator —
  // useless to scrape directly. It's backed by the MYLAPS results API on a
  // separate host (CORS-open to sporthive.com):
  //   https://eventresults-api.speedhive.com/sporthive/races/{raceId}/participants
  //     ?size=10&page=P&category=ALL_RESULTS
  // Spring-paged response: { content:[…], number, size, totalElements, totalPages,
  // first, last }. **size is capped at 10** and offset isn't supported, so page
  // through with page=0,1,2,… until `last`. category=ALL_RESULTS = the overall
  // field for this race (the raceId in the URL already picks the distance).
  async function scrapeSporthiveAsync() {
    const raceId = (location.pathname.match(/\/race\/(\d+)/) || [])[1];
    // Old/other Sporthive layouts (e.g. results.sporthive.com) — fall back to DOM.
    if (!raceId) return scrapeGeneric();

    const base = 'https://eventresults-api.speedhive.com/sporthive/races/' + raceId + '/participants';
    const SIZE = 10; // API rejects size > 10
    const getPage = async (page) => {
      const r = await fetch(base + '?size=' + SIZE + '&page=' + page + '&category=ALL_RESULTS', { headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('Sporthive API ' + r.status + ' on page ' + page);
      return r.json();
    };

    const results = [];
    let page = 0, totalPages = 1, total = null;
    while (page < totalPages && page < 5000) {
      const data = await getPage(page);
      if (page === 0) { totalPages = data.totalPages || 1; total = data.totalElements; }
      for (const row of (data.content || [])) results.push(mapSporthiveRow(row));
      if (data.last) break;
      page++;
    }
    if (!results.length) throw new Error('Sporthive: the API returned no participants.');
    results._shInfo = 'sporthive: ' + results.length + (total != null ? ' of ' + total : '') + ' results via API (' + totalPages + ' pages).';
    return results;
  }

  function mapSporthiveRow(row) {
    const obj = {};
    if (row.overallPosition != null) obj.Position = String(row.overallPosition);
    if (row.bib) obj.Bib = String(row.bib);
    if (row.name) obj.Name = String(row.name).replace(/\s+/g, ' ').trim();
    if (row.raceCategory) obj.Category = String(row.raceCategory).trim();
    // The API 'gender' field is often "U"; derive from the category ("… Men" /
    // "… Women") when it isn't a clean M/F.
    const cat = obj.Category || '';
    if (row.gender === 'M') obj.Gender = 'Male';
    else if (row.gender === 'F') obj.Gender = 'Female';
    else if (/\b(women|female)\b/i.test(cat)) obj.Gender = 'Female';
    else if (/\b(men|male)\b/i.test(cat)) obj.Gender = 'Male';
    // Two clocks: chip (net) = Time, gun = Gun Time. Trim fractional seconds.
    const chip = fmtSporthiveTime(row.chipTimeOfParticipant);
    const gun = fmtSporthiveTime(row.gunTimeOfParticipant);
    if (chip) obj.Time = chip;
    if (gun) obj['Gun Time'] = gun;
    if (row.city) obj.City = String(row.city).trim();
    if (row.country) obj.Nationality = String(row.country).trim();
    if (row.dsq) obj.Status = 'DQ';
    else if (row.dns) obj.Status = 'DNS';
    return obj;
  }

  // "07:16:29.2600000" → "07:16:29"; "1:23:04" → "01:23:04"; tolerate mm:ss.
  function fmtSporthiveTime(t) {
    if (!t) return '';
    const s = String(t).trim();
    let m = s.match(/(\d{1,2}):(\d{2}):(\d{2})/);
    if (m) {
      const hhmmss = m[1].padStart(2, '0') + ':' + m[2] + ':' + m[3];
      return hhmmss === '00:00:00' ? '' : hhmmss; // all-zero = no time recorded
    }
    m = s.match(/^(\d{1,2}):(\d{2})(?:\.\d+)?$/);
    if (m) return '00:' + m[1].padStart(2, '0') + ':' + m[2];
    return s.split('.')[0];
  }

  // ── RaceSplitter (v1.racesplitter.com — HTTP only) ──────────────────────────
  // Plain server-rendered table (table.participants.sortable): Pos, Bib, Name,
  // Time, ± (delta from winner — dropped), Group. The whole finish field is on one
  // page, no pagination. Cells carry semantic classes (place/bib/name/split/delta/
  // group), so map by class. Position has a trailing dot ("1." → "1"); non-
  // finishers show "-" for place/time (kept, with blank place/time). Group fuses
  // category and gender ("OPEN male", "VET female") — split via splitCategoryGender.
  const RACESPLITTER_CELL_MAP = {
    'place': 'Position', 'rank': 'Position',
    'bib': 'Bib',
    'name': 'Name',
    'split': 'Time', 'time': 'Time',
    'delta': 'ignore',
    'group': 'Group', 'category': 'Group',
  };

  function scrapeRaceSplitter() {
    const table = document.querySelector('table.participants')
      || document.querySelector('table.sortable')
      || Array.from(document.querySelectorAll('table')).sort((a, b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];
    if (!table) throw new Error('RaceSplitter: no results table found.');

    const results = [];
    for (const tr of Array.from(table.querySelectorAll('tbody tr'))) {
      const cells = Array.from(tr.querySelectorAll('td'));
      if (!cells.length) continue;
      const obj = {};
      cells.forEach(td => {
        let field = null;
        for (const c of (td.className || '').trim().split(/\s+/)) { if (RACESPLITTER_CELL_MAP[c]) { field = RACESPLITTER_CELL_MAP[c]; break; } }
        if (!field || field === 'ignore') return;
        let text = td.textContent.replace(/\s+/g, ' ').trim();
        if (field === 'Position') text = text.replace(/\.$/, '').trim();
        if (text === '-' || text === '') return; // missing place/time for non-finishers
        if (field === 'Group') {
          const g = splitCategoryGender(text);
          obj.Category = g.category;
          if (g.gender) obj.Gender = g.gender;
          return;
        }
        obj[field] = text;
      });
      if (obj.Name || obj.Position) results.push(obj);
    }
    if (!results.length) throw new Error('RaceSplitter: results table found but no data rows recognised.');
    return results;
  }

  // ── raceresult.com DOM scraper (after "show all" expansion) ──────────────────
  // my.raceresult.com renders the full field into a normal <table> once the
  // "show all N participants" link is clicked. Read it directly — reliable and
  // complete, unlike the per-event RRPublish API. Columns seen in the wild:
  //   [star] | Place | Bib | Name | Gender (Place) | AG (Place) | Time | Pace | …
  function scrapeRaceResultDOM(contestHint) {
    const tables = Array.from(document.querySelectorAll('table'));
    if (!tables.length) return scrapeGeneric();
    const table = tables.sort((a, b) => b.querySelectorAll('tr').length - a.querySelectorAll('tr').length)[0];

    let hEls = Array.from(table.querySelectorAll('thead th, thead td'));
    if (!hEls.length) hEls = Array.from(table.querySelectorAll('tr:first-child th, tr:first-child td'));
    const headers = hEls.map(h => normaliseRaceResultHeader(h.textContent.trim()));

    // When several contests are stacked in one table, take only the target one —
    // otherwise we'd mix in every other contest's 10-row preview.
    const sections = getRaceResultSections();
    let data, sectionName = null, sectionInfo = null;
    if (sections.length > 1) {
      const target = pickRaceResultSection(sections, contestHint);
      data = target ? target.rows : [];
      sectionName = target && target.name ? target.name : null;
      sectionInfo = 'Contest "' + (sectionName || 'results') + '" — other contests on this page: ' +
        sections.filter(s => s !== target).map(s => s.name).filter(Boolean).join(', ');
    } else {
      const bodyRows = table.querySelectorAll('tbody tr');
      data = bodyRows.length ? Array.from(bodyRows) : Array.from(table.querySelectorAll('tr')).slice(1);
    }

    const results = [];
    for (const row of data) {
      const cells = Array.from(row.querySelectorAll('td'));
      if (cells.length < 3) continue;
      const obj = {};
      cells.forEach((cell, i) => {
        const key = headers[i] || ('col' + i);
        if (!key || key === 'ignore') return;
        const text = cell.textContent.replace(/\s+/g, ' ').trim();
        if (text) obj[key] = text;
      });
      // Split "Male (1)" → Gender + Gender Position, "Male 20-29 Years (1)" → Category + Category Position
      if (obj.Gender) { const m = obj.Gender.match(/^(.*?)\s*\((\d+)\)\s*$/); if (m) { obj.Gender = m[1].trim(); obj['Gender Position'] = m[2]; } }
      if (obj.Category) { const m = obj.Category.match(/^(.*?)\s*\((\d+)\)\s*$/); if (m) { obj.Category = m[1].trim(); obj['Category Position'] = m[2]; } }
      if (obj.Position) obj.Position = obj.Position.replace(/\.$/, '').trim(); // "1." → "1"
      if (sectionName) obj.Contest = sectionName;
      if (obj.Name || obj.Position || obj.Bib) results.push(obj);
    }
    if (!results.length) return scrapeGeneric();
    if (sectionInfo) results._rrDebug = sectionInfo;
    return results;
  }

  function normaliseRaceResultHeader(raw) {
    const r = raw.toLowerCase().trim();
    const MAP = {
      '': 'ignore', '#': 'ignore', 'view': 'ignore', 'action': 'ignore',
      'place': 'Position', 'pos': 'Position', 'position': 'Position', 'rank': 'Position', 'overall': 'Position',
      'bib': 'Bib', 'bib no': 'Bib', 'bib #': 'Bib', 'race no': 'Bib',
      'name': 'Name', 'athlete': 'Name', 'participant': 'Name',
      'time': 'Time', 'finish time': 'Time', 'net time': 'Time', 'nett time': 'Time', 'chip time': 'Time', 'gun time': 'Time',
      'pace': 'Pace',
      'gender (place)': 'Gender', 'gender (pos)': 'Gender', 'gender': 'Gender', 'sex': 'Gender',
      'ag (place)': 'Category', 'ag (pos)': 'Category', 'ag': 'Category', 'age group': 'Category', 'category': 'Category', 'division': 'Category',
      'club': 'Club', 'team': 'Club',
      'nationality': 'Nationality', 'nat': 'Nationality', 'country': 'Nationality',
    };
    return MAP[r] || raw;
  }

  // ── raceresult.com API scraper ───────────────────────────────────────────────
  // raceresult.com uses virtual scrolling — DOM only has ~15 visible rows.
  // Their RRPublish API returns all results as JSON from the same origin.
  //
  // contestHint: passed from popup at job-add time (e.g. "10KM", "Half Marathon",
  //              or "idx:0" if we only captured the hash-based index).
  async function scrapeRaceResultAsync(contestHint) {
    const eventIdMatch = location.pathname.match(/\/(\d+)/);
    if (!eventIdMatch) return scrapeGeneric();
    const eventId = eventIdMatch[1];

    const listNames = [
      'Overall Results', 'Finisher List', 'Results', 'Finishers',
      'Result Lists|My Time Finisher List', 'Overall Results|All',
    ];

    // ── Helper: try every list name for one contest value ─────────────────────
    async function tryContest(contest) {
      for (const listName of listNames) {
        try {
          const qs = new URLSearchParams({ name: listName, lang: 'en' });
          if (contest !== '') qs.set('contest', contest);
          const resp = await fetch(`/${eventId}/RRPublish/data/list?${qs}`, { credentials: 'same-origin' });
          if (!resp.ok) continue;
          if (!(resp.headers.get('content-type') || '').includes('json')) continue;
          const rows = parseRaceResultAPIData(await resp.json());
          if (rows.length > 0) return rows;
        } catch(e) {}
      }
      return null;
    }

    // ── Step 1: fetch config to get contest name→id mapping ──────────────────
    const configContests = []; // [{id:'0', name:'Half Marathon'}, {id:'1', name:'10 KM'}, ...]
    try {
      const cr = await fetch(`/${eventId}/RRPublish/data/config`, { credentials: 'same-origin' });
      if (cr.ok && (cr.headers.get('content-type') || '').includes('json')) {
        let cfg = await cr.json();
        if (Array.isArray(cfg) && cfg[0] === 'data') cfg = cfg[1];
        const arr = (cfg && (cfg.contests || cfg.list || cfg.lists)) || (Array.isArray(cfg) ? cfg : []);
        if (Array.isArray(arr)) {
          arr.forEach((c, i) => configContests.push({
            id: c.id !== undefined ? String(c.id) : String(i),
            name: (c.N || c.name || c.Name || '').trim()
          }));
        }
      }
    } catch(e) {}

    // ── Step 2: resolve contestHint → target contest id ───────────────────────
    let targetId = null;

    if (contestHint) {
      // "idx:N" → direct index from URL hash
      const idxM = contestHint.match(/^idx:(\d+)$/);
      if (idxM) {
        targetId = idxM[1];
      } else if (configContests.length > 0) {
        // Match label (e.g. "10KM") against config names
        const norm = s => s.toLowerCase().replace(/[\s\-_.]/g, '');
        const nl = norm(contestHint);
        const match = configContests.find(c => {
          const cn = norm(c.name);
          return cn === nl || cn.includes(nl) || nl.includes(cn);
        });
        if (match) targetId = match.id;
      }
      // If config didn't help, treat the hint as a label to match numerically
      if (!targetId) {
        const numM = contestHint.match(/(\d+)/);
        if (numM) targetId = numM[1]; // e.g. "10KM" → try contest "10" won't work but harmless
      }
    }

    // Also parse hash as a fallback hint (e.g. #0_B74CAE → idx 0)
    if (!targetId) {
      const hm = location.hash.replace('#', '').match(/^(\d+)(?:_|$)/);
      if (hm) targetId = hm[1];
    }

    // ── Step 3: build priority list of contest ids to try ────────────────────
    const seen = new Set(), ordered = [];
    const add = c => { if (c !== null && c !== undefined && !seen.has(c)) { seen.add(c); ordered.push(c); } };
    add(targetId);                                      // explicit target first
    configContests.forEach(c => add(c.id));             // all config contests in order
    ['0','1','2','3','4','5','6','7','8','9'].forEach(add); // brute force
    add('');                                            // empty = server default (last resort)

    // ── Step 4: try each contest ──────────────────────────────────────────────
    // If we have a target, return it as soon as it has data.
    // If we don't, find the first contest with data.
    for (const contest of ordered) {
      const rows = await tryContest(contest);
      if (!rows || rows.length === 0) continue;

      if (targetId !== null) {
        if (contest === targetId) return rows; // found the explicitly-requested contest
        // Non-target contest returned data — keep trying until we find targetId
        continue;
      }
      return rows; // no target → first result wins
    }

    // ── Step 5: DOM fallback ──────────────────────────────────────────────────
    const domRows = scrapeGeneric();
    if (domRows.length > 0) {
      domRows._rrDebug = 'API not found — DOM only (' + domRows.length + ' visible rows). ' +
        (contestHint ? 'Hint was: "' + contestHint + '"' : 'No contest hint — re-add job from the right contest tab.');
    }
    return domRows;
  }

  function parseRaceResultAPIData(json) {
    if (!json) return [];
    // Unwrap ["data", {...}] envelope
    if (Array.isArray(json) && json[0] === 'data') json = json[1];
    // Find rows array and fields
    let rows = null, fields = null;
    if (json && Array.isArray(json.data)) { rows = json.data; fields = json.fields; }
    else if (json && Array.isArray(json.list)) { rows = json.list; fields = json.fields; }
    else if (Array.isArray(json)) { rows = json; }
    if (!rows || !rows.length) return [];

    // If rows are already objects, normalise keys
    if (rows[0] && typeof rows[0] === 'object' && !Array.isArray(rows[0])) {
      return rows.map(normaliseRaceResultRow).filter(r => r.Name || r.Position);
    }
    // If rows are arrays, use fields for column names
    const fieldNames = (fields || []).map(f => typeof f === 'string' ? f : (f.name || f.label || f.N || ''));
    return rows.map(row => {
      if (!Array.isArray(row)) return normaliseRaceResultRow(row);
      const obj = {};
      fieldNames.forEach((name, i) => { if (row[i] != null) obj[name] = String(row[i]); });
      return normaliseRaceResultRow(obj);
    }).filter(r => r.Name || r.Position);
  }

  function normaliseRaceResultRow(obj) {
    const MAP = {
      'place': 'Position', 'pos': 'Position', '#': 'Position', 'rank': 'Position',
      'bib': 'Bib', 'bib no': 'Bib',
      'name': 'Name', 'athlete': 'Name',
      'time': 'Time', 'finish time': 'Time', 'net time': 'Time', 'chip time': 'Time',
      'gender (place)': 'Gender', 'gender': 'Gender',
      'ag (place)': 'Category', 'age group': 'Category', 'ag': 'Category', 'division': 'Category',
      'nationality': 'Nationality', 'nat': 'Nationality', 'country': 'Nationality',
      'club': 'Club', 'team': 'Club',
    };
    const out = {};
    Object.entries(obj).forEach(([k, v]) => {
      const mapped = MAP[k.toLowerCase().trim()] || k;
      out[mapped] = v;
    });
    return out;
  }

  // ── Find clickable navigation elements near the "SHOWING ROWS" indicator ────────────
  function findNavControls() {
    const showingEls = Array.from(document.querySelectorAll('*')).filter(
      el => el.children.length === 0 && /showing rows/i.test(el.textContent)
    );
    const found = [];
    for (const showEl of showingEls) {
      let el = showEl;
      for (let i = 0; i < 8; i++) {
        el = el.parentElement;
        if (!el) break;
        const cands = Array.from(el.querySelectorAll('button, a, input[type=button], input[type=submit], [role="button"], [onclick]'));
        if (cands.length > 0) {
          cands.forEach(c => {
            const t = (c.textContent || c.value || c.getAttribute('title') || '').trim();
            found.push({ el: c, text: t, tag: c.tagName });
          });
          if (found.length > 0) return found;
        }
      }
    }
    return found;
  }

  // ── Go to first page (handles browser restoring last-visited page state) ───────────
  function goToFirstPage() {
    const rowRange = getRowRange();
    if (rowRange.start === 1 || rowRange.start === null) return { ok: true, alreadyFirst: true };

    // Context-aware: find nav controls near the SHOWING ROWS element
    const navControls = findNavControls();
    // First/leftmost navigation: ◄◄ ◀◀ |< << « first 1
    const firstPat = /^(first|<<|\|<|«|◄◄|◄|◀◀|◀|←←|←|◄◄|◄|❮❮|❮|1)$/i;
    for (const {el, text} of navControls) {
      if (firstPat.test(text) && !el.disabled && !(el.className||'').includes('disabled')) {
        el.click(); return { ok: true, clicked: text };
      }
    }

    // Fallback: scan all clickables page-wide
    const sel = 'input[type=button], input[type=submit], button, a, [role="button"]';
    for (const el of document.querySelectorAll(sel)) {
      const val = (el.textContent || el.value || '').trim();
      if (firstPat.test(val) && !el.disabled && !(el.className||'').includes('disabled')) {
        el.click(); return { ok: true, clicked: val };
      }
    }

    const debugTexts = navControls.map(n => '"' + n.text + '"').filter(t => t.length < 20).slice(0, 12);
    return { ok: false, reason: 'No first-page control. Nav controls near SHOWING ROWS: ' + debugTexts.join(', ') };
  }

  // ── Click next page ─────────────────────────────────────────────────────────────────
  function clickNextPage() {
    const allLinks = Array.from(document.querySelectorAll('a'));

    // thetimingteamresults: numbered page buttons (1,2,3,4,5,>,>>)
    // Navigate by clicking the ">" link or the next numbered page link
    if (SITE === 'timingteam') {
      const pathParts = location.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
      const lastSeg = pathParts[pathParts.length - 1];
      const currentPage = /^\d+$/.test(lastSeg) ? parseInt(lastSeg) : 1;
      const nextPage = currentPage + 1;
      for (const a of allLinks) {
        const t = a.textContent.trim();
        const href = (a.href || '').replace(/#.*$/, '');
        const hrefLastSeg = href.replace(/\/+$/, '').split('/').pop();
        if (t === '>' || t === '>>' || t === String(nextPage) || hrefLastSeg === String(nextPage)) {
          if (a.classList.contains('disabled') || (a.parentElement && a.parentElement.classList.contains('disabled'))) {
            return { ok: false, reason: 'Page ' + nextPage + ' disabled — last page' };
          }
          const dest = href || a.getAttribute('href');
          if (dest && dest !== '#' && dest !== '') {
            window.location.href = dest;
            return { ok: true, clickedText: t, tag: 'A', href: dest, navigated: true, nextPage };
          }
          a.click();
          return { ok: true, clickedText: t, tag: 'A', nextPage };
        }
      }
      const found = allLinks.map(a => a.textContent.trim()).filter(t=>t).slice(0,15).join(' | ');
      return { ok: false, reason: 'timingteam: no link for page ' + nextPage + '. Links: ' + found };
    }

    // runningevents: Bootstrap pagination with "Next" link or numbered page buttons
    // Structure: <ul class="pagination"> <li class="page-item active"> <li class="page-item"> <a>Next</a>
    if (SITE === 'runningevents') {
      // Method 1: click "Next" link
      const nextLink = Array.from(document.querySelectorAll('.pagination a, .page-link')).find(a => {
        const t = a.textContent.trim().toLowerCase();
        return t === 'next' || t === '›' || t === '»';
      });
      if (nextLink) {
        const parentLi = nextLink.closest('li');
        if (parentLi && parentLi.classList.contains('disabled')) {
          return { ok: false, reason: 'Next button disabled — last page' };
        }
        nextLink.click();
        return { ok: true, clickedText: 'Next', tag: 'A', clicked: true };
      }

      // Method 2: find active page number, click the next numbered button
      const paginationLinks = Array.from(document.querySelectorAll('.pagination li, .page-item'));
      let activeIdx = -1;
      paginationLinks.forEach((li, i) => {
        if (li.classList.contains('active')) activeIdx = i;
      });
      if (activeIdx >= 0 && activeIdx < paginationLinks.length - 1) {
        const nextLi = paginationLinks[activeIdx + 1];
        const a = nextLi.querySelector('a');
        if (a) {
          if (nextLi.classList.contains('disabled')) return { ok: false, reason: 'Next page disabled' };
          a.click();
          return { ok: true, clickedText: a.textContent.trim(), tag: 'A', clicked: true };
        }
      }

      // Method 3: look for any "Next" text link
      for (const a of allLinks) {
        const t = a.textContent.trim().toLowerCase();
        if (t === 'next') {
          const li = a.closest('li');
          if (li && li.classList.contains('disabled')) return { ok: false, reason: 'Next disabled' };
          a.click();
          return { ok: true, clickedText: 'Next', tag: 'A', clicked: true };
        }
      }

      const pLinks = Array.from(document.querySelectorAll('.pagination')).map(p => p.textContent.trim().substring(0,60));
      return { ok: false, reason: 'runningevents: no Next button. Pagination: ' + pLinks.join(' | ') };
    }

    // sportsplits: "Next »" anchor links (sportsplits only — avoid false positives on other sites)
    if (SITE === 'sportsplits') {
      for (const a of allLinks) {
        const raw = a.textContent.trim();
        const t = raw.toLowerCase().replace(/\s+/g,' ');
        if (t === 'next »' || t === 'next' || t === '»') {
          if (a.classList.contains('disabled') || a.getAttribute('aria-disabled') === 'true') {
            return { ok: false, reason: 'Next link disabled' };
          }
          if (a.href && a.href !== '#') {
            window.location.href = a.href;
            return { ok: true, clickedText: raw, tag: 'A', navigated: true };
          }
          a.click();
          return { ok: true, clickedText: raw, tag: 'A' };
        }
      }
    }

    // timingsports: context-aware navigation near SHOWING ROWS, plus broad fallback
    if (SITE === 'timingsports') {
      const nextPat = /^(next|next\s*page|>|>>|»|►|►►|▶|▶▶|→|→→|❯|❯❯)$/i;
      const disabledPat = /\bdisabled\b/;

      // Context-aware: find nav controls near SHOWING ROWS
      const navControls = findNavControls();
      // Last nav control is likely "Next" (rightmost)
      for (let i = navControls.length - 1; i >= 0; i--) {
        const {el, text} = navControls[i];
        if (nextPat.test(text)) {
          if (el.disabled || disabledPat.test(el.className||'')) return { ok: false, reason: 'timingsports: last page' };
          el.click(); return { ok: true, clickedText: text, tag: el.tagName };
        }
      }
      // Also check forward order
      for (const {el, text} of navControls) {
        if (nextPat.test(text)) {
          if (el.disabled || disabledPat.test(el.className||'')) return { ok: false, reason: 'timingsports: last page' };
          el.click(); return { ok: true, clickedText: text, tag: el.tagName };
        }
      }

      // Broad fallback: input buttons, button, anchor
      const sel = 'input[type=button], input[type=submit], button, a, [role="button"]';
      for (const el of document.querySelectorAll(sel)) {
        const val = (el.textContent || el.value || '').trim();
        if (nextPat.test(val) || (val.toLowerCase() === 'next')) {
          if (el.disabled || disabledPat.test(el.className||'')) return { ok: false, reason: 'timingsports: last page' };
          el.click(); return { ok: true, clickedText: val, tag: el.tagName };
        }
      }

      const debugTexts = navControls.map(n => '"'+n.text+'"').filter(t=>t.length<20).slice(0,12);
      return { ok: false, reason: 'timingsports: no next found. Nav controls: ' + debugTexts.join(', ') };
    }

    const debug = allLinks.map(a => '"'+a.textContent.trim()+'"').filter(t=>t.length<15).slice(0,15);
    return { ok: false, reason: 'No next link. Links: ' + debug.join(', ') };
  }

  function getRowRange() {
    const els = Array.from(document.querySelectorAll('*')).filter(el => el.children.length === 0 && /showing rows/i.test(el.textContent));
    for (const el of els) {
      const m = el.textContent.match(/(\d+)\s*[-\u2013]\s*(\d+)/);
      if (m) return { start: parseInt(m[1]), end: parseInt(m[2]), text: el.textContent.trim() };
    }
    const firstCell = document.querySelector('table tbody tr:first-child td:first-child');
    return { start: firstCell ? parseInt(firstCell.textContent.trim()) : null, end: null };
  }

  function getPageInfo() {
    const url = location.href;
    const title = document.title;
    const u = new URL(url);
    const pageParam = parseInt(u.searchParams.get('page')) || 1;
    const body = document.body.innerText;
    // thetimingteamresults: pagination via path /all/2/, /all/3/ etc.
    if (SITE === 'timingteam') {
      const pathParts = u.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
      const lastSeg = pathParts[pathParts.length - 1];
      const currentPage = /^\d+$/.test(lastSeg) ? parseInt(lastSeg) : 1;
      const pageLinks = Array.from(document.querySelectorAll('a'))
        .map(a => parseInt(a.textContent.trim())).filter(n => !isNaN(n) && n > 0 && n < 9999);
      const totalPages = pageLinks.length ? Math.max(...pageLinks) : null;
      return { url, title, site: SITE, currentPage, totalPages, paginationType: 'path' };
    }

    const totalMatch = body.match(/(\d[\d,]*)\s+(results|athletes|finishers|participants)/i);
    const totalResults = totalMatch ? parseInt(totalMatch[1].replace(/,/g,'')) : null;
    return { url, title, site: SITE, currentPage: pageParam, totalResults };
  }

  function debugDom() {
    const timeEls = Array.from(document.querySelectorAll('*')).filter(e => /^\d{1,2}:\d{2}:\d{2}$/.test(e.textContent.trim())).slice(0,5).map(e => e.tagName);
    const links = Array.from(document.querySelectorAll('a')).map(a => a.textContent.trim()).filter(t=>t&&t.length<25).slice(0,15);
    return { debug: [
      'site: ' + SITE,
      'url: ' + location.href,
      'tables: ' + document.querySelectorAll('table').length,
      'tr: ' + document.querySelectorAll('tr').length,
      'time-els: ' + timeEls.join(', '),
      'page links: ' + links.join(' | '),
      'url params: ' + location.search,
    ]};
  }

  // ── Header normalisation ────────────────────────────────────────────────────
  const HEADER_MAP = {
    'pos':'Position','position':'Position','#':'Position','place':'Position','rank':'Position',
    'name':'Name','athlete':'Name','participant':'Name',
    'bib':'Bib','bib no':'Bib','bib #':'Bib',
    'net time':'Time','gun time':'Time','chip time':'Time','finish time':'Time','time':'Time',
    'representing':'Nationality','nationality':'Nationality','country':'Nationality','nat':'Nationality',
    'category (pos)':'Category','category':'Category','age group':'Category','division':'Category',
    'gender (pos)':'Gender','gender':'Gender','sex':'Gender',
  };
  function normaliseHeader(h) { return HEADER_MAP[h.toLowerCase()] || h; }

  function parseRow(obj) {
    const out = {};
    Object.entries(obj).forEach(([k,v]) => { out[normaliseHeader(k)] = v; });
    if (out.Name) { const m = out.Name.match(/^(.+?)\s*\(#?(\w+)\)$/); if (m) { out.Name = m[1].trim(); if (!out.Bib) out.Bib = m[2]; } }
    if (out.Category) { const m = out.Category.match(/^(.+?)\s*\((\d+)\)$/); if (m) { out.Category = m[1].trim(); out['Category Position'] = m[2]; } }
    if (out.Gender) { const m = out.Gender.match(/^(Male|Female|M|F)\s*\((\d+)\)$/i); if (m) { out.Gender = m[1].length===1?(m[1]==='M'?'Male':'Female'):m[1]; out['Gender Position'] = m[2]; } }
    if (out.Nationality) { out.Nationality = out.Nationality.split('|')[0].trim().replace(/[^\w]/g,'').substring(0,3).toUpperCase(); }
    return out;
  }

})();
