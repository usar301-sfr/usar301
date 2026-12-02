# Kit Pieces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kit screen = Pull / Put back / Restock by piece, optional assign on Pull, required "who" on Put back, assigned pieces on Squads & Issued Gear.
**Architecture:** page-only; kit-piece log lines (`piece`) carry `Issued to:` / `Returned by:`; new `pieceHolders(i)`; `kitHolders` skips piece lines.
**Tech Stack:** `src/app/Index.template.html`; Playwright tests.
**Spec:** `docs/superpowers/specs/2026-12-02-kit-pieces-design.md`

## Global Constraints
- No Code.gs change. Piece lines never change On Hand.
- Action keys on the kit screen: `PUSE` (Pull), `PRET` (Put back), `PRST` (Restock), `KCHK` (Check kit contents, under More). Whole-kit `USED/RETURNED/REPLACE/RESTOCKED` under **More ▸** (`#kMore`).

## Review Focus
- Pieces assigned to two people + some un-assigned → Put back limits per choice. *(Task 1)*
- Old whole-kit issues/returns still show and check in as before. *(Task 1: More ▸ Issue whole kit)*
- Shore Builder pulling from the cache (piece lines, no "Issued to") is not shown as a holder. *(Task 1)*
- Admin Fix record on a piece clears only that holder/piece. *(Task 1)*
- History per-person summary with piece lines doesn't crash or mis-name. *(Task 1)*

### Task 1: Kit pieces (single task – one screen, one test)
**Files:** `src/app/Index.template.html` (item sheet kit branch, `kitHolders`, new `pieceHolders`, `allHolders`, Squads rows + wiring, `fixRecord`, `evHolders`); tests `src/app/tests/test_kitpieces.py` (new), update `test_kitcheck.py` / `test_kits.py` / `test_pieces.py` / `test_subkit.py` only where they click the old layout (open More first).
- [ ] Write `test_kitpieces.py` (sandbox): no ✓/✗ list by default; buttons PUSE/PRET/PRST; pull 8 × 2x4 Wedges assigned to `Squad: Interior Shoring` → log note has `Issued to: Squad: Interior Shoring`, `kitHolders(kit)==[]`, `pieceHolders` lists it, Squads shows `Shoring Cache › 2x4 Wedges` ×8; Put back with no pick blocked; pick squad → max 8, back 8 → `Returned by:` note, holder cleared; un-assigned 4 Half Gussets → Not assigned put back; Restock 6 Full Gussets after pulling 6 → out 0; Squads Check in on a piece opens Put back with that holder picked; More ▸ Issue whole kit still issues; More ▸ Check kit contents shows the ✓/✗ list; admin Fix record on a piece clears it; History event opens without errors.
- [ ] Run → FAIL. Implement. Run → PASS; full suite (fix tests that clicked the old layout: open `#kMore` first). Build, CLAUDE.md note, commit. Final review (fresh reviewer), fix pass, publish on the Chief's word.
