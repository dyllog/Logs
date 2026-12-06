// popup.js - queue-based multi-URL scraper, MV3 compliant

let queue = []; // [{id, url, name, status, results, pages, resumePage}]
let runStop = false;
let cooldownResolve = null; // resolves when cooldown ends or is skipped
let skipCurrentJob = false;
const SUPPORTED = ['sportsplits.com','sporthive.com','raceresult.com','raceroster.com','webscorer.com','racesplitter.com','athlinks.com','chronotrack.com','timingsports.com','thetimingteamresults.co.nz', 'runningevents.co.nz', 'results.werun.nz', 'barefootsport.co.nz', 'onetime.sport', 'bgm.nz', 'active.com', 'racetimenz.com'];

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // Tabs
  document.getElementById('tab-btn-queue').addEventListener('click', () => switchTab('queue'));
  document.getElementById('tab-btn-scrape').addEventListener('click', () => switchTab('scrape'));
  document.getElementById('tab-btn-settings').addEventListener('click', () => switchTab('settings'));
  // Queue tab
  document.getElementById('btnAddCurrent').addEventListener('click', addCurrentTab);
  document.getElementById('btnAddManual').addEventListener('click', addManualUrl);
  document.getElementById('btnRunAll').addEventListener('click', runAll);
  document.getElementById('btnStopAll').addEventListener('click', () => { runStop = true; document.getElementById('btnStopAll').disabled = true; });
  document.getElementById('addUrl').addEventListener('keydown', e => { if (e.key === 'Enter') addManualUrl(); });
  // Manual tab
  document.getElementById('btnScrape').addEventListener('click', scrapeCurrent);
  document.getElementById('btnAppend').addEventListener('click', scrapeAndAppend);
  document.getElementById('btnDebug').addEventListener('click', runDebug);
  document.getElementById('btnDlCSV').addEventListener('click', downloadManualCSV);
  document.getElementById('btnSheets').addEventListener('click', exportManualSheets);
  // Settings
  document.getElementById('btnClearAll').addEventListener('click', clearAll);
  document.getElementById('btnAuditCSV').addEventListener('click', downloadAuditCSV);
  document.getElementById('btnAuditClear').addEventListener('click', clearAuditLog);
  refreshAuditCount();
  document.getElementById('btnResumeNow').addEventListener('click', () => {
    hideCooldown();
    if (cooldownResolve) { cooldownResolve('resume'); }
  });
  document.getElementById('btnSkipJob').addEventListener('click', () => {
    skipCurrentJob = true;
    hideCooldown();
    if (cooldownResolve) { cooldownResolve('skip'); }
  });

  await loadQueue();
  detectCurrentPage();
});

// ── Tabs ──────────────────────────────────────────────────────────────────────
function switchTab(name) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  document.getElementById('tab-btn-' + name).classList.add('active');
  if (name === 'scrape') detectCurrentPage();
}

// ── Queue persistence ─────────────────────────────────────────────────────────
async function loadQueue() {
  const resp = await chrome.runtime.sendMessage({ action: 'getQueue' });
  queue = resp.queue || [];
  // Restore result counts from storage
  for (const job of queue) {
    const data = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId: job.id });
    job.resultCount = data.results.length;
    if (job.status === 'running') job.status = 'pending'; // reset stale running state
  }
  renderQueue();
}

async function saveQueue() {
  // Save queue metadata (not results — those live separately)
  const meta = queue.map(j => ({ id: j.id, url: j.url, name: j.name, status: j.status === 'running' ? 'pending' : j.status }));
  await chrome.runtime.sendMessage({ action: 'saveQueue', queue: meta });
}

function generateId() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

// ── Add URLs ──────────────────────────────────────────────────────────────────
async function addCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab.url || '';
  if (!url.startsWith('http')) { logQ('Not a valid page URL.', 'err'); return; }
  const nameInput = document.getElementById('addName');
  const name = nameInput.value.trim() || tab.title || url;

  // For raceresult.com: capture the currently-visible contest (distance filter).
  // The contest dropdown selection is ephemeral JS state — it's NOT in the URL,
  // so we must capture it now at add-time before navigating away.
  let contestHint = null;
  if (url.includes('raceresult.com')) {
    try {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Detect contest label from the dropdown (shows "10KM", "Half Marathon", etc.)
          const distRe = /\b(\d+[\s.]*(KM|km|K|Mi|Miles?|M)\b|Half Marathon|Half|Marathon|Ultra)/i;
          // Try native <select> first
          for (const sel of document.querySelectorAll('select')) {
            const opt = sel.options[sel.selectedIndex];
            if (opt && distRe.test(opt.text)) return opt.text.trim();
          }
          // raceresult uses custom dropdowns — find visible button/div with distance text
          for (const el of document.querySelectorAll('button, [class*="dropdown"], [class*="select"], [class*="filter"], [class*="tab"][class*="active"]')) {
            if (el.children.length > 3) continue; // skip containers
            const t = el.textContent.trim();
            if (distRe.test(t) && t.length < 40) return t;
          }
          // Fall back: return hash-encoded contest index (e.g. #0_B74CAE → 'idx:0')
          const m = location.hash.replace('#','').match(/^(\d+)(?:_|$)/);
          return m ? 'idx:' + m[1] : null;
        }
      });
      contestHint = res?.result || null;
    } catch(e) {}
  } else if (url.includes('active.com')) {
    // ACTIVE: capture the Course dropdown ("Running | 21km Run"). It's a custom
    // dropdown, not a <select>, so read the label's container text.
    try {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const label = Array.from(document.querySelectorAll('.labeled-dropdown__label, span'))
            .find(s => /^course\s*:?\s*$/i.test(s.textContent.trim()));
          if (!label || !label.parentElement) return null;
          const val = label.parentElement.textContent.replace(/\s+/g, ' ').replace(/^\s*course\s*:\s*/i, '').trim();
          return val || null;
        }
      });
      contestHint = res?.result || null;
    } catch(e) {}
  }

  if (url.includes('racetimenz.com')) {
    // RaceTime: the Contest dropdown is a native <select>; its value is page
    // state, not in the URL. "All …" (or nothing) exports every contest.
    try {
      const [res] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          for (const sel of document.querySelectorAll('select')) {
            const texts = Array.from(sel.options).map(o => o.text);
            if (!texts.some(t => /\b(run|walk|marathon|km)\b/i.test(t))) continue;
            const t = (sel.options[sel.selectedIndex] || {}).text || '';
            return /^all\b/i.test(t.trim()) ? null : t.trim();
          }
          return null;
        }
      });
      contestHint = res?.result || null;
    } catch(e) {}
  }

  addJob(url, name, contestHint ? { contestHint } : {});
  nameInput.value = '';
  logQ('Added: ' + name + (contestHint ? ' [contest: ' + contestHint + ']' : ''), 'ok');
}

