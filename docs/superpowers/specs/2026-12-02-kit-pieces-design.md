# Kit pieces – simpler kit screen + assign pieces (approved 12/2/2026)

**Why:** Kits (Shoring Cache, Packouts, Airbag kit…) are clunky in Logistics: the item screen opens with a ✓/✗ "is it there" checklist and six buttons. Crews only pull pieces, put them back, and restock. Pieces handed to someone should be tracked like other issued gear ("who brought it back" required), because gear keeps getting stuck under names.

**Goals:** kit screen = Pull pieces · Put back · Restock (by count); optional Assign to person/squad on Pull; Put back requires who when pieces are assigned; assigned pieces on Squads & Issued Gear with Check in and admin Fix record.
**Non-goals:** changing Check-Off (still counts whole kits), Shore Builder cache pulls, reports/costs, Code.gs.

## Approaches
| | |
|---|---|
| **Pieces stay inside the kit; kit-piece log lines carry `Issued to:` / `Returned by:`** – *picked* | No backend change; Check-Off, Shore Builder, reports keep working. |
| Each piece its own inventory item | Splits the cache in Check-Off, Shore Builder and truck counts. Rejected. |

## Design
- Kit screen: compact contents line (no ✓/✗ list). Buttons **Pull pieces · Put back · Restock** (default Pull). **More ▸** reveals Issue whole kit · Check in whole kit · Damaged / OOS · Restock whole kit · **Check kit contents** (the old ✓/✗ audit, kept for occasional audits – builder's call, recorded).
- **Pull:** steppers (max = in kit); **Assign to (optional)** = name field + squad chips; lines `{id, qty, piece, note:'Issued to: <h>'}`.
- **Put back:** if any of this kit's pieces are assigned → required **Who brought them back?** chips (each holder · N pcs, plus **Not assigned · N** when un-assigned pieces are out). Steppers limited to what the chosen holder has (or un-assigned out). Note `Returned by: <h>`.
- **Restock:** steppers per piece, max = pieces out un-assigned + missing; `RESTOCKED` piece lines (pieceOut already counts them back).
- `kitHolders()` ignores piece lines (pieces no longer count as whole kits held). New `pieceHolders(i)` → `[[holder, piece, q]]` (USED +, RETURNED −, TRANSFER "Back on truck" −).
- `allHolders()` adds pieces as rows "Kit › Piece ×N"; Squads **Check in** on a piece row opens Put back with that holder picked; admin **Fix record** works per piece (TRANSFER piece line, no count change).
- History per-person summary: piece lines counted under "Kit › Piece".
