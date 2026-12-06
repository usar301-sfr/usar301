/**
 * USAR 301 Inventory – Summerville Fire-Rescue Special Operations
 * Google Apps Script backend. Data lives in the Google Sheet this script is attached to.
 *
 * One-time setup: run setup() from the editor (Run ▸ setup), then Deploy ▸ New deployment ▸ Web app.
 */

const INV = 'Inventory';
const LOG = 'Log';
const CREW = 'Crew';
const CREW_HEADERS = ['Shift', 'Unit', 'Position', 'Name'];
const ADMINS = 'Admins';
const ADMIN_HEADERS = ['Name', 'PIN'];
const SEED_ADMINS = ['Chris Savage', 'Chad Lobo'];
const ASSIGN = 'Assignments';
const ASSIGN_HEADERS = ['Section', 'Shift', 'Unit', 'Check Every (days)'];
const TICKETS = 'Tickets';
const SIGNINS = 'Sign-ins';
const SIGNIN_HEADERS = ['Time', 'Event', 'Name', 'Unit', 'Device'];
const TICKET_HEADERS = ['ID', 'Submitted', 'Name', 'Unit', 'Type', 'Where', 'Priority', 'Title', 'Details', 'Status', 'Admin Reply', 'Updated', 'Updated By'];
const ALERTS = 'Alerts';
const ALERT_HEADERS = ['ID', 'Created', 'By', 'Unit', 'Type', 'Title', 'Details', 'Pinned', 'Active', 'Expires', 'Ended', 'Ended By', 'Responses'];
const ALERT_TYPES = ['INFO', 'CONDITION', 'URGENT', 'TIMER', 'PAR'];
const SENDERS = 'Alert Senders';
const SENDER_HEADERS = ['Name', 'PIN', 'Role'];
const TICKET_STATUS = ['New', 'Reviewing', 'Planned', 'Done', "Won't do"];
const INV_HEADERS = ['ID', 'Location', 'Category', 'Item', 'Unit', 'Full Load', 'On Hand',
  'Spec / Model #', 'Reorder From', 'Unit Price', 'Notes', 'Last Updated', 'Updated By', 'Color', 'Kit Contents'];
const LOG_HEADERS = ['Timestamp', 'Action', 'Item ID', 'Item', 'Qty', 'On Hand After',
  'Incident #', 'Name', 'Unit', 'Notes', 'Type', 'Location / Training', 'Entry ID'];

// Actions and what they do to On Hand
const ACTIONS = {
  USED: -1,       // used on a call / training
  RETURNED: 1,    // came back to the truck
  REPLACE: -1,    // damaged / used up – pulled from service, needs replacing
  RESTOCKED: 1,   // new stock put on the truck
  COUNT: 0,       // check-off count (sets On Hand to the counted number)
  TRANSFER: 0,    // gear already out moved from one person/unit to another (no change on the truck)
  CLOSED: 0,      // incident / training closed out (no change on the truck)
  REOPENED: 0     // closed incident / training opened again
};

// Optional: link to the Special Ops patch image for the browser tab / bookmark icon.
// See the deploy guide ("App icon") – paste the link between the quotes.
const FAVICON_URL = '';

/**
 * Web app entry.
 *  - No parameters: serves the full app page (Index.html) – works on its own as a backup link.
 *  - ?api=fn / POST {fn, args}: JSON API used by the GitHub Pages copy of the app.
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.api) {
    let args = [];
    try { args = JSON.parse(e.parameter.args || '[]'); } catch (x) {}
    return api_(e.parameter.api, args);
  }
  const page = HtmlService.createTemplateFromFile('Index').evaluate();
  if (FAVICON_URL) page.setFaviconUrl(FAVICON_URL);
  return page
    .setTitle('USAR 301 Inventory')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .addMetaTag('mobile-web-app-capable', 'yes')
    .addMetaTag('apple-mobile-web-app-capable', 'yes');
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) {}
  return api_(body.fn, Array.isArray(body.args) ? body.args : []);
}

/** Only these server functions can be called from the GitHub page. */
const API_FNS = {
  getData: (me) => getData(me),
  ping: (me) => ping(me),
  signEvent: (me, ev) => signEvent(me, ev),
  getPresence: (auth) => getPresence(auth),
  logEntry: (entry) => logEntry(entry),
  getFullLog: () => getFullLog(),
  getWeather: (lat, lon) => getWeather(lat, lon),
  searchPlace: (q) => searchPlace(q),
  adminLogin: (auth) => adminLogin(auth),
  saveItem: (auth, item) => saveItem(auth, item),
  deleteItem: (auth, id) => deleteItem(auth, id),
  saveCrew: (auth, rows) => saveCrew(auth, rows),
  saveAssignments: (auth, rows) => saveAssignments(auth, rows),
  submitTicket: (t) => submitTicket(t),
  getTickets: () => getTickets(),
  updateTicket: (auth, id, status, reply) => updateTicket(auth, id, status, reply),
  getAlerts: (me) => getAlerts(me),
  alertResponses: (auth) => { senderAuth_(auth); return readAlerts_(true); },
  senderLogin: (auth) => { senderAuth_(auth); return true; },
  createAlert: (me, a) => createAlert(me, a),
  respondAlert: (me, id, status, note) => respondAlert(me, id, status, note),
  clearAlert: (me, id, how) => clearAlert(me, id, how)
};