function addManualUrl() {
  const url = document.getElementById('addUrl').value.trim();
  if (!url.startsWith('http')) { logQ('Please enter a valid URL starting with http.', 'err'); return; }
  const name = document.getElementById('addName').value.trim() || url;
  addJob(url, name);
  document.getElementById('addUrl').value = '';
  document.getElementById('addName').value = '';
  logQ('Added: ' + name, 'ok');
}

function addJob(url, name, meta = {}) {
  const job = { id: generateId(), url, name, status: 'pending', resultCount: 0, ...meta };
  queue.push(job);
  saveQueue();
  renderQueue();
}

// ── Render queue ──────────────────────────────────────────────────────────────
function renderQueue() {
  const el = document.getElementById('queueList');
  if (!queue.length) { el.innerHTML = '<div class="queue-empty">No URLs in queue. Add some above.</div>'; return; }
  el.innerHTML = queue.map((job, i) => `
    <div class="queue-item" id="qi-${job.id}">
      <div class="qi-header">
        <div class="qi-status status-${job.status}" id="qs-${job.id}"></div>
        <div class="qi-name" title="${escHtml(job.name)}">${escHtml(job.name)}</div>
        <div class="qi-count" id="qc-${job.id}">${job.resultCount ? job.resultCount.toLocaleString() + ' rows' : ''}</div>
      </div>
      <div class="qi-url">${escHtml(job.url)}${job.resumePage && job.status !== 'done' ? ' <span style="color:#f97316;font-size:10px;">(resume p.'+job.resumePage+')</span>' : ''}</div>
      <div class="qi-progress"><div class="qi-progress-bar" id="qp-${job.id}" style="width:0%"></div></div>
      <div class="qi-actions">
        <button class="btn btn-dark" data-run="${job.id}">&#9654; Run</button>
        <button class="btn btn-green" data-csv="${job.id}" ${job.resultCount ? '' : 'disabled'}>&#11015; CSV</button>
        <button class="btn btn-sheets" data-sheets="${job.id}" ${job.resultCount ? '' : 'disabled'}>Sheets</button>
        <button class="btn" data-clear="${job.id}" ${job.resultCount ? '' : 'disabled'}>Clear</button>
        <button class="btn btn-red" data-remove="${job.id}" style="margin-left:auto;">&#10005;</button>
      </div>
    </div>
  `).join('');

  // Attach action listeners
  el.querySelectorAll('[data-run]').forEach(btn => btn.addEventListener('click', () => runJob(btn.dataset.run)));
  el.querySelectorAll('[data-csv]').forEach(btn => btn.addEventListener('click', () => downloadJobCSV(btn.dataset.csv)));
  el.querySelectorAll('[data-sheets]').forEach(btn => btn.addEventListener('click', () => exportJobSheets(btn.dataset.sheets)));
  el.querySelectorAll('[data-clear]').forEach(btn => btn.addEventListener('click', () => clearJobResults(btn.dataset.clear)));
  el.querySelectorAll('[data-remove]').forEach(btn => btn.addEventListener('click', () => removeJob(btn.dataset.remove)));
}

function updateJobUI(jobId) {
  const job = queue.find(j => j.id === jobId);
  if (!job) return;
  const dot = document.getElementById('qs-' + jobId);
  const count = document.getElementById('qc-' + jobId);
  if (dot) dot.className = 'qi-status status-' + job.status;
  if (count) {
    let label = job.resultCount ? job.resultCount.toLocaleString() + ' rows' : '';
    if (job.status === 'cooldown') label += ' ⏳';
    if (job.status === 'paused' && job.resumePage) label += ' (p.' + job.resumePage + ')';
    count.textContent = label;
  }
}

function setProgress(jobId, pct) {
  const bar = document.getElementById('qp-' + jobId);
  if (bar) bar.style.width = Math.min(100, pct) + '%';
}

function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

