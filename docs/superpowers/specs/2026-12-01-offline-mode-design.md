# Offline mode – design (approved 12/1/2026)

**Why:** Collapse sites, basements, concrete buildings and rural calls lose signal. Today a save with no signal shows "Not saved" and the entry is lost; opening the app cold with no signal shows nothing, and FOG pages need signal. Crews log on scene *and* look up the FOG / build shores on scene.

**Goal:** the live app opens, shows the last inventory, takes log entries and shows FOG pages with no signal; entries send themselves when signal returns, never double-counted.

**Non-goals:** offline Weather, Who's Logged In, admin edits (items/crew/PINs/assignments), Ideas & Issues tickets, presence pings – these stay online-only and fail as today. No change to how logging feels with signal.

**Anti-goals:** any lost entry; any entry counted twice; practice (sandbox) entries reaching the live Sheet; a cached old app version that never updates.

## Approaches (chosen in conversation 11/30–12/1)
| | Trade-off |
|---|---|
| **A. Full offline: saved app copy + FOG + last data + "waiting to send" list + server de-dupe** – *picked* | Covers cold open on scene and logging; most work; one `Code.gs` paste. |
| B. Waiting list only | Fails cold open and FOG; misses half the need. |
| C. Waiting list without server de-dupe | A lost "got it" reply would double-count On Hand. Rejected. |

## Design
1. **Server de-dupe (Code.gs, apiVersion 7).** Each entry carries `uid` (random, made on the phone). Log gets a 13th column **Entry ID**. `logEntry` first looks for that `uid` in the last 1,000 Log rows; if found it changes nothing and returns `getData()`. Old entries without a uid are unaffected.
2. **Safe rollout.** The page queues entries only when the server reports `apiVersion >= 7`. Until the Chief pastes the new `Code.gs`, behaviour stays exactly as today ("Not saved").
3. **Last inventory on the phone.** Every successful `getData` (live only) is saved in `localStorage` (`usar301_data_cache`). If loading fails at start, the app uses it and the status pill reads **"Offline · last synced <time>"**.
4. **Waiting-to-send list.** In `submit()` (live, apiv ≥ 7), a **network failure** (no connection, timeout, HTTP 5xx) puts `{uid, entry, at}` in `localStorage` (`usar301_outbox`), applies the entry to the phone's own copy of the data, and returns success with the toast *"📶 No signal – saved on this phone. It'll send automatically."* An **app error** from the server (e.g. "Pick the incident or training") is *not* queued and shows "Not saved" as today.
5. **One shared "apply an entry" function** (`applyEntry(d, e, opts)`) does what the sandbox's `demo.logEntry` does today; the sandbox and the offline overlay both use it, so On Hand, the Log, "out" lists and the Not-enough warning behave the same offline.
6. **Overlay.** After any `getData`, waiting entries are re-applied on top of the server data (oldest first) and their Log rows are marked `pending`. The Activity Log / History show **⏳ waiting to send** on them.
7. **Banner.** While anything is waiting: under the top bar, *"📶 3 entries waiting to send – they'll send automatically"* with **Send now**.
8. **Sending.** Oldest first, one at a time, on: app start, the browser's `online` event, returning to the app, every 30 s refresh tick, and **Send now**. A network failure stops the run (try later). An app error marks that entry **couldn't send** with the reason; the banner shows *"1 couldn't send – tap to review"*, listing it with **Try again** / **Remove** (remove asks to confirm). After the list empties, the app reloads data from Google.
9. **Saved app copy (service worker).** `sw.js` (live, scope `/usar301/`) and `sandbox/sw.js` (scope `/usar301/sandbox/`), versioned with the build stamp. Pre-saves: the page, `config.js`, manifest, icons, `fog/index.html` and all FOG pictures (~3 MB). Page and `config.js`: **network first** (4 s), saved copy if no signal. FOG pictures and icons: saved copy first. Google Fonts: saved copy, refreshed in the background. Apps Script requests: never touched. The existing auto-update check still loads new builds; an old saved copy is replaced when the new `sw.js` activates.
10. **Sandbox** gets the saved app copy (so practice works offline too) but never queues – it already saves on the phone.

## Constraints
- No new outside services or libraries. Public repo: nothing secret in cached data beyond what the page already shows.
- Paste steps for `Code.gs`: Apps Script ▸ Deploy ▸ Manage deployments ▸ ✏️ ▸ **New version** (never New deployment).

## Left to the builder
Exact banner styling, timeout values within the ranges above, how the "couldn't send" list is laid out.
