// background.js - network sniffer + per-job storage + Sheets export

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {

  // ── Queue ──────────────────────────────────────────────────────────────────
  if (msg.action === 'getQueue') {
    chrome.storage.local.get(['queue'], d => sendResponse({ queue: d.queue || [] }));
    return true;
  }
  if (msg.action === 'saveQueue') {
    chrome.storage.local.set({ queue: msg.queue }, () => sendResponse({ ok: true }));
    return true;
  }

  // ── Per-job results ────────────────────────────────────────────────────────
  if (msg.action === 'appendResults') {
    const key = 'job_' + msg.jobId;
    chrome.storage.local.get([key], d => {
      const existing = d[key] || { results: [], pages: [] };
      const merged = existing.results.concat(msg.results);
      const upd = {}; upd[key] = { results: merged, pages: existing.pages.concat([msg.page]) };
      chrome.storage.local.set(upd, () => sendResponse({ total: merged.length }));
    });
    return true;
  }
  if (msg.action === 'getJobResults') {
    const key = 'job_' + msg.jobId;
    chrome.storage.local.get([key], d => sendResponse(d[key] || { results: [], pages: [] }));
    return true;
  }
  if (msg.action === 'clearJob') {
    const key = 'job_' + msg.jobId;
    const upd = {}; upd[key] = { results: [], pages: [] };
    chrome.storage.local.set(upd, () => sendResponse({ ok: true }));
    return true;
  }
  if (msg.action === 'clearAllJobs') {
    chrome.storage.local.get(null, all => {
      const jobKeys = Object.keys(all).filter(k => k.startsWith('job_'));
      chrome.storage.local.remove(jobKeys, () => sendResponse({ ok: true }));
    });
    return true;
  }

  // ── Audit log ──────────────────────────────────────────────────────────────
  // One entry per scrape / export event. Persisted in chrome.storage.local so
  // it survives browser restarts and is independent of job result clearing.
  if (msg.action === 'auditEvent') {
    chrome.storage.local.get(['auditLog'], d => {
      const auditLog = d.auditLog || [];
      auditLog.push({
        timestamp: new Date().toISOString(),
        action: msg.event || 'scrape',        // scrape | preview | export-csv | export-sheets
        jobName: msg.jobName || '',
        url: msg.url || '',                    // source URL scraped
        page: msg.page != null ? msg.page : '',
        rows: msg.rows != null ? msg.rows : '',
        status: msg.status || 'ok',            // ok | empty | duplicates | rate-limited | 404 | error
        destination: msg.destination || '',    // CSV filename or Sheets URL for exports
      });
      if (auditLog.length > 5000) auditLog.splice(0, auditLog.length - 5000);
      chrome.storage.local.set({ auditLog }, () => sendResponse({ ok: true, total: auditLog.length }));
    });
    return true;
  }
  if (msg.action === 'getAuditLog') {
    chrome.storage.local.get(['auditLog'], d => {
      const auditLog = d.auditLog || [];
      sendResponse({ ok: true, entries: auditLog, total: auditLog.length });
    });
    return true;
  }
  if (msg.action === 'clearAuditLog') {
    chrome.storage.local.set({ auditLog: [] }, () => sendResponse({ ok: true }));
    return true;
  }

  // ── Sheets export ──────────────────────────────────────────────────────────
  if (msg.action === 'exportToSheets') {
    exportToGoogleSheets(msg.title, msg.rows)
      .then(r => sendResponse({ ok: true, url: r.url, title: r.title }))
      .catch(e => sendResponse({ ok: false, error: e.message }));
    return true;
  }
});


// ── Google Sheets export ──────────────────────────────────────────────────────
async function exportToGoogleSheets(title, rows) {
  const token = await getAuthToken();
  const preferred = ['Position','Name','Bib','Time','Net Time','Nationality','Category','Category Position','Gender','Gender Position'];
  const allKeys = [...new Set([...preferred, ...rows.flatMap(r => Object.keys(r))])].filter(k => rows.some(r => r[k] !== undefined && r[k] !== ''));
  const values = [allKeys, ...rows.map(r => allKeys.map(k => r[k] ?? ''))];
  const cr = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method:'POST', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
    body: JSON.stringify({ properties:{title}, sheets:[{properties:{title:'Results',gridProperties:{frozenRowCount:1}}}] })
  });
  if (!cr.ok) { const e=await cr.json(); throw new Error('Create: '+(e.error?.message||cr.status)); }
  const sid = (await cr.json()).spreadsheetId;
  const wr = await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+sid+'/values/Results!A1?valueInputOption=RAW', {
    method:'PUT', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
    body: JSON.stringify({values})
  });
  if (!wr.ok) { const e=await wr.json(); throw new Error('Write: '+(e.error?.message||wr.status)); }
  await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+sid+':batchUpdate', {
    method:'POST', headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
    body: JSON.stringify({requests:[
      {repeatCell:{range:{sheetId:0,startRowIndex:0,endRowIndex:1},cell:{userEnteredFormat:{textFormat:{bold:true,foregroundColor:{red:1,green:1,blue:1}},backgroundColor:{red:0.07,green:0.58,blue:0.75},horizontalAlignment:'CENTER'}},fields:'userEnteredFormat(textFormat,backgroundColor,horizontalAlignment)'}},
      {autoResizeDimensions:{dimensions:{sheetId:0,dimension:'COLUMNS',startIndex:0,endIndex:allKeys.length}}},
      {addBanding:{bandedRange:{range:{sheetId:0,startRowIndex:1,endRowIndex:rows.length+1,startColumnIndex:0,endColumnIndex:allKeys.length},rowProperties:{firstBandColor:{red:1,green:1,blue:1},secondBandColor:{red:0.93,green:0.97,blue:0.99}}}}}
    ]})
  });
  return { url: 'https://docs.google.com/spreadsheets/d/'+sid, title };
}

function getAuthToken() {
  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({interactive:true}, token => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(token);
    });
  });
}