// ── Run single job ────────────────────────────────────────────────────────────
async function runJob(jobId) {
  const job = queue.find(j => j.id === jobId);
  if (!job) return;
  const delay = parseInt(document.getElementById('runDelay').value) || 4000;
  const maxPagesRaw = document.getElementById('runMaxPages').value.trim();
  const maxPages = maxPagesRaw ? parseInt(maxPagesRaw) : null;

  job.status = 'running';
  skipCurrentJob = false;
  updateJobUI(jobId);

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // sportsplits uses anchor href navigation (Next »), timingsports uses JS buttons
  // Both can use the button-paginated path since we now handle href navigation too
  // timingsports: JS button clicks; sportsplits: href anchor links; timingteam: URL path
  // timingsports: JS input buttons; sportsplits: Next» href; timingteam: numbered href links
  const isButtonPaged = job.url.includes('timingsports.com') || job.url.includes('sportsplits.com') || job.url.includes('thetimingteamresults.co.nz') || job.url.includes('runningevents.co.nz') || job.url.includes('werun.nz');
  const isRaceResult = job.url.includes('raceresult.com');
  // bgm.nz loads every contest/row on one page (Divi tabs) — single scrape, no pagination.
  const isBGM = job.url.includes('bgm.nz');
  // ACTIVE pulls the whole field from its JSON API in one scrape — no ?page walk.
  const isActive = job.url.includes('active.com');
  // Race Roster: same deal — the content script reads the whole field from the
  // results JSON API in one shot. ?page=N in the URL is ignored by the site.
  const isRaceRoster = job.url.includes('raceroster.com');
  // Webscorer renders the entire field in one server-side table — single scrape.
  const isWebscorer = job.url.includes('webscorer.com');
  // Sporthive: content script pulls the whole field from the MYLAPS API in one go.
  const isSporthive = job.url.includes('sporthive.com');
  // RaceSplitter serves every finisher in one table — single scrape.
  const isRaceSplitter = job.url.includes('racesplitter.com');
  // RaceTime NZ: the content script reads the whole event from its JSON feed.
  const isRaceTime = job.url.includes('racetimenz.com');
  let scraped = 0, emptyStreak = 0;
  // limit defined below based on site
  const startPage = job.resumePage || 1;
  if (startPage > 1) logQ('"' + job.name + '" — resuming from page ' + startPage, 'info');
  else logQ('"' + job.name + '" — starting...', 'info');

  const limit = maxPages || 500;
  logQ('Running — will stop automatically when results end or rate limited.', 'info');

  // thetimingteamresults: /pages/event_summary/NNN/ is a podium landing page (a
  // top-5 table per race), not the results — scraping it yields ~30 rows. Follow
  // it through to the full "… - Run" result list before doing anything else.
  let effectiveUrl = job.url;
  if (job.url.includes('thetimingteamresults.co.nz') && /\/event_summary\//.test(job.url)) {
    logQ('Event summary page — finding the full result list...', 'info');
    await chrome.tabs.update(tab.id, { url: job.url });
    await waitForTabLoad(tab.id);
    await sleep(800);
    let res = null;
    try { res = await chrome.tabs.sendMessage(tab.id, { action: 'resolveEventSummary' }); } catch(e) {}
    if (res && res.ok) {
      effectiveUrl = res.url;
      job.resumePage = null;
      logQ('Using "' + res.heading + '" → ' + res.url.replace(/^https?:\/\/[^/]+/, ''), 'ok');
      if (res.others && res.others.length) logQ('Other races on this event (not scraped): ' + res.others.join(', '), 'info');
    } else {
      logQ('Could not resolve event summary' + (res && res.reason ? ' (' + res.reason + ')' : '') + ' — scraping the page as-is.', 'warn');
    }
  }

  // For timingsports, try ?per_page=9999 to load all results in one shot
  // raceresult: we expand "show all" and scrape the full field in one pass, so
  // always start at page 1 (with the contest hash preserved) — never ?page=N.
  // raceresult renders its UI in the event's language (?lang=pt etc.), which
  // breaks "show all" detection. Force English so the labels are predictable.
  if (isRaceResult) {
    try {
      const u = new URL(effectiveUrl);
      if (u.searchParams.get('lang') !== 'en') {
        u.searchParams.set('lang', 'en');
        effectiveUrl = u.toString();
        logQ('Forcing lang=en so the "show all" link is detectable.', 'info');
      }
    } catch(e) {}
  }

  let startUrl = isButtonPaged ? effectiveUrl : buildPageUrl(buildBaseUrl(effectiveUrl), isRaceResult ? 1 : startPage);
  if (job.url.includes('timingsports.com') && startPage === 1) {
    try {
      const u = new URL(job.url);
      u.searchParams.set('per_page', 9999);
      u.searchParams.delete('page');
      startUrl = u.toString();
      logQ('Trying ?per_page=9999 to load all results at once...', 'info');
    } catch(e) {}
  }
  logQ('Starting at: ' + startUrl.substring(0, 80), 'info');
  await chrome.tabs.update(tab.id, { url: startUrl });
  await waitForTabLoad(tab.id);
  // If resuming from a paused state, add extra delay to help clear rate limit
  const resumeDelay = (startPage > 1) ? 3000 : 1200;
  await sleep(resumeDelay);
  // Poll until first table row appears (handles JS/SPA sites that render after load event)
  await waitForFirstRow(tab.id, 10000);

  // ── Verify the per_page=9999 trick actually worked ──
  // timingsports caps display at 100 rows but computes pagination FROM the URL's
  // per_page — so with per_page=9999 it thinks there's only 1 page and the
  // "Next Page" button becomes a no-op, stranding the run on rows 1-100.
  // If the site capped us, revert to the clean URL so normal pagination works.
  if (startUrl !== job.url && startUrl.includes('per_page=9999')) {
    const rr = await safeMsg(tab.id, { action: 'getRowRange' });
    const shown = rr && rr.end ? rr.end : null;
    if (!shown || shown <= 100) {
      logQ('per_page=9999 capped by site (showing ' + (shown || '?') + ' rows) — reverting to page-by-page.', 'warn');
      let cleanUrl = job.url;
      try { const cu = new URL(job.url); cu.searchParams.delete('per_page'); cleanUrl = cu.toString(); } catch(e) {}
      await chrome.tabs.update(tab.id, { url: cleanUrl });
      await waitForTabLoad(tab.id);
      await sleep(1200);
      await waitForFirstRow(tab.id, 10000);
    } else {
      logQ('per_page=9999 worked — ' + shown + ' rows loaded in one page.', 'ok');
    }
  }
  // For buttonPaged sites: ensure we're on page 1 (browser may restore last-visited page)
  if (isButtonPaged) {
    const firstPageResult = await safeMsg(tab.id, { action: 'goToFirstPage' });
    if (firstPageResult && firstPageResult.ok && !firstPageResult.alreadyFirst) {
      logQ('Navigating to page 1...', 'info');
      const rowBefore = await getFirstRowText(tab.id);
      let w = 0;
      while (w < 6000) {
        await sleep(400); w += 400;
        const rowAfter = await getFirstRowText(tab.id);
        if (rowAfter && rowBefore && rowAfter !== rowBefore) break;
      }
      await sleep(500);
    } else if (firstPageResult && !firstPageResult.ok) {
      logQ('Warning: could not go to page 1 — ' + firstPageResult.reason, 'warn');
    }
  }

  let p = isRaceResult ? 1 : startPage;
  // my.raceresult.com collapses results to 10 rows behind a "show all N
  // participants" link — expand before scraping. When expansion succeeds the
  // whole field is on one page, so the job completes in a single DOM scrape.
  let singleShot = false;
  let preferDom = false;
  if (isRaceResult) {
    // Contests (21KM/10KM/5KM) share one URL — pick the right one first.
    if (job.contestHint) await selectContestInTab(tab.id, job.contestHint, m => logQ(m, 'info'));
    const expanded = await expandAllInTab(tab.id, m => logQ(m, 'info'), job.contestHint);
    // raceresult is always one-shot: read the rendered DOM of the selected
    // contest. We never URL-paginate — a reload would reset the dropdown to the
    // first contest and scrape the wrong field.
    preferDom = true;
    singleShot = true;
    job.resumePage = null;
    if (expanded) logQ('Show-all expanded — scraping the full field in one pass.', 'ok');
    else logQ('No show-all link (small field or already full) — scraping visible rows.', 'info');
  }
  if (isBGM) {
    // Every contest & row is already on the page — one scrape, then stop.
    singleShot = true;
    logQ('bgm.nz — all contests load on one page; scraping everything in one pass.', 'info');
  }
  if (isActive) {
    // The API returns the whole field (paged internally by the content script).
    singleShot = true;
    job.resumePage = null;
    logQ('ACTIVE — reading the full field from the results API in one pass.', 'info');
  }
  if (isRaceRoster) {
    // The content script pulls all entries from the Race Roster results API.
    singleShot = true;
    job.resumePage = null;
    logQ('Race Roster — reading the full field from the results API in one pass.', 'info');
  }
  if (isWebscorer) {
    // Webscorer serves every racer in one table — one scrape, then stop.
    singleShot = true;
    job.resumePage = null;
    logQ('Webscorer — all racers load in one table; scraping everything in one pass.', 'info');
  }
  if (isSporthive) {
    // The content script pages the MYLAPS results API and returns the full field.
    singleShot = true;
    job.resumePage = null;
    logQ('Sporthive — reading the full field from the MYLAPS results API in one pass.', 'info');
  }
  if (isRaceTime) {
    singleShot = true;
    job.resumePage = null;
    logQ('RaceTime — reading the full event from its results feed in one pass.', 'info');
  }
  if (isRaceSplitter) {
    // Every finisher is already in one table — one scrape, then stop.
    singleShot = true;
    job.resumePage = null;
    logQ('RaceSplitter — all finishers load in one table; scraping everything in one pass.', 'info');
  }
  while (p <= startPage + limit) {
    if (runStop || skipCurrentJob) { logQ('Stopped.', 'warn'); break; }
    let advancePage = true;

    logQ('"' + job.name + '" — page ' + p + '...', 'info');
    setProgress(jobId, Math.min(95, scraped * 4));

    // ── Scrape current page ──
    let resp = null;
    const scrapeMsg = { action: 'scrape' };
    if (job.contestHint) scrapeMsg.contestHint = job.contestHint;
    if (preferDom) scrapeMsg.preferDom = true;
    try { resp = await chrome.tabs.sendMessage(tab.id, scrapeMsg); } catch(e) {}
    // raceresult: if reading the rendered table found nothing (e.g. a virtual-
    // scroll layout with no <table>), fall back to the RRPublish API once.
    if (preferDom && (!resp || !resp.ok || !resp.results || resp.results.length === 0)) {
      logQ('No table rows found — trying raceresult API fallback...', 'warn');
      try { resp = await chrome.tabs.sendMessage(tab.id, { action: 'scrape', contestHint: job.contestHint }); } catch(e) {}
      if (resp && resp.debug) logQ('⚠ raceresult: ' + resp.debug, 'warn');
    }

    if (resp && resp.debug) {
      if (isRaceResult) logQ('⚠ raceresult: ' + resp.debug, 'warn');
      else logQ(resp.debug, 'info');
    }
    // ── Detect rate limit / 404 / empty ──
    const pageIsEmpty = !resp || !resp.ok || resp.results.length === 0;
    let rateLimited = false;
    let is404 = false;
    if (pageIsEmpty) {
      try {
        const chk = await chrome.tabs.sendMessage(tab.id, { action: 'check429' });
        if (chk) {
          is404 = !!chk.is404;
          rateLimited = !is404 && (chk.is429 || (scraped > 0 && !chk.hasResults));
        }
      } catch(e) {}
    }

    if (is404) {
      logQ('"' + job.name + '" — 404 on page ' + p + ' — end of results.', 'ok');
      audit('scrape', job.name, await getFreshTabUrl(tab.id) || job.url, p, 0, '404');
      break;
    }

    if (rateLimited) {
      logQ('"' + job.name + '" — rate limited at page ' + p + '. ' + job.resultCount + ' rows saved.', 'warn');
      logQ('Wait 10-15 min, then click Run on this job to continue from page ' + p + '.', 'info');
      audit('scrape', job.name, await getFreshTabUrl(tab.id) || job.url, p, 0, 'rate-limited');
      job.resumePage = p;
      job.status = 'paused';
      updateJobUI(jobId);
      saveQueue();
      renderQueue();
      showPausedNotice(job.name, p);
      break;

    } else if (pageIsEmpty) {
      emptyStreak++;
      audit('scrape', job.name, await getFreshTabUrl(tab.id) || job.url, p, 0, 'empty');
      if (emptyStreak >= 2) { logQ('"' + job.name + '" — end of results.', 'ok'); break; }
      logQ('"' + job.name + '" — page ' + p + ' empty (streak ' + emptyStreak + ')', 'warn');
    } else {
      emptyStreak = 0;
      // Dedup using Name+Bib as key (Position alone repeats 1-50 on each page)
      const existing = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId });
      const existingKeys = new Set(existing.results.map(r => {
        return (r.Name || '') + '|' + (r.Bib || '') + '|' + (r.Time || '');
      }).filter(k => k !== '||'));
      const newRows = existingKeys.size === 0 ? resp.results : resp.results.filter(r => {
        const key = (r.Name || '') + '|' + (r.Bib || '') + '|' + (r.Time || '');
        return key === '||' || !existingKeys.has(key);
      });
      if (newRows.length === 0) {
        logQ('Page ' + p + ' all duplicates — already have these results.', 'warn');
        audit('scrape', job.name, await getFreshTabUrl(tab.id) || job.url, p, 0, 'duplicates');
        emptyStreak++;
        if (emptyStreak >= 2) { logQ('End of new results.', 'ok'); break; }
      } else {
        const bg = await chrome.runtime.sendMessage({ action: 'appendResults', jobId, results: newRows, page: p });
        audit('scrape', job.name, await getFreshTabUrl(tab.id) || job.url, p, newRows.length, 'ok');
        job.resultCount = bg.total;
        job.resumePage = p + 1;
        scraped++;
        emptyStreak = 0;
        updateJobUI(jobId);
        logQ('"' + job.name + '" — page ' + p + ': +' + newRows.length + ' new rows (total: ' + bg.total + ')', 'ok');
        if (singleShot) {
          logQ('All results captured via show-all — job complete.', 'ok');
          break;
        }
      }
    }

    // ── Advance to next page ──
    if (advancePage) p++;
    if (runStop || skipCurrentJob || emptyStreak >= 2) break;

    if (isButtonPaged) {
      const urlBefore = tab.url;
      const rangeBefore = await getRowRangeInTab(tab.id);
      const nav = await clickNextPageInTab(tab.id, effectiveUrl);
      if (!nav.ok) {
        if (nav.html) logQ('pager: ' + nav.html.substring(0, 140), 'info');
        logQ('"' + job.name + '" — ' + nav.reason, 'ok');
        break;
      }
      logQ('Clicked: "' + (nav.clickedText||'next') + '"' + (nav.method ? ' via ' + nav.method : ''), 'info');
      if (nav.html) logQ('pager: ' + nav.html.substring(0, 140), 'info');

      if (nav.navigated) {
        // Href navigation — wait for page load
        await waitForTabLoad(tab.id);
        await sleep(800);
      } else {
        // JS click (client-side render) — wait for first row content to change
        const rowBefore = await getFirstRowText(tab.id);
        let waited = 0, changed = false;
        while (waited < 8000) {
          await sleep(400); waited += 400;
          const rowAfter = await getFirstRowText(tab.id);
          if (rowAfter && rowBefore && rowAfter !== rowBefore) { changed = true; break; }
          // Also check URL changed (some sites do both)
          const [freshTab] = await chrome.tabs.query({ active: true, currentWindow: true });
          if (freshTab && freshTab.url !== urlBefore) { changed = true; await sleep(400); break; }
        }
        if (!changed) logQ('Warning: page content may not have updated after click', 'warn');
      }

      // ── timingsports: VERIFY the page actually advanced; escalate if not ──
      if (job.url.includes('timingsports.com') && rangeBefore && rangeBefore.start != null) {
        const rangeAfter = await getRowRangeInTab(tab.id);
        if (rangeAfter && rangeAfter.start === rangeBefore.start) {
          logQ('Rows still ' + rangeAfter.start + '-' + rangeAfter.end + ' — page did NOT advance. Escalating to trusted click...', 'warn');
          const tc = await trustedClickNextPage(tab.id);
          if (tc.ok) {
            logQ('Trusted click dispatched at "Next Page"', 'info');
            if (tc.html) logQ('pager: ' + tc.html.substring(0, 140), 'info');
            await waitForTabLoad(tab.id);
            await sleep(1500);
            const rangeFinal = await getRowRangeInTab(tab.id);
            if (rangeFinal && rangeFinal.start !== rangeBefore.start) {
              logQ('Advanced to rows ' + rangeFinal.start + '-' + rangeFinal.end, 'ok');
            } else {
              logQ('Trusted click also failed to advance the page — see pager HTML above. Stopping this job.', 'err');
              break;
            }
          } else {
            logQ(tc.reason, 'err');
            break;
          }
        }
      }
      await sleep(delay);
    } else {
      const base = buildBaseUrl(job.url);
      const nextUrl = buildPageUrl(base, p);
      logQ('Navigating to: ' + nextUrl.substring(0, 80), 'info');
      await chrome.tabs.update(tab.id, { url: nextUrl });
      await waitForTabLoad(tab.id);
      // For client-side rendered sites, wait for first row to change
      const firstRowBefore = await getFirstRowText(tab.id);
      await sleep(800);
      // Poll until first row changes (proves new page content loaded)
      let waited = 0;
      while (waited < 5000) {
        const firstRowAfter = await getFirstRowText(tab.id);
        if (firstRowAfter && firstRowBefore && firstRowAfter !== firstRowBefore) break;
        await sleep(300);
        waited += 300;
      }
      await sleep(delay);
    }
  }

  if (job.status !== 'paused') {
    job.status = (runStop || skipCurrentJob) ? 'paused' : 'done';
    if (job.status === 'done') { job.resumePage = null; setProgress(jobId, 100); }
    logQ('"' + job.name + '" ' + job.status + ' — ' + job.resultCount + ' rows total.', job.status === 'done' ? 'ok' : 'warn');
  }
  updateJobUI(jobId);
  saveQueue();
  renderQueue();
}

