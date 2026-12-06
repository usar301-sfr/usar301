# USAR 301 Logistics App – notes for Claude

Inventory, check-off and logistics app for **USAR 301**, the 26' box truck of Summerville Fire-Rescue Special Operations.
Owner: Specialized Chief Chris Savage. Admins: **Chris Savage** and **Chad Lobo** (PINs live only in the Google Sheet's Admins tab – never read, print or commit them).

- Live app (crews): https://usar301-sfr.github.io/usar301/
- Sandbox (practice, never touches live data): https://usar301-sfr.github.io/usar301/sandbox/ (old `?sandbox=1` links forward there)
- **This repo is public** (free GitHub Pages). Nothing secret goes here: no PINs, vendor account numbers, or personal info beyond the crew roster that is already in the page.

## Layout
| Path | What |
|---|---|
| `index.html` | **Published app** (built – do not edit by hand) |
| `config.js` | `window.USAR301_API = '<Apps Script /exec URL>'` – empty = preview mode |
| `manifest.webmanifest`, icons | Home-screen install (live: `id`/`start_url` `./`) |
| `sandbox/` | **Built** sandbox copy (`index.html` with `SANDBOX = true`, Home Screen name "301 Sandbox", own `manifest.webmanifest`, no `config.js`). Its own address so Add to Home Screen saves the sandbox – a script-swapped manifest on `?sandbox=1` still saved the **live** app on iPhone. The live page forwards `?sandbox=1` here. |
| `sw.js` | **Built** service worker (offline mode) from `src/app/sw.template.js`: one saved copy for live, sandbox and FOG (scope `/usar301/`), cache `usar301-<BUILD>`; pages/config network-first (4 s; 25 s for the page's own `?v=<build>` update load), slow downloads still finish in the background (`ev.waitUntil`), pages saved under one key without the query, pictures cache-first, Google Fonts stale-while-refresh, Apps Script untouched |
| `src/app/Index.template.html` | **App source** – all HTML/CSS/JS in one file |
| `src/app/shore.js` | Shore Builder (FOG shore types, cut lists, nails) – injected at `/*__SHORE__*/` |
| `src/app/build.py` | Builds `src/app/Index.html` (Apps Script/preview copy) and `src/app/github/index.html` (Pages copy) |
| `src/app/Code.gs` | Google Apps Script backend (bound to the "USAR 301 Inventory" Sheet) |
| `src/app/seed.json`, `crew.json`, `roster.json` | Starting inventory (sandbox/preview) and crew roster baked into the page |
| `src/app/patch_b64.txt`, `patch_wm_b64.txt`, `USAR301_icon.png` | Special Operations patch artwork |
| `src/app/tests/*.py` | Playwright phone-screen tests (run from `src/app`) |
| `src/app/tests/gs/*.js` | Node `vm` mocks that exercise `Code.gs` |
| `src/app/DEPLOY.md` | Original first-time Google setup walkthrough |
| `src/decks/` | Crew training deck (`build.js`) and command-staff briefing (`build_brief.js`), pptxgenjs; screenshots in `shots/`, finished files in `out/` |
| `src/qr/` | QR sign for inside the truck |
| `src/app/qr_live.png`, `qr_sandbox.png` | QR codes for Menu ▸ **Share the app (QR code)** (`share` screen; everyone). `build.py` embeds them as `__QR_LIVE__` / `__QR_SANDBOX__`; the sandbox build shows the sandbox one (`…/usar301/sandbox/`). Test: `tests/test_share.py`. |
| `fog/` | FOG Ed. 9 page pictures (`2-16.png` …, public-domain USACE guide) + `fog/index.html` viewer (`?p=2-16,2-17&t=Title`). Shore Builder's "Open FOG … – picture" button links here via `fogLink()` in `shore.js`; section-wide links (e.g. Rakers → "Raker basics", 3-2 to 3-10, 3-14, 3-15, 3-25) come from `FOG_GROUP` (a list per section; Rakers also has "Insertion point", 3-4, 3-5, 3-10); small links beside a measurement box come from `FOG_FIELD` (`ih`, `ih2`). 5+ pages get jump buttons. A new shore `ref` needs its pages rendered: `pdftoppm -f N -l N -r 170 -png -gray -singlefile`, then 16-color quantize (~25–75 KB each). |

## Build, test, publish
```bash
cd src/app
python3 build.py                                   # placeholders: __PATCH__ __SEED__ __CREW__ __WM__ __GH_HEAD__ /*__SHORE__*/
python3 tests/test_app.py                          # each test prints "errors: []" when clean (uses /usr/bin/google-chrome)
for t in tests/test_*.py; do echo -n "$t "; timeout 110 python3 $t 2>&1 | tail -1; done
node tests/gs/gs_close.js                          # backend mocks
cp github/index.html ../../index.html && cp github/sandbox/* ../../sandbox/ && cp github/sw.js ../../sw.js   # then commit + push main; Pages deploys in ~1 min
gh api repos/usar301-sfr/usar301/actions/runs --jq '.workflow_runs[0] | .status+" "+(.conclusion//"")+" "+.head_sha[0:7]'
```
- Header status pill (`fitStatus()`, called from `setStatus`, route changes and resize) drops "AM/PM", then the time, instead of cutting off on narrow phones. Test: `tests/test_pill.py`.
- **Looks / dark mode** (12/6/2026): colors go through tokens in `:root` (surfaces `--card --field --soft --btn --line --line2 --hdr-bg --navy-ink`; `--hdr` is the header HEIGHT (set by drawCtxBar) – never reuse it for a color; status families `--ok/-bg/-ink/-line`, `--short…`, `--miss…`, `--info…` (issued/blue), `--tbd…`, `--trn-bg/-ink`). `:root[data-theme="dark"]` overrides them – **don't hard-code hex colors in new CSS/inline styles**, use a token. Menu ▸ **Appearance: Light | Dark | System** (`[data-th]`, `applyTheme()`, `localStorage.usar301_theme`, default system); a boot script in `<head>` sets `data-theme` and meta `theme-color` (#15202b / #0a0f15) before first paint. Status empties use `.state ok|warn|bad|info` (✓ strong line + muted sub). Home Short/Missing tile gets `.calm` at 0. Test: `tests/test_theme.py`.
- `build.py` stamps `window.USAR301_BUILD`; open phones auto-reload to the new build (keeps `?sandbox=1`). The menu footer shows **Version <date time>** from that stamp, so you can tell which copy a phone has. Test: `tests/test_offline.py update`.
- A Pages deploy occasionally fails with a GitHub 500 – an empty commit retry fixes it.
- Commit both the source change in `src/` and the rebuilt `index.html` together.

## Backend changes (Code.gs)
Claude cannot deploy Apps Script. After editing `src/app/Code.gs`, send the file to Chief Savage with:
**paste into Apps Script ▸ Deploy ▸ Manage deployments ▸ ✏️ ▸ New version** (never "New deployment" – that changes the URL).
- Bump `apiVersion` in `getData()` whenever the page needs a new server function, and gate the feature on `S.apiv >= N` in the page (demo/sandbox uses the latest).
- Current: **apiVersion 7** (5 = Close Out, 4 = Ideas & Issues tickets, 6 = Who's Logged In / Sign-ins tab, 7 = offline Entry ID de-dupe – Log column 13 `Entry ID`).
- Server functions callable from the page are only those listed in `API_FNS`.

## Data conventions (Sheet tabs: Inventory, Log, Crew, Admins, Assignments, Tickets, Sign-ins)
- Log actions: USED, RETURNED, REPLACE, RESTOCKED, COUNT, CHECK, TRANSFER (0 change), ADMIN, CLOSED / REOPENED (close-out of an incident/training).
- Every entry has `kind` (Incident / Training) + `details` (+ optional incident #). Events are grouped by `repKey`.
- Kit piece lines `{id, qty, piece, note}` log as "Kit piece: X · note" with **no** onHand change.
- Holders: notes `Issued to: …` / `Returned by: …`; squads written `Squad: Name`; TRANSFER notes `From: A · To: B`.
- **Returns must say who** (`issuedQty()`, `plainRoom()` = out − issued): Log Items ▸ Returned shows a required "Who brought it back?" picker (`[data-qfrom][data-h]`, `Q.from`) under any item someone holds; a holder can't return more than they have; "Not issued to anyone" only up to `plainRoom`. The item screen's plain return (`#plainRet`) shows only when `plainRoom>0`, capped. Items nobody holds work as before (over-full warning still applies). Test: `tests/test_returnwho.py`.
- **Kit pieces** (12/2/2026): kit item screen buttons **Pull pieces · Put back · Restock** (`PUSE`/`PRET`/`PRST`, `kitPieceState()`); single kits open on Pull, kits with Full Load > 1 (Tool Belts) open on Issue whole kit. **More ▸** (`#kMore`, `.kitmore`) = Issue whole kit · Check in whole kit · Damaged / OOS · Restock whole kit · Check kit contents (`KCHK`, the old ✓/✗ audit). Pull has optional **Assign to** (`#pWho`, squad chips `[data-pwq]`) → piece line note `Issued to: <h>`; Put back requires **Who brought them back?** (`[data-pfrom]`) when pieces are assigned → `Returned by: <h>`; Restock = `RESTOCKED` piece lines up to un-assigned pieces out. `pieceHolders(i)` → `[[holder, piece, q]]`; `kitHolders` ignores piece lines; Squads shows "Kit › Piece" rows (`[data-cip]` Check in → Put back with that holder; Fix record per piece via `data-fxp`). Test: `tests/test_kitpieces.py`. **Review fixes (12/2):** Put back for a picked holder has **Brought back / Used up – not coming back** (`#pUsed`) → TRANSFER piece line `From: H · To: Used up` (`USED_UP`; `offList()` = Back on truck or Used up) – clears the holder, pieces stay out for Restock. Restock room = un-assigned out + `kitMissing`; the missing part logs as a RESTOCKED piece line `Missing replaced` (skipped by `pieceOut`, subtracted by `kitMissing`). Pull room counts assigned pieces as out even after a kit check (`max(out, assigned)`). Put back / Fix record with no context file under that holder's own pull of that piece. Kit screen "Out with" lists piece holders. Test: `tests/test_kitpieces2.py`.
- **Crew workflow** (12/6/2026): Log Items ▸ Used with an empty search lists **Recent / likely** first (`recentItemIds()`: this phone's `localStorage.usar301_recent_items` via `pushRecent()` on a Log Items save, then recent log entries, then items that are out; max 12), then **All items** (`.qhead`). Multi-kits (Full Load > 1) show a primary **Issue whole kit (×1)** (`#kIssue`, `data-sa="USED"`) when not already on Issue. Home Tracking card becomes **Still out · end of shift** (`.stillout`, "Check in ›") when anything is issued; Squads screen (and its menu item) is titled **Still out** with a summary card, or green "✓ Nothing out – truck is clear." Test: `tests/test_workflow.py`.
- **Still out = everything off the truck** (12/6/2026, `offTruck()`): besides gear issued by name, a **No name** card lists reusable gear below Full Load with nobody's name (`plainRoom` minus Damaged / OOS still waiting), each with **Check in** (`[data-cin]` → item screen Returned), and kit pieces pulled without a name with **Put back** (`[data-cipn]` → kit screen PRET); counted in the summary, Home card and menu badge (`stillOutN()`). **Show everything off the truck · N more** (`#soAll`, `S.soAll`) reveals "Not coming back · Used up · damaged": items in `USED_UP_CATS` (Lumber, Consumables, PPE) below Full Load, Damaged / OOS still waiting, and kit-check missing pieces – counts only (nails by the box), plus a Restock List button. Test: `tests/test_stillout.py`.
- **Record fix** (admin + PIN, `fixRecord()`): TRANSFER `From: <holder> · To: Back on truck · Record fix: <reason>` (`BACK_ON_TRUCK`) – clears the holder when gear was checked in without their name; no On Hand change, counts as returned in History. Test: `tests/test_fixrec.py`.
- **Not enough on the truck** (`shortLines()` / `shortWarn()` in `submit()`): USED or REPLACE for more than On Hand (lines of the same item add up; kit pieces skipped) → warning listing each short item; Go back = nothing logged; Log it anyway needs a note, saved on the line as `NOT ON HAND −N (had H): note`. Shares `noteWarn()` with the over-full-load warning. Tests that over-log must answer `.ovw` (`#ovwN` → `#ovwGo`). Test: `tests/test_short.py`.
- **Log Items** (`quick`): Returned / Needs replacing / Restocked list only items that are **out** (`isOut()`: On Hand < Full Load, or issued to someone), with "N out" (`outCount()`); "Show all items" (`#qAll`, `Q.all`, reset when the action changes); picked items always stay listed; Used lists everything. Test: `tests/test_quickout.py`.
- **Damaged / OOS** (12/2/2026) = the REPLACE action's label everywhere (was "Needs replacing"); a description is **required** on Log Items (`#qNotes`) and the item screen (`#sNote`). The code, Sheet value and Restock/still-waiting logic stay `REPLACE`. Test: `tests/test_damaged.py`.
- Activity Log **Damaged / OOS** (formerly Needs replacing) filter = still waiting only (`replWaiting()`): REPLACE entries minus later RESTOCKED (oldest first); cleared when On Hand ≥ Full Load; kit-piece lines excluded. Button shows "⚠ Needs replacing · N" (items waiting); filter buttons wrap (All, Needs replacing, Restocked first). Test: `tests/test_logfilter.py`.
- Shore Builder **board plan** (12/2/2026): `boardGroups(plan)` groups back-to-back identical boards (same stock length + same cuts) into one card "20 × 16' 4×4 · boards #1–20 · Cut each into: 7 × Crib piece 24″ · scrap each"; repeated cuts on a board are counted. The cut-list table above it already added identical cuts. Test: `tests/test_cutgroup.py`.
- Shore Builder **pickets** (12/2/2026): `1" × 36" picket` hardware lines come off the truck's **Pickets** item by count (`from`, src item, label `Pickets (1" × 36")`) instead of "Hardware (not logged)"; "drill-in anchor or picket" lines stay hardware. Test: `tests/test_pickets.py`.
- Shore Builder: `use=0.893` = fraction of a board used (length-used charge); `nocharge` = inventory-only; nail boxes `box=left/per`.
- Prices are admin-only in the UI (`canCost()`) and need the admin **PIN unlock** (`S.adm.ok` for that same name), not just an admin's name typed at sign-in; Reports is admin-only. Not-yet-unlocked admins see a 🔒 `costLock()` prompt. Tests that check prices/Reports sign in as Chris Savage, then unlock with demo PIN 0000 (`go('admin')` → `#admPin` → `#admGo`).
- Prices still reach every phone in the data (`getData`) and the seed baked into the public page – the UI hides them; it is not a hard security boundary.
- **Offline mode** (live, server apiVersion ≥ 7 – `canQueue()`): every entry gets `uid`; Code.gs ignores a uid already in the last 5,000 Log rows, and `ensureLogCols_()` adds the 13th Log column (Entry ID) if the tab is narrower. A network failure (`isNetErr`: no connection, 25 s timeout, 5xx) in `submit()` → `queueEntry` into `localStorage.usar301_outbox`, applied locally with `applyEntry(S, e, {pending:true})` (shared with the sandbox's `demo.logEntry`), toast "📶 Saved on this phone – will send when signal returns." (5 s; other toasts 3.6 s). While anything waits, new entries queue behind it (order kept). `flushOutbox()` sends oldest first on start / `online` / visible / 30 s tick / Send now; app errors become "couldn't send" (Review: Try again / Remove). `overlayPending()` re-applies waiting entries after every getData. Last getData kept in `localStorage.usar301_data_cache` for offline start ("Offline · last synced"). At apiVersion 6 nothing is queued (old behaviour). Tests: `tests/test_offline.py` (fake Apps Script; sections cache / queue / sw), `tests/gs/gs_uid.js`.
- The page keeps the user's current incident/training in localStorage (`usar301_ctx`), kept until "Done" or 5 quiet days.

## Testing in the page
- Demo/sandbox data is in localStorage; demo admin PIN is **0000** (Chris Savage / Chad Lobo) – demo only.
- Sign in during tests with `#siManual` → `#siName` → `#siGo`.

## Open items (unconfirmed with the Chief)
- Sole plates assumed 4x4; sloped-floor Type 1 and crib piece specs not in the FOG; 16d duplex default of 2 per wedge set is an estimate.
- **Decided 12/1/2026:** nails are never priced per nail – the Shore Builder's cost ignores nail box prices (nails are counted from the open box; a whole box comes off and gets replaced when used up). The 16d collated box stays unpriced on purpose. 6x6 lumber: **$50 per 10', $53 per 12'** (set in the seed/starter list; the live Sheet needs it entered via Admin ▸ Items). Test: `tests/test_nailcost.py`.
- Considering the same app for the HazMat truck and Dive logistics (tabled 11/28/2026): plan is one shared code base with a Sheet + link per unit and per-unit features (HazMat expiration dates / meter bump-cal log; Dive cylinder hydro/VIS and service dates).

## Decks
`cd src/decks && PPTX_SKILL=<pptx skill folder> node build.js` (applyTheme comes from the pptx skill). Screenshots: `python3 shots.py` / `shots2.py` after building the app. The Chief edited the training deck (slide order, removed "Rules of the road") – `build.js` matches his version; keep it that way.