function api_(fn, args) {
  let out;
  try {
    if (!Object.prototype.hasOwnProperty.call(API_FNS, fn)) throw new Error('Unknown request');
    out = { result: API_FNS[fn].apply(null, args || []) };
  } catch (err) {
    out = { error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/** Creates the Inventory and Log tabs and loads the starting item list. Safe to run once. */
function setup() {
  const ss = SpreadsheetApp.getActive();
  let inv = ss.getSheetByName(INV);
  if (!inv) inv = ss.insertSheet(INV);
  if (inv.getLastRow() === 0) {
    inv.appendRow(INV_HEADERS);
    const rows = SEED_ITEMS.map((it, i) => [
      'I' + String(i + 1).padStart(3, '0'), it.loc, it.cat, it.item, it.unit,
      it.full === null ? '' : it.full, it.full === null ? '' : it.full,
      it.spec || '', it.src || '', it.price === undefined ? '' : it.price, it.notes || '', new Date(), 'Setup', it.color || '', kitText_(it.kit)
    ]);
    inv.getRange(2, 1, rows.length, INV_HEADERS.length).setValues(rows);
    inv.setFrozenRows(1);
    inv.getRange(1, 1, 1, INV_HEADERS.length).setFontWeight('bold').setBackground('#15202b').setFontColor('#ffffff');
  }
  let log = ss.getSheetByName(LOG);
  if (!log) log = ss.insertSheet(LOG);
  if (log.getLastRow() === 0) {
    log.appendRow(LOG_HEADERS);
    log.setFrozenRows(1);
    log.getRange(1, 1, 1, LOG_HEADERS.length).setFontWeight('bold').setBackground('#15202b').setFontColor('#ffffff');
  }
  setupCrew_(ss);
  const first = ss.getSheetByName('Sheet1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(first);
}

/** Kit Contents column: "Hammer x1; Tape measure x1" — one line per piece in EACH kit. */
function kitText_(kit) {
  return (kit || []).map(k => (k.g ? '[' + k.g + '] ' : '') + k.n + ' x' + k.q +
    (k.s || k.p ? ' | ' + (k.s || '') + (k.p ? ' | $' + k.p : '') : '')).join('; ');
}
/** "[Sub-kit] Name x2 | spec / reorder | $15" — sub-kit, spec and price are optional. */
function parseKit_(s) {
  return String(s || '').split(';').map(x => x.trim()).filter(Boolean).map(x => {
    let g = ''; const gm = x.match(/^\[(.+?)\]\s*(.*)$/); if (gm) { g = gm[1].trim(); x = gm[2]; }
    const parts = x.split('|').map(v => v.trim()); x = parts[0];
    const m = x.match(/^(.*?)\s*x\s*(\d+)$/i); const o = m ? { n: m[1].trim(), q: Number(m[2]) } : { n: x, q: 1 };
    if (g) o.g = g;
    if (parts[1]) o.s = parts[1];
    const pr = parts.slice(1).find(v => /^\$\s*[\d.]+$/.test(v)); if (pr) { o.p = Number(pr.replace(/[$\s]/g, '')); if (o.s === pr) delete o.s; }
    return o;
  });
}

function readInventory_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(INV);
  const vals = sh.getDataRange().getValues();
  vals.shift();
  return vals.filter(r => r[0] !== '').map(r => ({
    id: String(r[0]), loc: r[1], cat: r[2], item: r[3], unit: r[4],
    full: r[5] === '' ? null : Number(r[5]),
    onHand: r[6] === '' ? null : Number(r[6]),
    spec: r[7], src: r[8], price: r[9] === '' ? null : Number(r[9]), notes: r[10],
    updated: r[11] instanceof Date ? r[11].toISOString() : String(r[11] || ''),
    updatedBy: r[12], color: r[13] || '', kit: parseKit_(r[14])
  }));
}

/** Offline mode added a 13th Log column (Entry ID): make sure the tab has room for it, with its header. */
function ensureLogCols_(sh) {
  const have = sh.getMaxColumns();
  if (have < LOG_HEADERS.length) sh.insertColumnsAfter(have, LOG_HEADERS.length - have);
  const h = sh.getRange(1, LOG_HEADERS.length, 1, 1);
  if (String(h.getValues()[0][0]) !== 'Entry ID') h.setValues([['Entry ID']]);
}
function readLog_(limit) {
  const sh = SpreadsheetApp.getActive().getSheetByName(LOG);
  ensureLogCols_(sh);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const n = Math.min(limit || 300, last - 1);
  const vals = sh.getRange(last - n + 1, 1, n, LOG_HEADERS.length).getValues();
  return vals.reverse().map(r => ({
    ts: r[0] instanceof Date ? r[0].toISOString() : String(r[0]),
    action: r[1], id: String(r[2]), item: r[3], qty: r[4], after: r[5],
    incident: r[6], name: r[7], unit: r[8], notes: r[9], kind: r[10] || '', details: r[11] || '', uid: r[12] || ''
  }));
}

/** Everything the page needs in one call. */
function getData(me) {
  ensureTabs_();
  if (me && me.name) seen_(me);
  return { items: readInventory_(), log: readLog_(300), crew: readCrew_(), admins: readAdmins_().map(a => a.name),
    assign: readAssign_(), ticketsOpen: readTickets_().filter(x => x.status === 'New').length, alerts: readAlerts_(me && me.name), senders: senderNames_(), serverTime: new Date().toISOString(), apiVersion: 8 };
}

/* ---------- Admins (PIN-protected) and section assignments ---------- */
function styleHead_(sh, n) {
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, n).setFontWeight('bold').setBackground('#15202b').setFontColor('#ffffff');
}
/** Creates the Admins and Assignments tabs the first time (Admins: type each PIN in column B). */
function ensureTabs_() {
  const ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName(ADMINS)) {
    const sh = ss.insertSheet(ADMINS);
    sh.getRange(1, 1, 1, 2).setValues([ADMIN_HEADERS]);
    sh.getRange(2, 1, SEED_ADMINS.length, 2).setValues(SEED_ADMINS.map(n => [n, '']));
    sh.getRange('B:B').setNumberFormat('@');
    styleHead_(sh, 2);
  }
  if (!ss.getSheetByName(TICKETS)) {
    const sh = ss.insertSheet(TICKETS);
    sh.getRange(1, 1, 1, TICKET_HEADERS.length).setValues([TICKET_HEADERS]);
    styleHead_(sh, TICKET_HEADERS.length);
  }
  if (!ss.getSheetByName(ALERTS)) {
    const sh = ss.insertSheet(ALERTS);
    sh.getRange(1, 1, 1, ALERT_HEADERS.length).setValues([ALERT_HEADERS]);
    styleHead_(sh, ALERT_HEADERS.length);
  }
  if (!ss.getSheetByName(SENDERS)) {
    // Who can send crew alerts. Starts with the roster's Staff and Battalion Chiefs – type each PIN in column B.
    const sh = ss.insertSheet(SENDERS);
    sh.getRange(1, 1, 1, SENDER_HEADERS.length).setValues([SENDER_HEADERS]);
    const rows = readCrew_().filter(c => c.shift.toLowerCase() === 'staff' || c.pos.toLowerCase() === 'bc')
      .map(c => [c.name, '', c.shift.toLowerCase() === 'staff' ? 'Staff · ' + c.unit : 'BC · ' + c.shift + ' Shift']);
    if (rows.length) sh.getRange(2, 1, rows.length, SENDER_HEADERS.length).setValues(rows);
    sh.getRange('B:B').setNumberFormat('@');
    styleHead_(sh, SENDER_HEADERS.length);
  }
  if (!ss.getSheetByName(SIGNINS)) {
    const sh = ss.insertSheet(SIGNINS);
    sh.getRange(1, 1, 1, SIGNIN_HEADERS.length).setValues([SIGNIN_HEADERS]);
    styleHead_(sh, SIGNIN_HEADERS.length);
  }
  if (!ss.getSheetByName(ASSIGN)) {
    const sh = ss.insertSheet(ASSIGN);
    sh.getRange(1, 1, 1, ASSIGN_HEADERS.length).setValues([ASSIGN_HEADERS]);
    styleHead_(sh, ASSIGN_HEADERS.length);
  }
}
function readAdmins_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ADMINS);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues()
    .filter(r => String(r[0]).trim()).map(r => ({ name: String(r[0]).trim(), pin: String(r[1]).trim() }));
}
function readAssign_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(ASSIGN);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({ loc: String(r[0]).trim(), shift: String(r[1]).trim(), unit: String(r[2]).trim(), every: r[3] === '' ? null : Number(r[3]) }));
}
/** Checks an admin's name + PIN. Locks that name for 15 minutes after 5 wrong tries. */
function auth_(a) {
  const name = String((a && a.name) || '').trim(), pin = String((a && a.pin) || '').trim();
  const cache = CacheService.getScriptCache(), key = 'pinfail_' + name.toLowerCase();
  const fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw new Error('Too many wrong PINs – try again in 15 minutes');
  const ok = readAdmins_().some(r => r.pin && r.name.toLowerCase() === name.toLowerCase() && r.pin === pin);
  if (!ok) { cache.put(key, String(fails + 1), 900); throw new Error('Wrong PIN, or not an admin'); }
  cache.remove(key);
  return name;
}
function adminLogin(a) { auth_(a); return true; }

/* ---------- Who's logged in (admins only) ----------
   Each open phone checks in about every 30–60 s. The live list is kept in the script cache for 6 hours (no Sheet writes);
   sign-in / sign-out events are also written to the Sign-ins tab as a permanent record. */
const PRESENCE_KEY = 'presence_v1', PRESENCE_TTL = 21600;
function presenceRead_() { try { return JSON.parse(CacheService.getScriptCache().get(PRESENCE_KEY) || '{}'); } catch (e) { return {}; } }
function seen_(me, gone) {
  const dev = clean_(me.dev, 40); if (!dev) return;
  const lock = LockService.getScriptLock(); if (!lock.tryLock(3000)) return;
  try {
    const m = presenceRead_(), now = Date.now(), cut = now - PRESENCE_TTL * 1000;
    Object.keys(m).forEach(k => { if (!(m[k].last > cut)) delete m[k]; });
    if (gone) delete m[dev];
    else {
      const o = m[dev] && m[dev].name === clean_(me.name, 60) ? m[dev] : { first: now };
      m[dev] = { name: clean_(me.name, 60), unit: clean_(me.unit, 60), device: clean_(me.device, 30), screen: clean_(me.screen, 30),
        on: clean_(me.on, 120), first: o.first, last: now };
    }
    CacheService.getScriptCache().put(PRESENCE_KEY, JSON.stringify(m), PRESENCE_TTL);
  } finally { lock.releaseLock(); }
}
function ping(me) { if (me && me.name) seen_(me); return true; }
function signEvent(me, ev) {
  if (!me || !me.name) return true;
  ensureTabs_();
  const sh = SpreadsheetApp.getActive().getSheetByName(SIGNINS);
  sh.getRange(sh.getLastRow() + 1, 1, 1, SIGNIN_HEADERS.length).setValues([[new Date(), ev === 'OUT' ? 'Signed out' : 'Signed in', clean_(me.name, 60), clean_(me.unit, 60), clean_(me.device, 30)]]);
  seen_(me, ev === 'OUT');
  return true;
}
function getPresence(a) {
  auth_(a);
  const m = presenceRead_(), now = Date.now();
  const list = Object.keys(m).map(k => Object.assign({ dev: k }, m[k])).sort((x, y) => y.last - x.last);
  const sh = SpreadsheetApp.getActive().getSheetByName(SIGNINS), events = [];
  if (sh && sh.getLastRow() > 1) {
    const n = Math.min(60, sh.getLastRow() - 1);
    sh.getRange(sh.getLastRow() - n + 1, 1, n, SIGNIN_HEADERS.length).getValues().reverse()
      .forEach(r => events.push({ ts: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), ev: r[1], name: r[2], unit: r[3], device: r[4] }));
  }
  return { now, list, events };
}
function adminLog_(who, action, id, item, notes) {
  const log = SpreadsheetApp.getActive().getSheetByName(LOG);
  log.getRange(log.getLastRow() + 1, 1, 1, LOG_HEADERS.length).setValues([[new Date(), action, id || '', clean_(item, 120), '', '', '', clean_(who, 60), 'Admin', clean_(notes, 500), 'Admin', '']]);
}
/** Add (no id) or edit (id) an inventory item. */
function saveItem(a, it) {
  const who = auth_(a);
  if (!it || !String(it.item || '').trim() || !String(it.loc || '').trim()) throw new Error('Item name and location are required');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(INV);
    const vals = sh.getDataRange().getValues();
    const num = v => v === '' || v == null || !isFinite(Number(v)) ? '' : Number(v);
    const kit = Array.isArray(it.kit) ? kitText_(it.kit.filter(k => k && String(k.n || '').trim()).map(k => ({ n: String(k.n).trim(), q: Math.max(1, Number(k.q) || 1), g: k.g ? String(k.g).trim() : undefined, s: k.s ? String(k.s).trim() : undefined, p: k.p === '' || k.p == null ? undefined : Number(k.p) }))) : '';
    const row = (id, onHand) => [id, clean_(it.loc, 80), clean_(it.cat, 40), clean_(it.item, 120), clean_(it.unit || 'EA', 12),
      num(it.full), onHand, clean_(it.spec, 200), clean_(it.src, 300), num(it.price), clean_(it.notes, 300), new Date(), who + ' – Admin', clean_(it.color, 20), kit];
    if (it.id) {
      const i = vals.findIndex((r, k) => k > 0 && String(r[0]) === String(it.id));
      if (i < 1) throw new Error('Item not found');
      const old = vals[i];
      const onHand = it.onHand === '' || it.onHand == null ? old[6] : num(it.onHand);
      sh.getRange(i + 1, 1, 1, INV_HEADERS.length).setValues([row(old[0], onHand)]);
      const ch = [];
      [[1, 'Location'], [3, 'Name'], [5, 'Full load'], [6, 'On hand'], [9, 'Price']].forEach(([c, l]) => {
        const nv = c === 6 ? onHand : row(old[0], onHand)[c]; if (String(old[c]) !== String(nv)) ch.push(l + ': ' + old[c] + ' → ' + nv); });
      adminLog_(who, 'ADMIN', old[0], it.item, 'Edited item' + (ch.length ? ' · ' + ch.join(' · ') : ''));
    } else {
      let max = 0; vals.forEach(r => { const m = /^I(\d+)$/.exec(String(r[0])); if (m) max = Math.max(max, Number(m[1])); });
      const id = 'I' + String(max + 1).padStart(3, '0');
      const full = num(it.full), onHand = it.onHand === '' || it.onHand == null ? full : num(it.onHand);
      // put it right after the last item in the same location so sections stay together
      let at = -1; vals.forEach((r, k) => { if (k > 0 && String(r[1]).trim().toLowerCase() === String(it.loc).trim().toLowerCase()) at = k; });
      if (at > 0) { sh.insertRowAfter(at + 1); sh.getRange(at + 2, 1, 1, INV_HEADERS.length).setValues([row(id, onHand)]); }
      else sh.getRange(sh.getLastRow() + 1, 1, 1, INV_HEADERS.length).setValues([row(id, onHand)]);
      adminLog_(who, 'ADMIN', id, it.item, 'Added item · ' + it.loc + ' · full load ' + full);
    }
  } finally { lock.releaseLock(); }
  return getData();
}
/** Removes an item from the Inventory tab. Its history stays in the Log. */
function deleteItem(a, id) {
  const who = auth_(a);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(INV);
    const vals = sh.getDataRange().getValues();
    const i = vals.findIndex((r, k) => k > 0 && String(r[0]) === String(id));
    if (i < 1) throw new Error('Item not found');
    adminLog_(who, 'ADMIN', vals[i][0], vals[i][3], 'Removed item from ' + vals[i][1]);
    sh.deleteRow(i + 1);
  } finally { lock.releaseLock(); }
  return getData();
}
function replaceTab_(name, headers, rows) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  const last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, headers.length).clearContent();
  if (rows.length) sh.getRange(2, 1, rows.length, headers.length).setValues(rows);
}
/** Replaces the crew roster. rows = [{shift, unit, pos, name}] */
function saveCrew(a, rows) {
  const who = auth_(a);
  const out = (rows || []).filter(r => r && String(r.name || '').trim())
    .map(r => [clean_(r.shift, 20), clean_(r.unit, 60), clean_(r.pos, 20), clean_(r.name, 60)]);
  if (!out.length) throw new Error('Roster is empty');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { replaceTab_(CREW, CREW_HEADERS, out); adminLog_(who, 'ADMIN', '', 'Crew roster', 'Roster saved · ' + out.length + ' people'); }
  finally { lock.releaseLock(); }
  return getData();
}
/** Replaces the section assignments. rows = [{loc, shift, unit, every}] */
function saveAssignments(a, rows) {
  const who = auth_(a);
  ensureTabs_();
  const out = (rows || []).filter(r => r && String(r.loc || '').trim() && (String(r.shift || '').trim() || String(r.unit || '').trim()))
    .map(r => [clean_(r.loc, 80), clean_(r.shift, 20), clean_(r.unit, 60), r.every === '' || r.every == null ? '' : Math.max(1, Number(r.every) || 1)]);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { replaceTab_(ASSIGN, ASSIGN_HEADERS, out); adminLog_(who, 'ADMIN', '', 'Check-off assignments', out.length + ' sections assigned'); }
  finally { lock.releaseLock(); }
  return getData();
}