async function safeMsg(tabId, msg) {
  try { return await chrome.tabs.sendMessage(tabId, msg); } catch(e) { return null; }
}

// Get the tab's CURRENT url — job.url goes stale once pagination starts
async function getFreshTabUrl(tabId) {
  try { const t = await chrome.tabs.get(tabId); return t && t.url; } catch(e) { return null; }
}

// ── Paused notice (replaces auto-cooldown) ────────────────────────────────────
function showPausedNotice(jobName, page) {
  const bar = document.getElementById('cooldownBar');
  document.getElementById('cooldownJob').textContent = '"' + jobName + '" stopped at page ' + page + '. Export what you have, wait ~10 min, then hit Run to continue.';
  document.getElementById('cooldownTimer').textContent = '';
  document.getElementById('cooldownProgressBar').style.width = '0%';
  document.querySelector('.cooldown-title').textContent = '⏸ Rate limited — export & wait';
  bar.style.display = 'block';
  // Resume now just hides the notice — user manually hits Run when ready
  document.getElementById('btnResumeNow').textContent = 'Got it';
  document.getElementById('btnSkipJob').textContent = 'Skip job';
}

// ── Cooldown UI ───────────────────────────────────────────────────────────────
function showCooldown(jobName, seconds) {
  return new Promise(resolve => {
    cooldownResolve = resolve;
    const bar = document.getElementById('cooldownBar');
    const timer = document.getElementById('cooldownTimer');
    const progress = document.getElementById('cooldownProgressBar');
    const jobEl = document.getElementById('cooldownJob');
    bar.style.display = 'block';
    jobEl.textContent = 'Paused: ' + jobName;
    let rem = seconds;
    progress.style.width = '100%';
    const iv = setInterval(() => {
      rem--;
      const m = Math.floor(rem / 60), s = rem % 60;
      timer.textContent = m + ':' + String(s).padStart(2,'0');
      progress.style.width = Math.round((rem / seconds) * 100) + '%';
      if (rem <= 0) { clearInterval(iv); resolve('resume'); }
    }, 1000);
    // Store interval so resume/skip can clear it
    bar._interval = iv;
  });
}
function hideCooldown() {
  const bar = document.getElementById('cooldownBar');
  if (bar._interval) clearInterval(bar._interval);
  bar.style.display = 'none';
  cooldownResolve = null;
  document.getElementById('btnResumeNow').textContent = 'Got it';
  document.getElementById('btnSkipJob').textContent = 'Skip job';
  document.querySelector('.cooldown-title').textContent = '⏸ Rate limit hit (429)';
}

