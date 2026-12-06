# Crew workflow pass – Recent items, one-tap kit issue, Still out

Branch: `feat/crew-workflow`

## 1. Recent / likely items on Log Items
- Helpers: `pushRecent(ids)`, `recentItemIds()` (localStorage `usar301_recent_items` + recent log + currently out)
- On successful Log Items save: `pushRecent(lines.map(l => l.id))`
- When action is USED and search is empty: pin recent items under **Recent / likely**, then **All items**

## 2. One-tap whole-kit issue
- For kits with Full Load > 1, when not already on Issue action: show primary button **Issue whole kit (×1)** above Pull / Put back / Restock
- Existing More ▸ Issue whole kit still available

## 3. Still out / end of shift
- Home: when gear is issued, Squads card becomes **Still out · end of shift** (blue emphasis, “Check in ›”)
- Squads screen title: **Still out · End of shift**; empty state “✓ Nothing out – truck is clear.”; summary card with count when items are out

Apply these to `src/app/Index.template.html`, run `build.py`, publish index + sandbox + sw.js.