/** Crew tab: the sign-in list. Edit it right in the sheet when the roster changes. */
function setupCrew_(ss) {
  let sh = ss.getSheetByName(CREW);
  if (!sh) sh = ss.insertSheet(CREW);
  if (sh.getLastRow() === 0) {
    sh.appendRow(CREW_HEADERS);
    const rows = SEED_CREW.map(c => [c.shift, c.unit, c.pos, c.name]);
    sh.getRange(2, 1, rows.length, 4).setValues(rows);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#15202b').setFontColor('#ffffff');
  }
}

function readCrew_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(CREW);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues()
    .filter(r => String(r[3]).trim())
    .map(r => ({ shift: String(r[0]).trim(), unit: String(r[1]).trim(), pos: String(r[2]).trim(), name: String(r[3]).trim() }));
}

/** Weather for the Weather tab: Open-Meteo forecast + National Weather Service place name and active alerts. Free, no keys. */
function getWeather(lat, lon) {
  lat = Number(lat); lon = Number(lon);
  if (!isFinite(lat) || !isFinite(lon)) throw new Error('Bad location');
  const reqs = UrlFetchApp.fetchAll([
    { url: wxForecastUrl_(lat, lon), muteHttpExceptions: true },
    { url: 'https://api.weather.gov/points/' + lat.toFixed(4) + ',' + lon.toFixed(4), muteHttpExceptions: true, headers: { 'User-Agent': 'USAR301-Inventory (Summerville Fire-Rescue)', Accept: 'application/geo+json' } },
    { url: 'https://api.weather.gov/alerts/active?point=' + lat.toFixed(4) + ',' + lon.toFixed(4), muteHttpExceptions: true, headers: { 'User-Agent': 'USAR301-Inventory (Summerville Fire-Rescue)', Accept: 'application/geo+json' } }
  ]);
  const j = r => { try { return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null; } catch (e) { return null; } };
  return { om: j(reqs[0]), pt: j(reqs[1]), al: j(reqs[2]) };
}
function searchPlace(q) {
  const r = UrlFetchApp.fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&countryCode=US&name=' + encodeURIComponent(String(q).slice(0, 60)), { muteHttpExceptions: true });
  return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : { results: [] };
}
function wxForecastUrl_(lat, lon) {
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day' +
    '&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code,wind_speed_10m,wind_gusts_10m' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_gusts_10m_max,sunrise,sunset,uv_index_max' +
    '&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto&forecast_days=3';
}

/** Full log history for the Reports screen (filtered on the page). */
function getFullLog() {
  return readLog_(1000000);
}

function clean_(s, max) { return String(s == null ? '' : s).replace(/^[=+\-@]/, "'$&").slice(0, max || 200); }

/**
 * Logs one or more entries. entry = {action, lines:[{id, qty}], incident, name, unit, notes, kind: 'Incident'|'Training', details}
 * COUNT lines set On Hand to qty; other actions add/subtract.
 */
function logEntry(entry) {
  if (!entry || !ACTIONS.hasOwnProperty(entry.action)) throw new Error('Unknown action');
  if (!entry.name) throw new Error('Name is required');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActive();
    const inv = ss.getSheetByName(INV);
    const log = ss.getSheetByName(LOG);
    // Offline mode: a phone may resend an entry whose reply was lost – an Entry ID already in the Log is applied only once
    ensureLogCols_(log);
    const uid = clean_(entry.uid, 64);
    if (uid) {   // look back 5,000 rows (a full check-off alone writes ~140)
      const lastRow = log.getLastRow(), n = Math.min(5000, lastRow - 1);
      if (n > 0 && log.getRange(lastRow - n + 1, 13, n, 1).getValues().some(r => String(r[0]) === uid)) return getData();
    }
    const vals = inv.getDataRange().getValues();
    const rowById = {};
    for (let i = 1; i < vals.length; i++) rowById[String(vals[i][0])] = i;
    const now = new Date();
    const who = clean_(entry.name, 60) + (entry.unit ? ' – ' + clean_(entry.unit, 30) : '');
    const logRows = [];
    (entry.lines || []).forEach(line => {
      const i = rowById[String(line.id)];
      if (i === undefined) return;
      const qty = Math.max(0, Number(line.qty) || 0);
      if (entry.action !== 'COUNT' && qty === 0) return;
      // A single piece pulled from / put back into a kit: logged, but the kit count itself doesn't change
      const piece = line.piece ? clean_(line.piece, 80) : '';
      if (piece && entry.action === 'COUNT') return;
      const cur = vals[i][6] === '' ? 0 : Number(vals[i][6]);
      const after = piece ? cur : entry.action === 'COUNT' ? qty : Math.max(0, cur + ACTIONS[entry.action] * qty);
      if (!piece) {
        inv.getRange(i + 1, 7).setValue(after);
        inv.getRange(i + 1, 12, 1, 2).setValues([[now, who]]);
        vals[i][6] = after;
      }
      const lnote = line.note || entry.notes || '';
      logRows.push([now, entry.action, vals[i][0], piece ? vals[i][3] + ' › ' + piece : vals[i][3], qty, after,
        clean_(entry.incident, 40), clean_(entry.name, 60), clean_(entry.unit, 30), clean_(piece ? 'Kit piece: ' + piece + (lnote ? ' · ' + lnote : '') : lnote, 500),
        entry.action === 'COUNT' ? 'Check-off' : (entry.kind || ''), clean_(entry.details, 200)]);
    });
    // Truck check (mileage, extinguisher, radios, tires) – one row per check-off
    if (entry.action === 'COUNT' && Array.isArray(entry.secNotes)) {
      entry.secNotes.slice().reverse().forEach(s => { if (s && String(s.note || '').trim())
        logRows.unshift([now, 'CHECK', '', 'Section note – ' + clean_(s.loc, 80), '', '', '', clean_(entry.name, 60), clean_(entry.unit, 30), clean_(s.note, 500), 'Check-off', '']); });
    }
    if (entry.action === 'CLOSED' || entry.action === 'REOPENED') {
      if (!String(entry.details || '').trim()) throw new Error('Pick the incident or training');
      logRows.push([now, entry.action, '', (entry.kind === 'Training' ? 'Training' : 'Incident') + (entry.action === 'CLOSED' ? ' closed out' : ' reopened'), '', '',
        clean_(entry.incident, 40), clean_(entry.name, 60), clean_(entry.unit, 30), clean_(entry.notes, 500), entry.kind === 'Training' ? 'Training' : 'Incident', clean_(entry.details, 200)]);
    }
    if (entry.action === 'COUNT' && entry.truck) {
      logRows.unshift([now, 'CHECK', '', 'Truck check', '', '', '', clean_(entry.name, 60), clean_(entry.unit, 30),
        clean_(entry.truck, 500), 'Check-off', '']);
    }
    logRows.forEach(r => { while (r.length < LOG_HEADERS.length - 1) r.push(''); r.push(uid); });
    if (logRows.length) log.getRange(log.getLastRow() + 1, 1, logRows.length, LOG_HEADERS.length).setValues(logRows);
  } finally {
    lock.releaseLock();
  }
  return getData();
}