// ── Run all ───────────────────────────────────────────────────────────────────
async function runAll() {
  runStop = false;
  document.getElementById('btnRunAll').disabled = true;
  document.getElementById('btnStopAll').disabled = false;
  const pending = queue.filter(j => j.status === 'pending' || j.status === 'error');
  if (!pending.length) { logQ('No pending jobs. Add URLs or reset completed ones.', 'warn'); resetRunButtons(); return; }
  logQ('Running ' + pending.length + ' job(s)...', 'info');
  for (const job of pending) {
    if (runStop) break;
    await runJob(job.id);
    if (!runStop && pending.indexOf(job) < pending.length - 1) await sleep(2000);
  }
  logQ('All jobs complete.', 'ok');
  resetRunButtons();
}
function resetRunButtons() { document.getElementById('btnRunAll').disabled = false; document.getElementById('btnStopAll').disabled = true; }

// ── Per-job actions ───────────────────────────────────────────────────────────
async function downloadJobCSV(jobId) {
  const job = queue.find(j => j.id === jobId);
  const data = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId });
  if (!data.results.length) { logQ('No results for this job.', 'warn'); return; }
  const name = (job ? job.name : 'race_results').replace(/[^a-z0-9\s\-_]/gi,'').trim() + '.csv';
  const blob = new Blob([buildCSV(data.results)], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  audit('export-csv', job ? job.name : '', job ? job.url : '', '', data.results.length, 'ok', name);
  logQ('Downloaded: ' + name, 'ok');
}

async function exportJobSheets(jobId) {
  const job = queue.find(j => j.id === jobId);
  const data = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId });
  if (!data.results.length) { logQ('No results to export.', 'warn'); return; }
  const title = job ? job.name : 'Race Results';
  logQ('Exporting "' + title + '" to Sheets...', 'info');
  const resp = await chrome.runtime.sendMessage({ action: 'exportToSheets', title, rows: data.results });
  if (resp.ok) {
    logQ('Sheet created: ' + resp.title, 'ok');
    audit('export-sheets', title, job ? job.url : '', '', data.results.length, 'ok', resp.url);
    chrome.tabs.create({ url: resp.url });
  } else {
    logQ('Sheets failed: ' + resp.error, 'err');
    audit('export-sheets', title, job ? job.url : '', '', data.results.length, 'error');
  }
}

async function clearJobResults(jobId) {
  await chrome.runtime.sendMessage({ action: 'clearJob', jobId });
  const job = queue.find(j => j.id === jobId);
  if (job) { job.resultCount = 0; job.status = 'pending'; }
  saveQueue();
  renderQueue();
  logQ('Cleared results.', 'warn');
}

function removeJob(jobId) {
  queue = queue.filter(j => j.id !== jobId);
  saveQueue();
  renderQueue();
}

async function clearAll() {
  if (!confirm('Clear ALL saved results? This cannot be undone.')) return;
  await chrome.runtime.sendMessage({ action: 'clearAllJobs' });
  queue.forEach(j => { j.resultCount = 0; j.status = 'pending'; });
  saveQueue();
  renderQueue();
  logQ('All results cleared.', 'warn');
}

