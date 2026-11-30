# Fix record: "Already back on the truck" (admin)

**Why:** Gear issued to a person (e.g. Jake Perry) was returned with **"Returned, but not from anyone above"**. On Hand went back up, but the app still lists him as holding it. Checking it in from him again would double-count On Hand; the "check in + log Used" workaround adds junk lines and a fake Used charge to the incident.

**Goal:** an admin can take gear off a person's/squad's list when it is already back on the truck, without changing On Hand, incident costs or Reports, and with a traceable log line.

**Non-goals:** editing or deleting log lines; any `Code.gs` change; crew access.

## Approaches
| | Trade-off |
|---|---|
| **Moved (TRANSFER) entry to a reserved holder "Back on truck"** – *picked* | Backend already accepts TRANSFER with 0 On Hand change; reports already skip TRANSFER. Only the page needs to treat "Back on truck" as nobody. |
| New log action (e.g. FIXED) | Needs a `Code.gs` paste (ACTIONS whitelist); no extra benefit. |
| Edit/delete the original line | Loses history; rejected. |

## Design (approved 11/30/2026)
- **Who:** `isAdmin()` **and** PIN unlocked for that same admin (same gate as prices).
- **Where:** a "Fix record: already back on truck" button beside each holder on **Squads & Issued Gear** and on the item's **Returned** holder list.
- **Input:** quantity (1…what they hold) and a **required** short reason.
- **Saved as:** `submit({action:'TRANSFER', lines:[{id, qty, note:'From: <holder> · To: Back on truck · Record fix: <reason>'}], kind/details/incident from the original issue entry})`.
- **Holder math:** wherever TRANSFER moves gear between holders (`kitHolders`, per-event holders), a move **to "Back on truck"** removes it from the source holder and adds it to no one.
- **History/Log display:** "Record fixed: N × Item off <holder>'s list – already back on the truck: <reason>".
- **Unchanged:** On Hand, costs, Reports (TRANSFER already excluded).

## Builder's calls
- Exact button wording/placement within existing holder rows; reuse existing sheet/stepper styles.
- If the original issue entry can't be found, save with blank kind/details (TRANSFER is excluded from event reports anyway).

## Tests
Admin+PIN fixes a holder → holder gone, On Hand and report totals unchanged, log line shows the reason; crew and admin-name-without-PIN see no button; full suite passes.