/** Starting list – edit Full Load, locations etc. in the Inventory tab afterwards. */
const SEED_ITEMS = [
  {loc: 'Entry wall', cat: 'Rigging', item: 'Utility Rope', unit: 'EA', full: 6, notes: 'Hanging on the wall as you walk in'},
  {loc: 'Entry tote', cat: 'Shoring', item: 'Sole Plate 36"', unit: 'EA', full: 10},
  {loc: 'Entry tote', cat: 'Shoring', item: 'Double Gussets', unit: 'EA', full: 6, spec: '3/4" plywood'},
  {loc: 'Lumber racks', cat: 'Lumber', item: '4x4x12', unit: 'PC', full: 15, src: 'Berlin G. Myers', price: 17.00},
  {loc: 'Lumber racks', cat: 'Lumber', item: '4x4x16', unit: 'PC', full: 15, src: 'Berlin G. Myers', price: 22.67},
  {loc: 'Lumber racks', cat: 'Lumber', item: '2x4x12', unit: 'PC', full: 36, src: 'Berlin G. Myers', price: 5.15},
  {loc: 'Lumber racks', cat: 'Lumber', item: '2x6x12', unit: 'PC', full: 15, src: 'Berlin G. Myers', price: 6.48},
  {loc: 'Lumber racks', cat: 'Lumber', item: '2x6x16', unit: 'PC', full: 15, src: 'Berlin G. Myers', price: 8.45},
  {loc: 'Lumber racks', cat: 'Lumber', item: '6x6x10', unit: 'PC', full: 4, src: 'TBD', price: 50.00, notes: 'Get added to Berlin quote'},
  {loc: 'Lumber racks', cat: 'Lumber', item: '6x6x12', unit: 'PC', full: 4, src: 'TBD', price: 53.00, notes: 'Get added to Berlin quote'},
  {loc: 'Lumber racks – vertical slots', cat: 'Lumber', item: '23/32" 4x8 Rated Sheathing Plywood', unit: 'SHT', full: 8, src: 'Berlin G. Myers', price: 38.56},
  {loc: 'Lumber racks – vertical slots', cat: 'Trench', item: 'Trench Panels (Strongbacks)', unit: 'EA', full: 6, spec: '2" x 12" x 10\' – Fin Form', notes: 'Red-faced panels; 3 on each side'},
  {loc: 'Lumber racks – vertical slots', cat: 'Shoring', item: 'Rebar #4 – 1/2" x 10 ft', unit: 'PC', full: 4, spec: 'Model 370565', src: 'Home Depot SKU 427969 (Internet # 309328801)', price: 10.00},
  {loc: 'Top of driver side lumber rack', cat: 'Power Tools', item: 'Cut-Off Saw (K-Saw), 74cc', unit: 'EA', full: 2, spec: 'Husqvarna K770'},
  {loc: 'Top of driver side lumber rack', cat: 'Power Tools', item: 'Concrete Chainsaw (Rock Boss)', unit: 'EA', full: 1, spec: 'Stihl GS 461'},
  {loc: 'Top of driver side lumber rack', cat: 'Power Tools', item: 'Makita K12', unit: 'EA', full: 1, spec: 'Makita', notes: 'Confirm model'},
  {loc: 'Top of driver side lumber rack', cat: 'Equipment', item: 'Scaffolding Ladder', unit: 'EA', full: 2},
  {loc: 'Top of driver side lumber rack', cat: 'Equipment', item: 'Spine Board', unit: 'EA', full: 2},
  {loc: 'Top of driver side lumber rack', cat: 'Power Tools', item: 'Chainsaw, M18 FUEL 16"', unit: 'EA', full: 2, spec: 'Milwaukee 2727-20', notes: '16" bar 48-09-3001 / chain 49-16-2715; 14" bar 49-16-2756 / chain 49-16-2749'},
  {loc: 'Top of driver side lumber rack', cat: 'Kits', item: 'Shoring Cache', unit: 'KIT', full: 1, kit: [{n: '2x4 Wedges', q: 24, s: 'Cut from 2x4 stock'}, {n: '4x4 Wedges', q: 12, s: 'Cut from 4x4 stock'}, {n: 'Double Gussets', q: 16, s: '3/4" plywood'}, {n: 'Full Gussets', q: 16, s: '3/4" plywood'}, {n: 'Half Gussets', q: 28, s: '3/4" plywood'}]},
  {loc: 'Top of driver side lumber rack', cat: 'Kits', item: 'Black Milk Crate', unit: 'KIT', full: 1, kit: [{n: 'Chain 3/8" Grade 100', q: 2}, {n: 'Ratchet Straps', q: 4}, {n: 'Contour Base', q: 2}, {n: 'Multi Base', q: 4}]},
  {loc: 'Top of driver side lumber rack', cat: 'Kits', item: 'Red Packout Crate', unit: 'KIT', full: 1, kit: [{n: 'Swivel Base 6" x 6"', q: 2}, {n: 'Rigid Base 6" x 6"', q: 4}, {n: 'Channel Base', q: 8}, {n: 'Paratech Hammer', q: 1, s: 'Paratech'}]},
  {loc: 'Under driver side lumber rack', cat: 'Equipment', item: 'Buckets', unit: 'EA', full: 5},
  {loc: 'Under driver side lumber rack', cat: 'Rigging', item: 'Utility Rope', unit: 'EA', full: 1},
  {loc: 'Under driver side lumber rack', cat: 'Equipment', item: 'Garden Hose', unit: 'EA', full: 1},
  {loc: 'Under driver side lumber rack', cat: 'Cutting', item: 'Oxyacetylene Torch', unit: 'EA', full: 1},
  {loc: 'Under driver side lumber rack', cat: 'Kits', item: 'Airbag Kit', unit: 'KIT', full: 1, src: 'Paratech', notes: 'High pressure hoses', kit: [{n: 'Paratech High Pressure Hose – Black', q: 1}, {n: 'Paratech High Pressure Hose – Green', q: 1}, {n: 'Paratech High Pressure Hose – Red', q: 1}, {n: 'Paratech High Pressure Hose – Yellow', q: 1}]},
  {loc: 'Under driver side lumber rack', cat: 'Shoring', item: '2x4 Wedge Jig', unit: 'EA', full: 1},
  {loc: 'Under driver side lumber rack', cat: 'Shoring', item: '4x4 Wedge Jig', unit: 'EA', full: 1},
  {loc: 'Under driver side lumber rack', cat: 'Hand Tools', item: 'Sledgehammer', unit: 'EA', full: 2},
  {loc: 'Under driver side lumber rack', cat: 'Hand Tools', item: 'Short Shovel', unit: 'EA', full: 2},
  {loc: 'Under driver side lumber rack', cat: 'Hand Tools', item: 'Long Shovel', unit: 'EA', full: 2},
  {loc: 'Under driver side lumber rack', cat: 'Hand Tools', item: 'Scoop Shovel', unit: 'EA', full: 2},
  {loc: 'Under driver side lumber rack', cat: 'Lifting', item: 'Bottle Jack', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Shoring', item: 'Raker Jig 45° – 6x6', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Shoring', item: 'Raker Jig 60° – 6x6', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Shoring', item: 'Raker Jig 45° – 4x4', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Shoring', item: 'Raker Jig 60° – 4x4', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Hand Tools', item: 'Square', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Reference', item: 'Technical Rescue Field Guide', unit: 'EA', full: 5, spec: 'Paratech'},
  {loc: 'Top of passenger side lumber rack', cat: 'Scene', item: 'Fireline Tape', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'Scene', item: 'Flagging Tape', unit: 'EA', full: 1},
  {loc: 'Top of passenger side lumber rack', cat: 'HydraFusion', item: 'HydraFusion Strut 16" With Strut Converter', unit: 'EA', full: 2, spec: 'Paratech HydraFusion', src: 'Paratech', notes: 'Each 16" strut stored with its strut converter'},
  {loc: 'Top of passenger side lumber rack', cat: 'Strut Bases', item: 'Base Plate 12" x 12"', unit: 'EA', full: 4, spec: 'Paratech', src: 'Paratech'},
  {loc: 'Top of passenger side lumber rack', cat: 'Strut Bases', item: 'Swivel Base Plate 6" x 6"', unit: 'EA', full: 18, spec: 'Paratech', src: 'Paratech'},
  {loc: 'Under passenger side lumber rack', cat: 'Shelter', item: 'Tent', unit: 'EA', full: 1},
  {loc: 'Under passenger side lumber rack', cat: 'Shelter', item: 'Tent Weights', unit: 'EA', full: 4, notes: 'Set of 4, stored with the tent'},
  {loc: 'Under passenger side lumber rack', cat: 'Rigging', item: 'Chain Binder', unit: 'EA', full: 2},
  {loc: 'Under passenger side lumber rack', cat: 'Extrication', item: 'Cutters', unit: 'EA', full: 1, spec: 'Amkus'},
  {loc: 'Under passenger side lumber rack', cat: 'Extrication', item: 'Spreaders', unit: 'EA', full: 1, spec: 'Amkus'},
  {loc: 'Under passenger side lumber rack', cat: 'Extrication', item: 'Extended Reach Tips', unit: 'EA', full: 1, spec: 'Amkus'},
  {loc: 'Under passenger side lumber rack', cat: 'Rigging', item: 'Pickets', unit: 'EA', full: 10},
  {loc: 'Gold struts – LongShore', cat: 'Gold Struts', item: 'Paratech LongShore Strut 203', unit: 'EA', full: 2, spec: '2–3 ft (26–36")', color: 'Yellow', src: 'Paratech'},
  {loc: 'Gold struts – LongShore', cat: 'Gold Struts', item: 'Paratech LongShore Strut 304', unit: 'EA', full: 2, spec: '3–4 ft (36–50")', color: 'Red', src: 'Paratech'},
  {loc: 'Gold struts – LongShore', cat: 'Gold Struts', item: 'Paratech LongShore Strut 406', unit: 'EA', full: 2, spec: '4–6 ft (48–73")', color: 'Orange', src: 'Paratech'},
  {loc: 'Gold struts – LongShore', cat: 'Gold Struts', item: 'Paratech LongShore Strut 610', unit: 'EA', full: 4, spec: '6–10 ft (72–116")', color: 'Green', src: 'Paratech'},
  {loc: 'Gold struts – LongShore', cat: 'Gold Struts', item: 'Paratech LongShore Extension 235', unit: 'EA', full: 2, spec: '24" (2 ft)', color: 'Orange', src: 'Paratech', notes: 'LongShore: 1 extension max, 6 ft max'},
  {loc: 'Gold struts – LongShore', cat: 'Gold Struts', item: 'Paratech LongShore Extension 435', unit: 'EA', full: 2, spec: '48" (4 ft)', color: 'Green', src: 'Paratech', notes: 'LongShore: 1 extension max, 6 ft max'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Strut 12–15"', unit: 'EA', full: 2, spec: '30–38 cm', color: 'Yellow', src: 'Paratech'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Strut 19–25"', unit: 'EA', full: 6, spec: '48–64 cm', color: 'Red', src: 'Paratech'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Strut 25–36"', unit: 'EA', full: 4, spec: '64–91 cm', color: 'Orange', src: 'Paratech'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Strut 37–58"', unit: 'EA', full: 2, spec: '94–147 cm', color: 'Green', src: 'Paratech'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Strut 56–88"', unit: 'EA', full: 2, spec: '142–224 cm', color: 'Blue', src: 'Paratech'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Extension 6"', unit: 'EA', full: 4, spec: '15 cm', color: 'Red', src: 'Paratech', notes: '1-2-3 rule: 1 strut, 2 extensions, 3 ft max extension length'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Extension 12"', unit: 'EA', full: 6, spec: '30 cm', color: 'Orange', src: 'Paratech', notes: '1-2-3 rule: 1 strut, 2 extensions, 3 ft max extension length'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Extension 24"', unit: 'EA', full: 6, spec: '61 cm', color: 'Green', src: 'Paratech', notes: '1-2-3 rule: 1 strut, 2 extensions, 3 ft max extension length'},
  {loc: 'Grey struts – AcmeThread', cat: 'Grey Struts', item: 'Paratech AcmeThread Extension 36"', unit: 'EA', full: 2, spec: '91 cm', color: 'Blue', src: 'Paratech', notes: '1-2-3 rule: 1 strut, 2 extensions, 3 ft max extension length'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'Low Pressure Airbag Hose', unit: 'EA', full: 1, spec: 'Paratech', color: 'Blue', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'Low Pressure Airbag Hose', unit: 'EA', full: 1, spec: 'Paratech', color: 'Red', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'High Pressure Air Hose 32 ft', unit: 'EA', full: 2, spec: 'Paratech', color: 'Red', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'High Pressure Air Hose 32 ft', unit: 'EA', full: 2, spec: 'Paratech', color: 'Yellow', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'High Pressure Air Hose 32 ft', unit: 'EA', full: 2, spec: 'Paratech', color: 'Blue', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'High Pressure Air Hose 32 ft', unit: 'EA', full: 2, spec: 'Paratech', color: 'Green', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lifting', item: 'High Pressure Air Hose 32 ft', unit: 'EA', full: 1, spec: 'Paratech', color: 'Gray', src: 'Paratech'},
  {loc: 'Driver side wall', cat: 'Lighting', item: 'ROCKET Light', unit: 'EA', full: 2, spec: 'Milwaukee'},
  {loc: 'Driver side wall', cat: 'Equipment', item: 'Transit Stand', unit: 'EA', full: 1},
  {loc: 'Driver side wall', cat: 'Power Tools', item: 'Blower', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Driver side wall', cat: 'Kits', item: 'Flying Raker Kit', unit: 'KIT', full: 1, src: 'Paratech', kit: [{n: 'Nailing Pad', q: 4}, {n: 'Paratech B23 LongShore Adjustable Brace (2–3 ft)', q: 2}, {n: 'Raker Rail Latch', q: 4}, {n: 'Raker Rail Angle Base', q: 2}, {n: 'Clamp And Clevis', q: 2}]},
  {loc: 'Driver side wall', cat: 'Kits', item: 'USAR Packout #1', unit: 'KIT', full: 1, src: 'Milwaukee Packout', kit: [{n: 'Milwaukee Framing Nailer', q: 1}, {n: 'Husky 10-pc Ratcheting Wrench Set', q: 1}, {n: 'Flathead Screwdriver', q: 2}, {n: 'Phillips Screwdriver', q: 3}, {n: '4.5\" Cutoff Wheel', q: 6}, {n: 'SDS Max Hammer Drill Bit', q: 6}, {n: '5/8\" x 8.5\" Concrete Anchor', q: 4}, {n: 'Electrical Tape', q: 1}, {n: 'SDS Plus Bit', q: 9}, {n: 'Sawzall Blades', q: 1}, {n: 'Milwaukee 4.5\"/5\" Grinder', q: 1}, {n: 'Milwaukee SAWZALL Reciprocating Saw', q: 1}, {n: 'Milwaukee 1-1/4\" Rebar Cutter', q: 1}, {n: 'Milwaukee 1\" SDS Plus Rotary Hammer', q: 1}, {n: 'Milwaukee 1-9/16\" SDS Max Rotary Hammer', q: 1}]},
  {loc: 'Driver side wall', cat: 'Kits', item: 'USAR Packout #2', unit: 'KIT', full: 1, src: 'Milwaukee Packout', notes: 'Includes an Impact & socket kit inside', kit: [{n: 'Milwaukee 3/8" Compact Impact Wrench', q: 1, g: 'Impact & Socket Kit'}, {n: '3/8" Ratchet', q: 1, g: 'Impact & Socket Kit'}, {n: '6" Extension', q: 1, g: 'Impact & Socket Kit'}, {n: '8" Extension', q: 1, g: 'Impact & Socket Kit'}, {n: 'Metric Sockets', q: 1, g: 'Impact & Socket Kit'}, {n: 'Standard Sockets', q: 1, g: 'Impact & Socket Kit'}, {n: 'Metric Impact Sockets', q: 1, g: 'Impact & Socket Kit'}, {n: 'Standard Impact Sockets', q: 1, g: 'Impact & Socket Kit'}, {n: 'Metric Allen Keys', q: 1, g: 'Impact & Socket Kit'}, {n: 'Standard Allen Keys', q: 1, g: 'Impact & Socket Kit'}, {n: 'Torx Allen Keys', q: 1, g: 'Impact & Socket Kit'}, {n: 'Framing Nailer', q: 1}, {n: 'Framing Square', q: 1}, {n: '8d Duplex Nails', q: 1}, {n: 'Milwaukee 1/2" x 10" Concrete Bit', q: 1}, {n: '1/2" x 4" Concrete Bit', q: 1}, {n: 'Paddle Drill Bits', q: 1}, {n: '7-1/4" Skil Saw Blade', q: 2, s: 'Diablo D0740R 40T finish – Home Depot # 100017783', p: 15.00}, {n: '6-1/2" Skil Saw Blade', q: 2, s: 'Diablo D0641R 40T finish/trim – Home Depot # 202035229', p: 20.00}, {n: '4-1/2" Cutoff Wheel', q: 3}, {n: 'Sawzall Blades', q: 1}, {n: 'Milwaukee SDS Plus 1/2" x 6" Concrete Bit', q: 1}, {n: '1/2" x 5-1/2" Concrete Anchors', q: 1}, {n: '4-1/2" Grinder', q: 1}, {n: '6-1/2" Circular Saw', q: 1}, {n: '7-1/4" Circular Saw', q: 1}, {n: 'Milwaukee SAWZALL Reciprocating Saw', q: 1}]},
  {loc: 'Passenger side wall', cat: 'Ladders', item: 'Little Giant Ladder', unit: 'EA', full: 1},
  {loc: 'Passenger side wall', cat: 'Hand Tools', item: 'Square 6"', unit: 'EA', full: 1},
  {loc: 'Passenger side wall', cat: 'Hand Tools', item: 'Square 12"', unit: 'EA', full: 2},
  {loc: 'Passenger side wall', cat: 'Hand Tools', item: 'Level 48"', unit: 'EA', full: 2},
  {loc: 'Passenger side wall', cat: 'Hand Tools', item: 'Level 24"', unit: 'EA', full: 2},
  {loc: 'Passenger side wall', cat: 'Shoring', item: 'Raker Rail', unit: 'EA', full: 2},
  {loc: 'Passenger side wall', cat: 'Power Tools', item: 'Fan', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Passenger side wall', cat: 'Power Tools', item: 'Air Compressor', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Passenger side wall', cat: 'Power Tools', item: 'Air Hose', unit: 'EA', full: 1},
  {loc: 'Passenger side wall', cat: 'HydraFusion', item: 'HydraFusion Pump', unit: 'EA', full: 2, spec: 'Paratech', src: 'Paratech'},
  {loc: 'Passenger side wall', cat: 'Power', item: 'Extension Cord', unit: 'EA', full: 3},
  {loc: 'Passenger side wall', cat: 'Power Tools', item: '10-1/4" Circular Saw', unit: 'EA', full: 1, spec: 'Makita'},
  {loc: 'Passenger side wall', cat: 'Power Tools', item: '12" Sliding Miter Saw, M18', unit: 'EA', full: 1, spec: 'Milwaukee 2739-20', notes: '1" arbor blade'},
  {loc: 'Passenger side wall', cat: 'Power Tools', item: '10-1/4" Circular Saw, M18 FUEL', unit: 'EA', full: 1, spec: 'Milwaukee 3026-20', notes: '5/8" arbor blade'},
  {loc: 'Passenger side wall', cat: 'Kits', item: 'Tool Belt', unit: 'KIT', full: 5, notes: 'Issued as one unit to an individual', kit: [{n: 'Hammer', q: 1}, {n: 'Tape Measure', q: 1}, {n: 'Pencil', q: 1}, {n: '6" Square', q: 1}, {n: 'Box Cutter', q: 1}, {n: 'Torpedo Level', q: 1}]},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'DeWalt Charger', unit: 'EA', full: 1, spec: 'DeWalt'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'DeWalt Battery', unit: 'EA', full: 3, spec: 'DeWalt'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M18 HIGH OUTPUT HD 12.0 Battery', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M18 XC 8.0 Battery', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M18 XC 6.0 Battery', unit: 'EA', full: 6, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M18 XC 5.0 Battery', unit: 'EA', full: 5, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M18 CP 2.0 Battery', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Power Tools', item: '1/4" Impact Driver', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Power Tools', item: '1/2" Hammer Drill/Driver', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Power Tools', item: 'Drill/Driver Set', unit: 'SET', full: 2, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Search', item: 'M-SPECTOR 360 Inspection Camera', unit: 'EA', full: 1, spec: 'Milwaukee 2323-20 (M12)', notes: 'Uses M12 batteries; serial N49AA241600725X'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M12 Charger (Inspection Camera)', unit: 'EA', full: 1, spec: 'Milwaukee M12'},
  {loc: 'Work Bench Upper', cat: 'Search', item: 'Micro CA-25 Inspection Camera (In Case)', unit: 'EA', full: 1, spec: 'RIDGID micro CA-25'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M12 2.0 Battery', unit: 'EA', full: 1, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Hand Tools', item: 'Pencils With Sharpeners', unit: 'EA', full: 1},
  {loc: 'Work Bench Upper', cat: 'Hand Tools', item: 'Markers', unit: 'EA', full: 1},
  {loc: 'Work Bench Upper', cat: 'Hand Tools', item: 'Box Cutter', unit: 'EA', full: 1},
  {loc: 'Work Bench Upper', cat: 'Monitoring', item: 'MultiRAE 5-Gas Monitor', unit: 'EA', full: 1, spec: 'RAE Systems MultiRAE'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: 'M12/M18 Charger', unit: 'EA', full: 4, spec: 'Milwaukee'},
  {loc: 'Work Bench Upper', cat: 'Chargers & Batteries', item: '6-Pack Charger', unit: 'EA', full: 1, spec: 'Milwaukee M18'},
  {loc: 'Back wall – Cabinet 1', cat: 'Comms', item: 'Rocky Talkie Radio', unit: 'EA', full: 2, spec: 'Rocky Talkie'},
  {loc: 'Back wall – Cabinet 1', cat: 'Consumables', item: '8d Nails 2-1/2" x .131" 21° (4,000/Box)', unit: 'BOX', full: 1, spec: 'Huttig-Grip HGCDKXRXB4M', src: 'Home Depot SKU 1006889081', price: 76.64, notes: 'Gussets (FEMA SOG 8d)'},
  {loc: 'Back wall – Cabinet 1', cat: 'Consumables', item: '16d Nails 3-1/4" x .148" 21° Coated (3,000/Box)', unit: 'BOX', full: 1, spec: 'Grip-Rite GR3141483M', src: 'Home Depot', notes: 'Lumber to lumber (FEMA SOG 16d sinker)'},
  {loc: 'Back wall – Cabinet 2', cat: 'PPE', item: 'Ear Plugs', unit: 'BOX', full: 1},
  {loc: 'Back wall – Cabinet 2', cat: 'PPE', item: 'N95 Masks', unit: 'BOX', full: 1},
  {loc: 'Back wall – Cabinet 2', cat: 'Consumables', item: '16d Duplex Nails 3" (5 lb Box)', unit: 'BOX', full: 1, spec: 'Grip-Rite 16DUP5 – bright, smooth shank', src: 'Home Depot (Internet # 202308493)', price: 30.00, notes: 'Wedges (FEMA SOG: 16d duplex)'},
  {loc: 'Back wall – Cabinet 2', cat: 'Consumables', item: '8d Duplex Nails 2-1/4" (5 lb Box)', unit: 'BOX', full: 1, spec: 'Grip-Rite 8DUP5 – bright, smooth shank', src: 'Home Depot (Internet # 202308491)', price: 30.00},
  {loc: 'Work Bench Lower', cat: 'Equipment', item: 'Folding Table', unit: 'EA', full: 1},
  {loc: 'Work Bench Lower', cat: 'Medical', item: 'Medical Kit', unit: 'EA', full: 1},
  {loc: 'Work Bench Lower', cat: 'Rescue', item: 'SKEDCO Half-Sked', unit: 'EA', full: 1, spec: 'SKEDCO'},
  {loc: 'Work Bench Lower', cat: 'Lifting', item: 'S30 Lift Bag', unit: 'EA', full: 2, spec: 'Paratech S30'},
  {loc: 'Work Bench Lower', cat: 'Consumables', item: 'Bar Oil', unit: 'EA', full: 1},
  {loc: 'Work Bench Lower', cat: 'Consumables', item: 'TruFuel 50:1', unit: 'EA', full: 2, spec: 'TruFuel 50:1 pre-mix'},
  {loc: 'Work Bench Lower', cat: 'Power Tools', item: 'Electric Breaker With Assorted Bits', unit: 'EA', full: 1, spec: 'Makita HM1512'},
  {loc: 'Work Bench Lower', cat: 'Power', item: 'Generator', unit: 'EA', full: 1, spec: 'Honda'},
  {loc: 'Work Bench Lower', cat: 'Equipment', item: 'Salvage Tarp', unit: 'EA', full: 1},
  {loc: 'Work Bench Lower', cat: 'Equipment', item: 'Lumber Roller', unit: 'EA', full: 2},
  {loc: 'Work Bench Lower', cat: 'Power', item: 'M18 Carry-On Power Supply', unit: 'EA', full: 1, spec: 'Milwaukee M18'},
  {loc: 'Work Bench Lower', cat: 'Lifting', item: 'KPI 32-Ton Airbag', unit: 'EA', full: 2, spec: 'Paratech KPI 32 ton'},
  {loc: 'Work Bench Lower', cat: 'Lifting', item: 'KPI 22-Ton Airbag', unit: 'EA', full: 1, spec: 'Paratech KPI 22 ton'},
  {loc: 'Work Bench Lower', cat: 'Power Tools', item: 'Rotary Hammer With Assorted Bits', unit: 'EA', full: 1, spec: 'Makita'},
  {loc: 'Work Bench Lower', cat: 'Kits', item: 'Ridgid Kit', unit: 'KIT', full: 1, notes: 'Airbag / leveling kit', kit: [{n: 'NSL500C Transit Level', q: 1}, {n: 'Air Compressor Components (Assorted)', q: 1}, {n: 'Paratech Regulator (Gold)', q: 1}, {n: 'Dual Controller (Gold)', q: 1}, {n: 'Paratech VSK V2 Controller', q: 1}, {n: 'Paratech Dual Controller (Black)', q: 1}, {n: 'Paratech Airbag Controller', q: 2}, {n: 'Garden Hoses', q: 1}, {n: 'Framing Nails', q: 1}]},
  {loc: 'Back wall', cat: 'Consumables', item: '12" x 44T Saw Blade, 1" Arbor', unit: 'EA', full: 1, spec: 'Diablo D1244X', src: 'Home Depot SKU 765542', price: 37.97, notes: 'For 12" miter saw'},
  {loc: 'Back wall', cat: 'Consumables', item: '10-1/4" x 28T Framing Blade, 5/8" Arbor', unit: 'EA', full: 1, spec: 'Milwaukee 48-40-1038', src: 'Home Depot', price: 31.97, notes: 'For 10-1/4" circular saw'},
  {loc: 'Back wall', cat: 'Lighting', item: 'LED Work Light', unit: 'EA', full: 1, spec: 'Milwaukee'},
];

/** Sign-in roster (Updated Roster eff. 11/9/2026 + command staff). Loaded into the Crew tab by setup(). */
const SEED_CREW = [{"shift": "Staff","unit": "Fire Chief","pos": "Chief","name": "Brent Melcher"},{"shift": "Staff","unit": "Deputy Chief of Operations","pos": "DC","name": "Richie Evangelista"},{"shift": "Staff","unit": "Deputy Chief of Administration","pos": "DC","name": "Tony Failla"},{"shift": "Staff","unit": "Deputy Chief of Training","pos": "DC","name": "Christopher Tennyson"},{"shift": "Staff","unit": "Battalion Chief of EMS","pos": "BC","name": "Jen Jaggers"},{"shift": "Staff","unit": "Special Operations","pos": "Chief","name": "Chris Savage"},{"shift": "Staff","unit": "Training Captain","pos": "CAPT","name": "Johnathan Knapp"},{"shift": "A","unit": "Battalion Chief","pos": "BC","name": "John Kahler"},{"shift": "A","unit": "Eng. 301","pos": "CAPT","name": "Brett Medlock"},{"shift": "A","unit": "Eng. 301","pos": "ENG","name": "Marion Gibbs"},{"shift": "A","unit": "Eng. 301","pos": "FF","name": "William Porter"},{"shift": "A","unit": "Eng. 301","pos": "PFF","name": "Moses Rathbun"},{"shift": "A","unit": "Eng. 302","pos": "CAPT","name": "David Hanley"},{"shift": "A","unit": "Eng. 302","pos": "ENG","name": "Ethen Woods"},{"shift": "A","unit": "Eng. 302","pos": "PFF","name": "Alex (Tommy) Thompson"},{"shift": "A","unit": "Eng. 302","pos": "PFF","name": "Jonathan Marrero"},{"shift": "A","unit": "Eng. 303","pos": "CAPT","name": "Beau Archambeau"},{"shift": "A","unit": "Eng. 303","pos": "ENG","name": "Dusty McLendon"},{"shift": "A","unit": "Eng. 303","pos": "FF","name": "Eric McGee"},{"shift": "A","unit": "Eng. 303","pos": "PFF","name": "Tyler Harp"},{"shift": "A","unit": "Eng. 304","pos": "CAPT","name": "David Fuseler"},{"shift": "A","unit": "Eng. 304","pos": "ENG-TDA","name": "David Bruce"},{"shift": "A","unit": "Eng. 304","pos": "PFF","name": "Alexander Pabrezis"},{"shift": "A","unit": "Eng. 304","pos": "PFF","name": "Nick Quattlebaum"},{"shift": "A","unit": "Eng. 305","pos": "CAPT","name": "Brandon Browder"},{"shift": "A","unit": "Eng. 305","pos": "ENG","name": "Joseph DeRocker"},{"shift": "A","unit": "Eng. 305","pos": "FF","name": "Andi Zuniga"},{"shift": "A","unit": "Eng. 305","pos": "PFF","name": "Luke Gerber"},{"shift": "A","unit": "Eng. 306","pos": "CAPT","name": "Caleb Martin"},{"shift": "A","unit": "Eng. 306","pos": "ENG","name": "Zach Thomas"},{"shift": "A","unit": "Eng. 306","pos": "FF","name": "Logan Brudzinski"},{"shift": "A","unit": "Eng. 306","pos": "PFF","name": "Brandon Smith"},{"shift": "A","unit": "Lad. 301","pos": "CAPT","name": "Jonathan Amrhein"},{"shift": "A","unit": "Lad. 301","pos": "ENG-TDA","name": "Aaron Parry"},{"shift": "A","unit": "Lad. 301","pos": "TD-ETDA","name": "Chris Becker"},{"shift": "A","unit": "Lad. 301","pos": "TD-ENG","name": "Alec Rowe"},{"shift": "A","unit": "Lad. 302","pos": "CAPT","name": "Chad Lobo"},{"shift": "A","unit": "Lad. 302","pos": "ENG-TDA","name": "Trey Burdette"},{"shift": "A","unit": "Lad. 302","pos": "TD-TDA","name": "Parker Warder"},{"shift": "A","unit": "Lad. 302","pos": "TD-E","name": "Alex Brooks"},{"shift": "B","unit": "Battalion Chief","pos": "BC","name": "Andrew Quattlebaum"},{"shift": "B","unit": "Eng. 301","pos": "CAPT","name": "Glen McLendon"},{"shift": "B","unit": "Eng. 301","pos": "ENG","name": "Jalin Strickland"},{"shift": "B","unit": "Eng. 301","pos": "PFF","name": "Carson Hedrick"},{"shift": "B","unit": "Eng. 301","pos": "PFF","name": "Brandon Zuvala"},{"shift": "B","unit": "Eng. 302","pos": "CAPT","name": "Tom Harrell"},{"shift": "B","unit": "Eng. 302","pos": "ENG","name": "Ben Doss"},{"shift": "B","unit": "Eng. 302","pos": "FF","name": "Chandler Ward"},{"shift": "B","unit": "Eng. 302","pos": "FF","name": "AJ Kovacs"},{"shift": "B","unit": "Eng. 303","pos": "CAPT","name": "Ryan Howlett"},{"shift": "B","unit": "Eng. 303","pos": "ENG-TDA","name": "Brandon Bangsund"},{"shift": "B","unit": "Eng. 303","pos": "FF","name": "Sean Doyle"},{"shift": "B","unit": "Eng. 303","pos": "PFF","name": "Devon Johnson"},{"shift": "B","unit": "Eng. 304","pos": "CAPT","name": "Jason Lindner"},{"shift": "B","unit": "Eng. 304","pos": "ENG","name": "Matthew Cavall"},{"shift": "B","unit": "Eng. 304","pos": "TD-E","name": "Alex Baum"},{"shift": "B","unit": "Eng. 304","pos": "PFF","name": "Lucas Smith"},{"shift": "B","unit": "Eng. 305","pos": "CAPT","name": "Michael Hunt"},{"shift": "B","unit": "Eng. 305","pos": "ENG","name": "Michael Garofolo"},{"shift": "B","unit": "Eng. 305","pos": "FF","name": "Shawn Kemp"},{"shift": "B","unit": "Eng. 305","pos": "PFF","name": "Jordan Oliver"},{"shift": "B","unit": "Eng. 306","pos": "CAPT","name": "Connor Warren"},{"shift": "B","unit": "Eng. 306","pos": "TD-E","name": "Eliezer Velez"},{"shift": "B","unit": "Eng. 306","pos": "TD-E","name": "Christian Woods"},{"shift": "B","unit": "Eng. 306","pos": "FF","name": "Richard Rea"},{"shift": "B","unit": "Lad. 301","pos": "CAPT","name": "Kevin Pool"},{"shift": "B","unit": "Lad. 301","pos": "ENG-TDA","name": "Joey Walsh"},{"shift": "B","unit": "Lad. 301","pos": "TD-TDA","name": "Brandon Webber"},{"shift": "B","unit": "Lad. 301","pos": "TM","name": "Jamie Rowe"},{"shift": "B","unit": "Lad. 302","pos": "CAPT","name": "James Chappell"},{"shift": "B","unit": "Lad. 302","pos": "TD-TDAE","name": "Garrett Black"},{"shift": "B","unit": "Lad. 302","pos": "TD-TDA","name": "Wyatt Rowland"},{"shift": "B","unit": "Lad. 302","pos": "PFF","name": "David Bailey"},{"shift": "C","unit": "Battalion Chief","pos": "BC","name": "Phillip Judge"},{"shift": "C","unit": "Eng. 301","pos": "CAPT","name": "Travis Long"},{"shift": "C","unit": "Eng. 301","pos": "ENG","name": "Jason Varella"},{"shift": "C","unit": "Eng. 301","pos": "FF","name": "Ryan Freeland"},{"shift": "C","unit": "Eng. 301","pos": "PFF","name": "Stephen Brandt"},{"shift": "C","unit": "Eng. 302","pos": "CAPT","name": "Cory Merritt"},{"shift": "C","unit": "Eng. 302","pos": "ENG","name": "Oliver McNeil"},{"shift": "C","unit": "Eng. 302","pos": "TD-E","name": "Cecilio Ojeda"},{"shift": "C","unit": "Eng. 302","pos": "PFF","name": "Connor Button"},{"shift": "C","unit": "Eng. 303","pos": "CAPT","name": "Alex Mitchum"},{"shift": "C","unit": "Eng. 303","pos": "ENG","name": "James Kerr-Simmons"},{"shift": "C","unit": "Eng. 303","pos": "PFF","name": "Korvic Giddings"},{"shift": "C","unit": "Eng. 303","pos": "PFF","name": "Michael Sabo"},{"shift": "C","unit": "Eng. 304","pos": "CAPT","name": "Brian McLendon"},{"shift": "C","unit": "Eng. 304","pos": "ENG","name": "Aaron Johnston"},{"shift": "C","unit": "Eng. 304","pos": "PFF","name": "John Kahler IV"},{"shift": "C","unit": "Eng. 304","pos": "PFF","name": "Dillion Johnson"},{"shift": "C","unit": "Eng. 305","pos": "CAPT","name": "TJ Carroll"},{"shift": "C","unit": "Eng. 305","pos": "TD-E","name": "Jerrell Lawrence"},{"shift": "C","unit": "Eng. 305","pos": "PFF","name": "Jackson Callaghan"},{"shift": "C","unit": "Eng. 306","pos": "CAPT","name": "Joey Fougerousse"},{"shift": "C","unit": "Eng. 306","pos": "FF","name": "James Boshell"},{"shift": "C","unit": "Eng. 306","pos": "PFF","name": "Mia Rogers"},{"shift": "C","unit": "Eng. 306","pos": "PFF","name": "Jacquel Winfield"},{"shift": "C","unit": "Lad. 301","pos": "CAPT","name": "James Maloney"},{"shift": "C","unit": "Lad. 301","pos": "ENG-TDA","name": "Henry Black"},{"shift": "C","unit": "Lad. 301","pos": "TD-ETDA","name": "Brock Patterson"},{"shift": "C","unit": "Lad. 301","pos": "FF","name": "Joshua Glick"},{"shift": "C","unit": "Lad. 302","pos": "CAPT","name": "Wesley Specht"},{"shift": "C","unit": "Lad. 302","pos": "ENG-TDA","name": "Joseph Ferraro"},{"shift": "C","unit": "Lad. 302","pos": "TD-ETM","name": "Brandon Banks"},{"shift": "C","unit": "Lad. 302","pos": "FF","name": "Logan Gilder"}];


/* ---------- Ideas & Issues (help tickets) ---------- */
function readTickets_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(TICKETS);
  if (!sh || sh.getLastRow() < 2) return [];
  const iso = v => v instanceof Date ? v.toISOString() : String(v || '');
  return sh.getRange(2, 1, sh.getLastRow() - 1, TICKET_HEADERS.length).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({ id: String(r[0]), ts: iso(r[1]), name: String(r[2]), unit: String(r[3]), type: String(r[4]), where: String(r[5]), priority: String(r[6]),
      title: String(r[7]), details: String(r[8]), status: String(r[9] || 'New'), reply: String(r[10] || ''), updated: iso(r[11]), updatedBy: String(r[12] || '') }))
    .reverse();
}
/** Anyone signed in can submit an idea or a problem. */
function submitTicket(t) {
  ensureTabs_();
  if (!t || !String(t.title || '').trim() || !String(t.name || '').trim()) throw new Error('A title and your name are required');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(TICKETS);
    let max = 0;
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().forEach(r => { const m = /^T(\d+)$/.exec(String(r[0])); if (m) max = Math.max(max, Number(m[1])); });
    const id = 'T' + String(max + 1).padStart(3, '0');
    sh.getRange(sh.getLastRow() + 1, 1, 1, TICKET_HEADERS.length).setValues([[id, new Date(), clean_(t.name, 60), clean_(t.unit, 60), clean_(t.type, 30),
      clean_(t.where, 60), clean_(t.priority, 20), clean_(t.title, 120), clean_(t.details, 2000), 'New', '', '', '']]);
  } finally { lock.releaseLock(); }
  return readTickets_();
}
function getTickets() { ensureTabs_(); return readTickets_(); }
/** Admins set the status and write a reply. */
function updateTicket(a, id, status, reply) {
  const who = auth_(a);
  if (TICKET_STATUS.indexOf(status) < 0) throw new Error('Unknown status');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = SpreadsheetApp.getActive().getSheetByName(TICKETS);
    const ids = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0])) : [];
    const i = ids.indexOf(String(id));
    if (i < 0) throw new Error('Ticket not found');
    sh.getRange(i + 2, 10, 1, 4).setValues([[status, clean_(reply, 2000), new Date(), who]]);
  } finally { lock.releaseLock(); }
  return readTickets_();
}