// ── Navigation helpers ────────────────────────────────────────────────────────

// ASP.NET WebForms pagination driver (timingsports.com is a WebForms site).
// Simulated .click() on the "Next Page" control can be ignored (isTrusted
// checks) or repost the form without the page event — the server then just
// re-renders page 1. Calling __doPostBack directly in the page's MAIN world
// with the pager's real event target is the reliable path.
async function tryWebFormsNextPage(tabId) {
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      world: 'MAIN',
      func: () => {
        // Locate the actual Next control (prefer the last = bottom pager)
        const controls = Array.from(document.querySelectorAll('input[type=button],input[type=submit],button,a')).filter(el => {
          const t = (el.value || el.textContent || el.title || '').trim().toLowerCase();
          return t === 'next page' || t === 'next' || t === 'next \u00bb' || t === '\u00bb';
        });
        if (!controls.length) return { ok: false, reason: 'no Next control found in page' };
        const el = controls[controls.length - 1];
        const html = (el.outerHTML || '').substring(0, 260);
        if (el.disabled || /\bdisabled\b/.test(el.className || '')) {
          return { ok: false, reason: 'Next control disabled — last page', lastPage: true, html };
        }
        try {
          // 1) Inline onclick — classic WebForms (__doPostBack lives here)
          const oc = el.getAttribute('onclick');
          if (oc) {
            (new Function(oc)).call(el);
            return { ok: true, clickedText: 'Next Page', method: 'inline-onclick', navigated: true, html };
          }
          // 2) javascript: href
          const href = el.getAttribute('href') || '';
          if (href.toLowerCase().startsWith('javascript:')) {
            const code = decodeURIComponent(href.slice(11));
            if (code && code !== ';' && code !== 'void(0);' && code !== 'void(0)') {
              (new Function(code)).call(el);
              return { ok: true, clickedText: 'Next Page', method: 'href-js', navigated: true, html };
            }
          }
          // 3) Submit button — requestSubmit(el) is the spec-correct programmatic
          //    click: includes the button's name/value as form submitter
          if ((el.type === 'submit' || el.type === 'image') && el.form) {
            el.form.requestSubmit(el);
            return { ok: true, clickedText: 'Next Page', method: 'requestSubmit', navigated: true, html };
          }
          // 4) Named non-submit input in a form — post with its name/value so the
          //    server routes the click event (WebForms routes by control name)
          if (el.form && el.name) {
            if (typeof __doPostBack === 'function') {
              __doPostBack(el.name, '');
            } else {
              const hidden = document.createElement('input');
              hidden.type = 'hidden'; hidden.name = el.name; hidden.value = el.value || 'Next Page';
              el.form.appendChild(hidden);
              el.form.submit();
            }
            return { ok: true, clickedText: 'Next Page', method: 'named-post', navigated: true, html };
          }
          // 5) Full pointer event sequence in page context (covers listeners on
          //    mousedown/pointerdown that a bare .click() never fires)
          ['pointerdown','mousedown','pointerup','mouseup','click'].forEach(t => {
            el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }));
          });
          return { ok: true, clickedText: 'Next Page', method: 'event-seq', navigated: false, html };
        } catch(e) {
          return { ok: false, reason: 'activation error: ' + e.message, html };
        }
      }
    });
    return (res && res.result) || { ok: false, reason: 'no result from injection' };
  } catch(e) { return { ok: false, reason: 'WebForms injection error: ' + e.message }; }
}

async function clickNextPageInTab(tabId, siteUrl) {
  // WebForms sites: drive __doPostBack directly — simulated clicks are unreliable
  if (siteUrl && siteUrl.includes('timingsports.com')) {
    const wf = await tryWebFormsNextPage(tabId);
    if (wf.ok || wf.lastPage) return wf;
    // No silent fallthrough — always show why the driver didn't handle it
    logQ('WebForms driver: ' + (wf.reason || 'unknown failure'), 'warn');
    if (wf.html) logQ('pager: ' + wf.html.substring(0, 140), 'info');
  }
  // Try content script first
  try {
    const nav = await chrome.tabs.sendMessage(tabId, { action: 'clickNextPage' });
    if (nav.ok) return nav;
  } catch(e) {}
  // Fallback: executeScript injection
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        const inputs = Array.from(document.querySelectorAll('input[type=button],input[type=submit]'));
        for (const inp of inputs) {
          if ((inp.value||'').toLowerCase().includes('next')) {
            if (inp.disabled) return { ok: false, reason: 'disabled' };
            inp.click(); return { ok: true, clickedText: inp.value, method: 'injection' };
          }
        }
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
        while (walker.nextNode()) {
          const el = walker.currentNode;
          if (el.children.length < 3 && el.textContent.trim().toLowerCase() === 'next page') {
            el.click(); return { ok: true, clickedText: el.textContent.trim(), tag: el.tagName, method: 'injection' };
          }
        }
        const allInputs = Array.from(document.querySelectorAll('input')).map(i => i.type+':'+(i.value||i.id||'?'));
        return { ok: false, reason: 'Not found. Inputs: ' + allInputs.join(', ') };
      }
    });
    return res.result || { ok: false, reason: 'No result' };
  } catch(e) { return { ok: false, reason: 'Injection error: ' + e.message }; }
}

async function waitForFirstRow(tabId, timeoutMs) {
  let waited = 0;
  while (waited < timeoutMs) {
    const row = await getFirstRowText(tabId);
    if (row) return;
    await sleep(400);
    waited += 400;
  }
}

async function getFirstRowText(tabId) {
  try {
    const [res] = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        // Standard table row
        const row = document.querySelector('table tbody tr:first-child');
        if (row) return row.textContent.trim().substring(0, 60);
        // Div-based rows (raceresult.com, virtual-scroll sites) — look for a row containing a race time
        const candidates = document.querySelectorAll('[class*="row"],[class*="result"],[class*="list-item"],[class*="entry"]');
        for (const el of candidates) {
          const t = el.textContent.trim();
          if (t.length > 8 && /\d{1,2}:\d{2}/.test(t)) return t.substring(0, 60);
        }
        return null;
      }
    });
    return res && res.result;
  } catch(e) { return null; }
}

