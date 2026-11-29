# USAR 301 Inventory App – Deploy Guide (free, link-only access)

The app runs on Google Apps Script, attached to a Google Sheet that holds all the data (tabs: **Inventory** and **Log**). Members only need the link – no login, no cost.

Files: `Code.gs` (backend) and `Index.html` (the app).

## One-time setup (~10 minutes, on a computer)
1. Sign in to the Google account that should own the data (Town account or yours – check with Town IT if needed).
2. Go to **sheets.new** to make a blank Google Sheet. Name it **USAR 301 Inventory**.
3. In the sheet: **Extensions ▸ Apps Script**.
4. In the editor, click **Code.gs**, delete what's there, and paste in all of `Code.gs`.
5. Click **+** next to Files ▸ **HTML**, name it exactly **Index** (no .html), delete what's there, and paste in all of `Index.html`.
6. Click **Save** (disk icon).
7. In the toolbar's function dropdown pick **setup**, then **Run**. Approve the permission prompt (**Review permissions ▸** your account ▸ **Advanced ▸ Go to … (unsafe) ▸ Allow** – it's your own script). The sheet now has the Inventory and Log tabs with the starting items.
8. **Deploy ▸ New deployment ▸** gear icon ▸ **Web app**.
   - Description: USAR 301 Inventory
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL**. That's the link for members.
9. On a phone, open the link in Safari ▸ Share ▸ **Add to Home Screen** to make it look like an app.

## App icon (Special Ops patch) – optional, ~3 minutes
The patch already shows in the app's header, and tapping it goes back to the Overview. To also put it on the browser tab and desktop/bookmark shortcut:
1. Upload `USAR301_icon.png` to Google Drive (same account).
2. Right-click it ▸ **Share ▸ General access: Anyone with the link (Viewer)** ▸ **Copy link**. The link looks like `https://drive.google.com/file/d/FILE_ID/view?usp=sharing`.
3. In Apps Script, at the top of **Code.gs**, set
   `const FAVICON_URL = 'https://drive.google.com/uc?export=download&id=FILE_ID&format=png';`
   (replace FILE_ID with the ID from your link).
4. Save ▸ **Deploy ▸ Manage deployments ▸** pencil ▸ **New version ▸ Deploy**.
5. Delete the old desktop shortcut and make a new one from the app link so it picks up the icon.

Note: on iPhone, "Add to Home Screen" for a Google Apps Script link may still show a generic icon or a page snapshot – Google's wrapper page controls that, not our code. Desktop browsers and Android use the patch.

## Crew roster (sign-in list)
- `setup()` creates a **Crew** tab (Shift, Unit, Position, Name), loaded from the shift roster effective 5/11/2026 (A/B/C shifts, BCs, plus Staff).
- Members pick their shift, tap their name, and the app stamps entries as "Name" + "Eng. 306 · A Shift". Anyone not listed can tap "Not on the list" and type it.
- When the roster changes, edit the Crew tab directly (add/remove rows; Shift = A, B, C or Staff). Phones pick it up on the next refresh — no redeploy needed.
- Already ran setup before the Crew tab existed? Paste in the new Code.gs and run `setup()` again; it only adds what's missing.

## Kits (e.g. Tool belts)
- A kit is one line in the Inventory tab counted as whole kits (unit KIT). Its pieces go in the **Kit Contents** column, written like `Hammer x1; Tape measure x1; Pencil x1`. A kit inside a kit: put the inner kit's name in brackets, e.g. `[Impact & socket kit] 3/8" ratchet x1`. A piece can also carry its reorder info and price after bars: `7-1/4" Skil saw blade x2 | Diablo D0740R | $15`.
- In the app, logging a kit as Used asks **Issued to** (required); Returned asks **Returned by** and lets you tap any missing/damaged pieces. Logistics shows who has kits out.

## Making changes later
- Edit items, Full Load, locations, prices: right in the **Inventory** tab of the Google Sheet (keep the ID column as is; new items need the next ID, starting at I141).
- After changing the code: **Deploy ▸ Manage deployments ▸** pencil ▸ Version: **New version ▸ Deploy**. The link stays the same.

## Good to know
- Anyone with the link can view and log entries – share it with the crew, don't post it publicly. Names and assigned units are typed by members and remembered on their phone.
- If the Town's Google Workspace only allows "Anyone within [the Town's domain]", members would need Town Google sign-in – ask IT, or use a separate account.
- The Log tab is the permanent record (who, when, incident #) for reimbursement requests; you can filter, sort, download or print it like any Google Sheet.
- Free Google limits are far above what one truck's crew will use.