/* ---------- Crew alerts (apiVersion 8) ----------
   Senders: names on the Alert Senders tab (starts with the roster's Staff and BCs) and admins, each with a PIN.
   Captains and crews can only respond (no PIN needed).
   One row per alert on the Alerts tab; responses are kept as JSON in the last column (one per name, latest wins).
   A TIMER ends by itself when its end time passes (worked out on read – no write needed). */
function readSenders_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SENDERS);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues()
    .filter(r => String(r[0]).trim()).map(r => ({ name: String(r[0]).trim(), pin: String(r[1]).trim() }));
}
/** Names only (never PINs): admins + the Alert Senders tab. The page shows the send form to these names. */
function senderNames_() {
  const seen = {}, out = [];
  readAdmins_().concat(readSenders_()).forEach(r => { const k = r.name.toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(r.name); } });
  return out;
}
/** Checks a sender's name + PIN (Alert Senders tab, or an admin's own PIN). Locks that name for 15 minutes after 5 wrong tries. */
function senderAuth_(a) {
  const name = String((a && a.name) || '').trim(), pin = String((a && a.pin) || '').trim();
  const cache = CacheService.getScriptCache(), key = 'sndfail_' + name.toLowerCase();
  const fails = Number(cache.get(key) || 0);
  if (fails >= 5) throw new Error('Too many wrong PINs – try again in 15 minutes');
  const match = r => r.pin && r.name.toLowerCase() === name.toLowerCase() && r.pin === pin;
  const hit = pin ? (readAdmins_().find(match) || readSenders_().find(match)) : null;
  if (!hit) {
    cache.put(key, String(fails + 1), 900);
    throw new Error('Wrong sender PIN, or not on the Alert Senders list');
  }
  cache.remove(key);
  return hit.name;
}
function alertSheet_() { ensureTabs_(); return SpreadsheetApp.getActive().getSheetByName(ALERTS); }
function alertRows_(sh) {
  return sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, ALERT_HEADERS.length).getValues() : [];
}
function alertObj_(r, now) {
  const iso = v => v instanceof Date ? v.toISOString() : String(v || '');
  let resp = []; try { resp = JSON.parse(String(r[12] || '[]')); } catch (e) {}
  const a = { id: String(r[0]), createdAt: iso(r[1]), createdBy: String(r[2]), unit: String(r[3]), type: String(r[4]), title: String(r[5]), body: String(r[6] || ''),
    pinned: r[7] === true || String(r[7]).toUpperCase() === 'TRUE', active: r[8] === true || String(r[8]).toUpperCase() === 'TRUE',
    expiresAt: iso(r[9]), endedAt: iso(r[10]), endedBy: String(r[11] || ''), responses: Array.isArray(resp) ? resp : [] };
  if (a.active && a.expiresAt && new Date(a.expiresAt).getTime() <= now) { a.active = false; a.pinned = false; a.endedAt = a.expiresAt; a.endedBy = 'Timer'; }
  return a;
}
/** Who responded is for senders only (Staff, BCs, admins – with their PIN). Everyone else gets the counts and their own answer. */
function alertView_(a, viewer) {
  if (viewer === true) return a;
  const n = String(viewer || '').trim().toLowerCase();
  return Object.assign({}, a, { responses: a.responses.filter(r => String(r.name).toLowerCase() === n),
    nResp: a.responses.length, nHelp: a.responses.filter(r => r.status === 'HELP').length });
}
/** Active alerts plus alerts ended in the last 3 days (max 15), newest first. viewer: a name (counts + own answer) or true (full list). */
function readAlerts_(viewer) {
  const sh = SpreadsheetApp.getActive().getSheetByName(ALERTS); if (!sh) return [];
  const now = Date.now(), cut = now - 3 * 864e5;
  const all = alertRows_(sh).filter(r => String(r[0]).trim()).map(r => alertObj_(r, now)).reverse();
  const ended = all.filter(a => !a.active && new Date(a.endedAt || a.createdAt).getTime() > cut).slice(0, 15);
  return all.filter(a => a.active).concat(ended).map(a => alertView_(a, viewer));
}
function getAlerts(me) { ensureTabs_(); return readAlerts_(me && me.name); }
function createAlert(me, a) {
  ensureTabs_();
  const who = clean_(senderAuth_(me), 60);
  const type = String((a && a.type) || '').toUpperCase();
  if (ALERT_TYPES.indexOf(type) < 0) throw new Error('Pick an alert type');
  const title = String((a && a.title) || '').trim(); if (!title) throw new Error('A title is required');
  const pinned = !!(a && a.pinned) && (type === 'INFO' || type === 'CONDITION');
  let exp = '';
  if (type === 'TIMER') { const d = new Date(a.expiresAt); if (isNaN(d) || d.getTime() <= Date.now()) throw new Error('Pick an end time in the future'); exp = d; }
  const sh = alertSheet_(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = alertRows_(sh), now = new Date();
    if (pinned) rows.forEach((r, i) => { const o = alertObj_(r, now.getTime()); if (o.active && o.pinned) sh.getRange(i + 2, 8, 1, 5).setValues([[false, false, r[9], now, who + ' (new pinned alert)']]); });
    let max = 0; rows.forEach(r => { const m = /^A(\d+)$/.exec(String(r[0])); if (m) max = Math.max(max, Number(m[1])); });
    const id = 'A' + String(max + 1).padStart(3, '0');
    sh.getRange(sh.getLastRow() + 1, 1, 1, ALERT_HEADERS.length).setValues([[id, now, who, clean_(me.unit, 60), type, clean_(title, 120), clean_(a.body, 1000),
      pinned, true, exp, '', '', '[]']]);
  } finally { lock.releaseLock(); }
  return readAlerts_(true);
}
/** Anyone signed in: ACK (INFO / CONDITION / URGENT / TIMER) or OK / HELP (PAR). Personal only – the alert stays up for everyone. */
function respondAlert(me, id, status, note) {
  const name = clean_(me && me.name, 60); if (!name.trim()) throw new Error('Sign in first');
  const sh = alertSheet_(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = alertRows_(sh), i = rows.findIndex(r => String(r[0]) === String(id));
    if (i < 0) throw new Error('Alert not found');
    const o = alertObj_(rows[i], Date.now());
    if (!o.active) throw new Error('This alert has ended');
    const ok = o.type === 'PAR' ? ['OK', 'HELP'] : ['ACK'];
    if (ok.indexOf(status) < 0) throw new Error('Unknown response');
    const resp = o.responses.filter(x => String(x.name).toLowerCase() !== name.toLowerCase());
    resp.push({ name: name, unit: clean_(me.unit, 60), status: status, note: status === 'HELP' ? clean_(note, 200) : '', at: new Date().toISOString() });
    sh.getRange(i + 2, 13).setValue(JSON.stringify(resp));
  } finally { lock.releaseLock(); }
  return readAlerts_(name);
}
/** Senders only. how = 'end' (clear / end PAR / stop a timer) or 'unpin' (stays active, leaves the pinned slot). */
function clearAlert(me, id, how) {
  ensureTabs_();
  const who = clean_(senderAuth_(me), 60);
  const sh = alertSheet_(), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const rows = alertRows_(sh), i = rows.findIndex(r => String(r[0]) === String(id));
    if (i < 0) throw new Error('Alert not found');
    if (how === 'unpin') sh.getRange(i + 2, 8).setValue(false);
    else sh.getRange(i + 2, 8, 1, 5).setValues([[false, false, rows[i][9], new Date(), who]]);
  } finally { lock.releaseLock(); }
  return readAlerts_(true);
}