function buildBaseUrl(url) {
  try {
    const u = new URL(url);
    u.searchParams.delete('page');
    u.searchParams.delete('per_page');
    u.searchParams.delete('page_size');
    u.pathname = u.pathname.replace(/\/page\/\d+\/?$/, '/');
    return u.toString();
  } catch(e) { return null; }
}
function buildPageUrl(base, page) {
  try {
    const u = new URL(base);
    if (page > 1) u.searchParams.set('page', page);
    else u.searchParams.delete('page');
    return u.toString();
  } catch(e) { return base + (base.includes('?') ? '&' : '?') + 'page=' + page; }
}
async function waitForTabLoad(tabId) {
  return new Promise(resolve => {
    const fn = (id, info) => { if (id === tabId && info.status === 'complete') { chrome.tabs.onUpdated.removeListener(fn); resolve(); } };
    chrome.tabs.onUpdated.addListener(fn);
    setTimeout(resolve, 7000);
  });
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── Manual scrape tab ─────────────────────────────────────────────────────────
let manualJobId = 'manual';

async function detectCurrentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const url = tab.url || '';
  const isSupported = SUPPORTED.some(s => url.includes(s));
  const dot = document.getElementById('siteDot');
  const label = document.getElementById('siteLabel');
  const info = document.getElementById('pageInfo');
  if (!isSupported) {
    dot.className = 'dot dot-red'; label.textContent = 'Unsupported page';
    info.innerHTML = '<span style="color:#dc2626">Navigate to a supported race results page.</span>';
    return;
  }
  dot.className = 'dot dot-orange'; label.textContent = 'Connecting...';
  try {
    const resp = await chrome.tabs.sendMessage(tab.id, { action: 'ping' });
    if (resp && resp.ok) { dot.className = 'dot dot-green'; label.textContent = resp.site + ' · ready'; }
    const pi = await chrome.tabs.sendMessage(tab.id, { action: 'getPageInfo' });
    if (pi) {
      let html = '<strong>' + (pi.title || 'Race Results') + '</strong>';
      if (pi.currentPage) html += '<br>Page ' + pi.currentPage;
      if (pi.totalResults) html += ' · ~' + pi.totalResults.toLocaleString() + ' results';
      info.innerHTML = html;
      if (!document.getElementById('manualName').value) document.getElementById('manualName').placeholder = pi.title || '';
    }
  } catch(e) { dot.className = 'dot dot-orange'; label.textContent = 'Reload page if stuck'; }
  ['btnScrape','btnAppend','btnDebug'].forEach(id => document.getElementById(id).disabled = false);
  const data = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId: manualJobId });
  document.getElementById('btnDlCSV').disabled = !data.results.length;
  document.getElementById('btnSheets').disabled = !data.results.length;
}

async function scrapeCurrent() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  logS('Scraping...', 'info');
  let preferDom = false;
  if ((tab.url || '').includes('raceresult.com')) preferDom = await expandAllInTab(tab.id, m => logS(m, 'info'));
  try {
    const resp = await chrome.tabs.sendMessage(tab.id, preferDom ? { action: 'scrape', preferDom: true } : { action: 'scrape' });
    if (!resp || !resp.ok) { logS('Error: ' + (resp ? resp.error : 'No response'), 'err'); audit('preview', getManualName(), tab.url, '', 0, 'error'); return; }
    logS('Found ' + resp.results.length + ' rows', 'ok');
    audit('preview', getManualName(), tab.url, '', resp.results.length, 'ok');
    if (resp.debug) logS('⚠ ' + resp.debug, 'warn');
    if (resp.results[0]) logS('Cols: ' + Object.keys(resp.results[0]).join(', '), 'info');
  } catch(e) { logS('Failed: ' + e.message, 'err'); }
}

async function scrapeAndAppend() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let preferDom = false;
  if ((tab.url || '').includes('raceresult.com')) preferDom = await expandAllInTab(tab.id, m => logS(m, 'info'));
  try {
    const [sr, pi] = await Promise.all([
      chrome.tabs.sendMessage(tab.id, preferDom ? { action: 'scrape', preferDom: true } : { action: 'scrape' }),
      chrome.tabs.sendMessage(tab.id, { action: 'getPageInfo' })
    ]);
    if (!sr || !sr.ok) { logS('Error: ' + (sr ? sr.error : 'No response'), 'err'); audit('scrape', getManualName(), tab.url, pi ? pi.currentPage : '', 0, 'error'); return; }
    const bg = await chrome.runtime.sendMessage({ action: 'appendResults', jobId: manualJobId, results: sr.results, page: pi ? pi.currentPage : '?' });
    audit('scrape', getManualName(), tab.url, pi ? pi.currentPage : '', sr.results.length, 'ok');
    logS('Added ' + sr.results.length + ' rows. Total: ' + bg.total, 'ok');
    document.getElementById('btnDlCSV').disabled = false;
    document.getElementById('btnSheets').disabled = false;
  } catch(e) { logS('Failed: ' + e.message, 'err'); }
}

async function runDebug() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const resp = await chrome.tabs.sendMessage(tab.id, { action: 'debugDom' });
    if (resp && resp.debug) resp.debug.forEach(l => logS(l, 'info'));
  } catch(e) { logS('Debug failed: ' + e.message, 'err'); }
}

function getManualName() {
  return document.getElementById('manualName').value.trim() ||
         document.getElementById('manualName').placeholder || 'race_results';
}

async function downloadManualCSV() {
  const data = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId: manualJobId });
  if (!data.results.length) { logS('No results.', 'warn'); return; }
  const name = getManualName().replace(/[^a-z0-9\s\-_]/gi,'').trim() + '.csv';
  const blob = new Blob([buildCSV(data.results)], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  audit('export-csv', getManualName(), '', '', data.results.length, 'ok', name);
  logS('Downloaded: ' + name, 'ok');
}

async function exportManualSheets() {
  const data = await chrome.runtime.sendMessage({ action: 'getJobResults', jobId: manualJobId });
  if (!data.results.length) { logS('No results.', 'warn'); return; }
  const title = getManualName();
  logS('Exporting to Sheets...', 'info');
  const resp = await chrome.runtime.sendMessage({ action: 'exportToSheets', title, rows: data.results });
  if (resp.ok) {
    logS('Sheet created!', 'ok');
    audit('export-sheets', title, '', '', data.results.length, 'ok', resp.url);
    document.getElementById('sheetLink').href = resp.url;
    document.getElementById('sheetLink').textContent = resp.title;
    document.getElementById('linkResult').style.display = 'block';
    chrome.tabs.create({ url: resp.url });
  } else {
    logS('Failed: ' + resp.error, 'err');
  }
}

