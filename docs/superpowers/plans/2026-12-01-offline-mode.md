# Offline Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Live app opens, shows last inventory, takes log entries and shows FOG pages with no signal; entries send later, never double-counted.

**Architecture:** Server de-dupe by entry `uid` (Code.gs, apiVersion 7); page keeps last data + a `localStorage` outbox, re-applies waiting entries over server data via a shared `applyEntry`; service workers save the app + FOG for cold offline opens.

**Tech Stack:** vanilla JS in `src/app/Index.template.html`, Apps Script `src/app/Code.gs`, `src/app/build.py`; Playwright (Python) + Node `vm` tests.

**Spec:** `docs/superpowers/specs/2026-12-01-offline-mode-design.md`

## Global Constraints
- Queue only when `LIVE && S.apiv >= 7`; app (server) errors are never queued.
- Storage keys: `usar301_outbox` (array of `{uid, entry, at, err?}`), `usar301_data_cache`.
- Log column 13 header exactly `Entry ID`; `getData().apiVersion === 7`.
- Toast exactly: `📶 No signal – saved on this phone. It'll send automatically.`
- Tests must never reach the real Apps Script URL: every live-mode test routes `script.google.com` to a fake.

## Review Focus
- Server reply lost after the Sheet was written → resend must not double-count. *(Task 1 + Task 3 test: fake applies, then drops reply)*
- Two waiting entries for the same item, then signal → sent in order, final On Hand correct. *(Task 3)*
- App error while sending (e.g. item deleted) → entry kept as "couldn't send", later ones still send. *(Task 3)*
- Code.gs not pasted yet (apiVersion 6) → behaves exactly as today, nothing queued. *(Task 3)*
- New build published while a phone has an old saved copy → new copy loads when online. *(Task 4)*

---

### Task 1: Server de-dupe (Code.gs → apiVersion 7)
**Files:** `src/app/Code.gs` (LOG_HEADERS, `logEntry`, `readLog_`, `getData`); test `src/app/tests/gs/gs_uid.js` (new, same vm harness as `gs_close.js`).
- [ ] Test: entry with `uid:'u1'` applied once → On Hand changes, Log row col 13 = `u1`; same entry again → no new row, On Hand unchanged; entry without uid still applies; `getData().apiVersion === 7`; `readLog_` returns `uid`.
- [ ] Run → FAIL. Implement: `LOG_HEADERS` + `'Entry ID'`; `logEntry` checks last 1,000 rows col 13 before writing, writes uid into col 13 of each row; `readLog_` maps `uid: r[12]||''`; apiVersion 7.
- [ ] Run gs tests (`gs_close.js`, `gs_piece.js`, `gs_uid.js`) → pass. Commit.

### Task 2: Shared `applyEntry` + saved data + offline start
**Files:** `Index.template.html` (`demo.logEntry`, `refresh`, boot); test `tests/test_offline.py` (new) with a Python fake Apps Script (`getData`, `logEntry` with uid de-dupe, offline toggle = `route.abort('internetdisconnected')`), serving the GitHub build over local http.
- **Produces:** `applyEntry(d, e, {pending}) -> d` (pure; same rules as old `demo.logEntry`), `saveDataCache(d)`, `loadDataCache() -> d|null`.
- [ ] Test: all existing sandbox tests still pass (refactor); live: load online → cache saved; reload with API offline → items shown from cache, status contains `Offline`.
- [ ] Implement, run, commit.

### Task 3: Waiting-to-send list
**Files:** `Index.template.html` (`gas`, `submit`, `refresh`, banner, Log/History pending badge, flush loop, couldn't-send review); extend `tests/test_offline.py`.
- **Produces:** `outbox()`, `queueEntry(e)`, `flushOutbox() -> Promise`, `isNetErr(err) -> bool`.
- [ ] Tests: offline Used 2 → toast text exact, On Hand shown −2, banner `1 entr`… `waiting`, Log row `waiting to send`; second offline entry same item; back online + Send now → fake receives 2 entries in order with uids, outbox empty, On Hand matches fake; lost-reply case (fake applies then aborts) → resend de-duped (fake count once); app error → `couldn't send` listed, next entry still sent, Remove (confirm) clears it; apiVersion 6 fake → offline save shows `Not saved`, outbox stays empty.
- [ ] Implement, run, full suite, commit.

### Task 4: Service workers (saved app copy)
**Files:** `src/app/sw.template.js` (new), `build.py` (writes `github/sw.js`, `github/sandbox/sw.js` with BUILD stamp + FOG list), page registers `sw.js` (https/localhost only); publish copies `sw.js` + `sandbox/sw.js`; CLAUDE.md publish line.
- [ ] Test (`tests/test_offline.py`): over local http, load once online, wait for SW ready; go fully offline (`context.set_offline(True)`), reload → app renders items from cache; open `fog/?p=2-16` offline → image loads; sandbox same (no outbox).
- [ ] Implement, run, full suite + device check, commit.

### Task 5: Docs + Code.gs hand-off
- [ ] CLAUDE.md: apiVersion 7, offline rules, storage keys, test names; Code.gs paste note for the Chief. Commit. Final whole-branch review (fresh reviewer), fix pass, then publish only after the Chief confirms the Code.gs paste works (or publish page first – it is safe at apiVersion 6).
