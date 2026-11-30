# Fix Record ("Already back on the truck") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a PIN-unlocked admin take gear off a person's/squad's "has it" list when it is already back on the truck, without changing On Hand, costs or Reports, leaving a traceable log line.

**Architecture:** Page-only change. A fix is saved through the existing `submit()` as a `TRANSFER` (0 On Hand change on the backend, already excluded from reports) to the reserved holder `Back on truck`. Holder math treats a move to that holder as "nobody has it"; History words it as a record fix.

**Tech Stack:** single-file app `src/app/Index.template.html` (vanilla JS), built by `src/app/build.py`; Playwright (Python) tests in `src/app/tests/`.

**Spec:** `docs/superpowers/specs/2026-11-30-fix-holder-record-design.md`

## Global Constraints
- No `Code.gs` change; no new log action. Save as `action:'TRANSFER'`, line note exactly `From: <holder> · To: Back on truck · Record fix: <reason>`.
- Reserved holder name: `Back on truck` (constant `BACK_ON_TRUCK`).
- Gate = `isAdmin()` **and** PIN unlocked for that same admin – the existing price gate.
- Reason is required (trimmed, non-empty); quantity 1…held.
- Never edit/delete existing log lines.
- Rebuild and commit `index.html` + `sandbox/` with the source (`cp github/index.html ../../index.html && cp github/sandbox/* ../../sandbox/`).

## Review Focus
- Holder already partly checked in (held 3, fix 1) → list shows 2 left, not 0. *(Task 1 test)*
- A real person literally named like a squad (`Squad: …`) is fixed → squad holder math still works. *(Task 1 test fixes a squad)*
- Reason only spaces → Save stays disabled. *(Task 2 test)*
- A later real "Issued to" for the same person after a fix → counts again from zero, not negative. *(Task 1 test)*
- Admin who signed in by name only (no PIN) → no Fix button anywhere. *(Task 2 test)*

---

### Task 1: Holder math + History wording for "Back on truck"

**Files:**
- Modify: `src/app/Index.template.html` – near `hLabel` (~513): add constant; `kitHolders` (~1406); `evHolders` (~1264); TRANSFER wording in the History/Log line describer (~1290)
- Test: `src/app/tests/test_fixrec.py` (new)

**Interfaces:**
- Produces: `const BACK_ON_TRUCK = 'Back on truck'`; `kitHolders(id)` / `evHolders(rows)` never return `BACK_ON_TRUCK` as a holder; a TRANSFER to it only subtracts from the source.

- [ ] **Step 1: Write the failing test** `test_fixrec.py` (sandbox `Index.html`, sign in `Chris Savage`, unlock PIN `0000`). Using `submit()` directly:
  - issue 3 × `S.items[0]` to `Jake Perry` (USED, note `Issued to: Jake Perry`, kind Training, details `fix test`), then plain RETURNED 3 (no holder) → assert `kitHolders(id)` has Jake ×3 and On Hand back to start.
  - TRANSFER 1 with note `From: Jake Perry · To: Back on truck · Record fix: logged without name` → assert holders = `[['Jake Perry',2]]`, On Hand unchanged, no holder named `Back on truck` in `allHolders()`.
  - TRANSFER 2 more → Jake gone from `kitHolders`; issue 1 again → Jake ×1.
  - same flow for squad `Squad: Rescue` → squad cleared.
  - `go('history')`, open the event → text contains `Record fixed` and `logged without name`, not `→ Back on truck`.
  - print `errors:` list (append on any failed assert), like other tests.

- [ ] **Step 2: Run it, expect FAIL** – `cd src/app && python3 build.py && python3 -u tests/test_fixrec.py` → holder `Back on truck` appears / errors non-empty.

- [ ] **Step 3: Implement** – in `kitHolders` and `evHolders` TRANSFER branches: when `b === BACK_ON_TRUCK`, subtract from `a` (capped at what `a` holds) and add to nobody (in `evHolders` also skip `iss[b]`). In the line describer, TRANSFER to `BACK_ON_TRUCK` reads `record fixed: ${q} × ${it} off <b>${hLabel(a)}</b>'s list – already back on the truck` (reason shows via the existing leftover-notes line).

- [ ] **Step 4: Run test, expect** `errors: []`.

- [ ] **Step 5: Commit** – `git add src/app/Index.template.html src/app/tests/test_fixrec.py && git commit -m "Holder math: TRANSFER to 'Back on truck' clears the holder"`

### Task 2: Admin "Fix record" button + sheet

**Files:**
- Modify: `src/app/Index.template.html` – Squads screen item rows (`squads()` render ~1014, wiring ~1844); item Returned holder cards (~1673-1676) and their wiring (~1735); new function next to `moveGear`
- Test: extend `src/app/tests/test_fixrec.py`

**Interfaces:**
- Consumes: `BACK_ON_TRUCK`, `kitHolders`, `submit`, `canCost()` (= admin + PIN gate).
- Produces: `fixRecord(id: string, holder: string): void` – opens a sheet; buttons `[data-fx][data-fxi]` (Squads) and `[data-hfx]` (item Returned card).

- [ ] **Step 1: Extend the test**
  - Crew (`Brett Medlock`) after Jake is issued 1: Squads screen and the item's Returned sheet have **no** `[data-fx]` / `[data-hfx]`.
  - `Chris Savage` without PIN: same, none.
  - After PIN: click `[data-fx]` for Jake → sheet shows holder name, qty stepper max = held, Save disabled while reason empty or `'   '`; type reason `Came back 11/29, logged without his name`, Save → toast, Jake gone from Squads, On Hand unchanged, last log line action `TRANSFER` with note `From: Jake Perry · To: Back on truck · Record fix: Came back 11/29, logged without his name`.
  - Same via the item's Returned card `[data-hfx]`.
  - Screenshot `s_fixrec.png` of the sheet.

- [ ] **Step 2: Run, expect FAIL** (no `[data-fx]`).

- [ ] **Step 3: Implement** – button label `Fix record: already back on truck`, shown only when `canCost()`; `fixRecord` sheet copy: title `Fix record`, line `Take <qty> × <item> off <holder>'s list. Use this when it's already back on the truck but was checked in without their name. On Hand doesn't change.`, required field label `Reason`, save button `Fix record`. Kind/details/incident from the latest USED/TRANSFER entry for that item mentioning the holder (blank if none). Toast `Record fixed – <item> off <holder>'s list`.

- [ ] **Step 4: Run test, expect** `errors: []`; then full suite (`for t in tests/test_*.py …`) all clean and `node tests/gs/gs_close.js`.

- [ ] **Step 5: Build, copy, commit** – `python3 build.py && cp github/index.html ../../index.html && cp github/sandbox/* ../../sandbox/`; add a CLAUDE.md data-conventions line: `TRANSFER to "Back on truck" = admin record fix (clears holder, no On Hand change)`; commit all.