// ── CSV builder ───────────────────────────────────────────────────────────────
function buildCSV(rows) {
  if (!rows.length) return '';
  const preferred = ['Position','Name','Bib','Time','Net Time','Nationality','Category','Category Position','Gender','Gender Position'];
  const allKeys = [...new Set([...preferred, ...rows.flatMap(r => Object.keys(r))])].filter(k => rows.some(r => r[k] !== undefined && r[k] !== ''));
  const esc = v => { const s = String(v??''); return (s.includes(',')||s.includes('"')||s.includes('\n')) ? '"'+s.replace(/"/g,'""')+'"' : s; };
  return [allKeys.join(','), ...rows.map(r => allKeys.map(k => esc(r[k]??'')).join(','))].join('\n');
}

// ── Logging ───────────────────────────────────────────────────────────────────
function logQ(msg, type) { logTo('logQueue', msg, type); }
function logS(msg, type) { logTo('logScrape', msg, type); }
function logTo(id, msg, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.style.display = 'block';
  const line = document.createElement('div');
  if (type) line.className = 'log-' + type;
  line.textContent = '› ' + msg;
  el.appendChild(line);
  el.scrollTop = el.scrollHeight;
}

// ── Audit log ─────────────────────────────────────────────────────────────────
// Fire-and-forget: audit must never block or break a scrape.
function audit(event, jobName, url, page, rows, status, destination) {
  try {
    chrome.runtime.sendMessage({ action: 'auditEvent', event, jobName, url, page, rows, status, destination })
      .then(r => { const el = document.getElementById('auditCount'); if (el && r && r.total != null) el.textContent = r.total; })
      .catch(() => {});
  } catch(e) {}
}

async function refreshAuditCount() {
  try {
    const r = await chrome.runtime.sendMessage({ action: 'getAuditLog' });
    const el = document.getElementById('auditCount');
    if (el && r && r.ok) el.textContent = r.total;
    const btn = document.getElementById('btnAuditCSV');
    if (btn) btn.disabled = !(r && r.total);
  } catch(e) {}
}

async function downloadAuditCSV() {
  const r = await chrome.runtime.sendMessage({ action: 'getAuditLog' });
  if (!r || !r.entries || !r.entries.length) { logQ('Audit log is empty.', 'warn'); return; }
  const keys = ['timestamp','action','jobName','url','page','rows','status','destination'];
  const head = ['Timestamp','Action','Job / Event Name','Source URL','Page','Rows','Status','Destination'];
  const esc = v => { const s = String(v??''); return (s.includes(',')||s.includes('"')||s.includes('\n')) ? '"'+s.replace(/"/g,'""')+'"' : s; };
  const csv = [head.join(','), ...r.entries.map(e => keys.map(k => esc(e[k])).join(','))].join('\n');
  const name = 'scrape_audit_log_' + new Date().toISOString().slice(0,10) + '.csv';
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  logQ('Audit log downloaded: ' + name + ' (' + r.entries.length + ' entries)', 'ok');
}

async function clearAuditLog() {
  if (!confirm('Clear the entire scrape audit log? This cannot be undone.')) return;
  await chrome.runtime.sendMessage({ action: 'clearAuditLog' });
  await refreshAuditCount();
  logQ('Audit log cleared.', 'warn');
}

// ── Trusted click via Chrome debugger protocol ────────────────────────────────
// Dispatches a REAL mouse event at the control's coordinates. Unlike element
// .click() or dispatchEvent, this produces isTrusted:true events — if the
// site's handler filters synthetic events, this is indistinguishable from a
// human click. Chrome shows a "started debugging" info bar during the click;
// it disappears when we detach. Used only when normal activation fails.
async function trustedClickNextPage(tabId) {
  const locate = () => {
    const controls = Array.from(document.querySelectorAll('input[type=button],input[type=submit],button,a')).filter(el => {
      const t = (el.value || el.textContent || '').trim().toLowerCase();
      return t === 'next page' || t === 'next';
    });
    if (!controls.length) return null;
    const el = controls[controls.length - 1];
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), html: (el.outerHTML || '').substring(0, 200) };
  };
  let attached = false;
  try {
    // Scroll into view, then re-measure after layout settles
    let [res] = await chrome.scripting.executeScript({ target: { tabId }, func: locate });
    if (!res || !res.result) return { ok: false, reason: 'trusted-click: no Next control found' };
    await sleep(400);
    [res] = await chrome.scripting.executeScript({ target: { tabId }, func: locate });
    const p = res && res.result;
    if (!p) return { ok: false, reason: 'trusted-click: control vanished' };

    await chrome.debugger.attach({ tabId }, '1.3');
    attached = true;
    await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchMouseEvent', { type: 'mouseMoved',    x: p.x, y: p.y });
    await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchMouseEvent', { type: 'mousePressed',  x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await chrome.debugger.sendCommand({ tabId }, 'Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await chrome.debugger.detach({ tabId });
    attached = false;
    return { ok: true, clickedText: 'Next Page', method: 'cdp-trusted-click', html: p.html };
  } catch(e) {
    if (attached) { try { await chrome.debugger.detach({ tabId }); } catch(_) {} }
    return { ok: false, reason: 'trusted-click: ' + e.message };
  }
}

async function getRowRangeInTab(tabId) {
  try {
    const r = await chrome.tabs.sendMessage(tabId, { action: 'getRowRange' });
    return r || null;
  } catch(e) { return null; }
}

// ── Expand "show all" result lists (my.raceresult.com) ────────────────────────
// Clicks "show all N participants", then polls the row count until it stops
// growing, so the scrape sees the complete field rather than the first 10.
// ── Select a raceresult contest from the dropdown before scraping ─────────────
// Distances (21KM/10KM/5KM) share one URL, so each queued job must re-select its
// contest. Returns true once selected (and the table has re-rendered to it).
async function selectContestInTab(tabId, hint, logFn) {
  const rowBefore = await getFirstRowText(tabId);
  let r = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try { r = await chrome.tabs.sendMessage(tabId, { action: 'selectContest', contestHint: hint }); } catch(e) {}
    if (r && r.ok) break;
    await sleep(600);
  }
  if (!r || !r.ok) {
    logFn('Contest "' + hint + '" not selected' + (r && r.reason ? ' (' + r.reason + ')' : '') + ' — scraping current view.');
    return false;
  }
  if (r.already) { logFn('Contest "' + r.selected + '" already active.'); return true; }
  logFn('Selected contest "' + r.selected + '" — waiting for its results to load...');
  // Wait until the first row changes, proving the table re-rendered to the new contest
  let waited = 0;
  while (waited < 8000) {
    await sleep(400); waited += 400;
    const rowAfter = await getFirstRowText(tabId);
    if (rowAfter && rowBefore && rowAfter !== rowBefore) break;
    if (rowAfter && !rowBefore) break;
  }
  await sleep(400);
  return true;
}

async function expandAllInTab(tabId, logFn, contestHint) {
  // The results (and the "show all" link) render asynchronously after load —
  // retry a few times so we don't give up before the link exists.
  let r = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try { r = await chrome.tabs.sendMessage(tabId, { action: 'expandAll', contestHint: contestHint || null }); } catch(e) {}
    if (r && r.ok) break;
    await sleep(700);
  }
  if (!r || !r.ok) return false;
  if (r.sections && r.sections.length > 1) {
    logFn('This page stacks ' + r.sections.length + ' contests: ' + r.sections.join(', '));
  }
  logFn('Clicked "' + r.clicked + '"' + (r.section ? ' for "' + r.section + '"' : '') + ' — waiting for all rows to load...');
  let last = -1, stable = 0, waited = 0;
  while (waited < 30000 && stable < 3) {
    await sleep(700); waited += 700;
    let c = null;
    try { c = await chrome.tabs.sendMessage(tabId, { action: 'getRowCount' }); } catch(e) {}
    const n = c ? c.count : 0;
    if (n === last && n > 0) stable++;
    else { stable = 0; last = n; }
  }
  logFn('Rows loaded: ' + (last > 0 ? last : 'unknown'));
  return last > 10;
}
