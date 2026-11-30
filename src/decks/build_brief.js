const pptxgen = require('pptxgenjs');
const path = require('path');
// applyTheme comes from the pptx skill (scripts/apply_theme.js). Set PPTX_SKILL to that skill's folder.
const { applyTheme } = require(require('path').join(process.env.PPTX_SKILL || '/root/.claude/skills/pptx', 'scripts/apply_theme.js'));

const THEME = {
  name: 'USAR 301',
  headFontFace: 'Arial', bodyFontFace: 'Calibri',
  colors: { dk1: '15202B', lt1: 'FFFFFF', dk2: '33414F', lt2: 'EEF1F4',
    accent1: 'D9472F', accent2: 'E3A21A', accent3: '3B6FB6', accent4: '1F7A3A', accent5: '9B1C13', accent6: '5B6470',
    hlink: '3B6FB6', folHlink: '5B6470' }
};
const HEX = { navy: '15202B', red: 'D9472F', amber: 'E3A21A', blue: '3B6FB6', green: '1F7A3A', gray: '5B6470', light: 'EEF1F4' };
const S = d => path.join(__dirname, 'shots', d + '.png');
const PH = 1688 / 780;   // phone screenshot aspect (h/w)

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE';            // 13.33 x 7.5
pres.title = 'USAR 301 App – Command Staff Briefing';
pres.author = 'Summerville Fire-Rescue Special Operations';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

pres.defineSlideMaster({ title: 'DARK', background: { color: C.text1 },
  objects: [ { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 2.3, w: 7.4, h: 1.6, fontSize: 48, bold: true, color: C.background1, valign: 'bottom', align: 'left' }, text: '' } },
             { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 4.0, w: 7.4, h: 1.4, fontSize: 20, color: 'D0D7DE', valign: 'top', align: 'left' }, text: '' } } ] });
pres.defineSlideMaster({ title: 'CONTENT', background: { color: C.background1 },
  objects: [ { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 34, bold: true, color: C.text1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
             { text: { text: 'USAR 301 · Command Staff Briefing', options: { x: 0.6, y: 7.0, w: 5, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } } ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: C.accent6, align: 'right' } });

let sec = '';
function slide(master, section) { if (section !== sec) { pres.addSection({ title: section }); sec = section; } return pres.addSlide({ masterName: master, sectionTitle: section }); }

// phone mockup: dark rounded frame + screenshot
function phone(s, file, x, y, h, name) {
  const w = h / PH, pad = 0.09;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x - pad, y: y - pad, w: w + 2 * pad, h: h + 2 * pad, rectRadius: 0.22, fill: { color: C.text1 }, line: { color: '4A5A6A', width: 1 },
    shadow: { type: 'outer', color: '000000', opacity: 0.25, blur: 8, offset: 3, angle: 90 }, objectName: (name || file) + ' frame' });
  s.addImage({ path: S(file), x, y, w, h, rounding: false, altText: 'App screenshot: ' + (name || file), objectName: name || file });
  return w + 2 * pad;
}
// numbered steps (motif: number in a red circle)
function steps(s, items, x, y, w, gap) {
  gap = gap || 1.0;
  items.forEach((it, i) => {
    const yy = y + i * gap;
    s.addShape(pres.shapes.OVAL, { x, y: yy, w: 0.5, h: 0.5, fill: { color: C.accent1 }, objectName: 'step ' + (i + 1) });
    s.addText(String(i + 1), { x, y: yy, w: 0.5, h: 0.5, fontSize: 18, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText([{ text: it[0], options: { bold: true, fontSize: 17, color: C.text1, breakLine: true } },
               { text: it[1], options: { fontSize: 14.5, color: C.text2 } }],
      { x: x + 0.7, y: yy - 0.06, w: w - 0.7, h: gap - 0.05, valign: 'top', margin: 0, paraSpaceAfter: 2, isTextBox: true, objectName: 'step text ' + (i + 1) });
  });
}
function tip(s, text, x, y, w, h, color) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: color || C.background2 }, line: { color: color || C.background2 }, objectName: 'tip box' });
  s.addText(text, { x: x + 0.2, y, w: w - 0.4, h, fontSize: 14, color: C.text1, valign: 'middle', margin: 0, isTextBox: true, objectName: 'tip' });
}

function iconRows(s, rows, x, y, w, gap) {
  rows.forEach((r, i) => { const yy = y + i * gap;
    s.addShape(pres.shapes.OVAL, { x, y: yy, w: 0.42, h: 0.42, fill: { color: r[2] || C.accent1 }, objectName: 'dot ' + (i + 1) });
    s.addText([{ text: r[0], options: { bold: true, fontSize: 17, color: C.text1, breakLine: true } }, { text: r[1], options: { fontSize: 14, color: C.text2 } }],
      { x: x + 0.62, y: yy - 0.08, w: w - 0.62, h: gap - 0.04, valign: 'top', margin: 0, paraSpaceAfter: 2, isTextBox: true, objectName: 'row ' + (i + 1) }); });
}
function stat(s, n, label, x, y, color) {
  s.addText(n, { x, y, w: 2.8, h: 0.95, fontSize: 54, bold: true, color: color || C.accent1, margin: 0, isTextBox: true, objectName: 'stat ' + label });
  s.addText(label, { x, y: y + 0.95, w: 2.8, h: 0.6, fontSize: 14, color: C.text2, margin: 0, valign: 'top', isTextBox: true, objectName: 'stat label ' + label });
}

// 1 Title
{ const s = slide('DARK', 'Overview');
  s.addText('USAR 301 Logistics App', { placeholder: 'title' });
  s.addText('What Special Operations built, how it works, and what it gives the department\nCommand staff briefing · Summerville Fire-Rescue', { placeholder: 'body' });
  s.addImage({ path: path.join(__dirname, 'patch.png'), x: 0.7, y: 0.6, w: 1.45, h: 1.6, altText: 'Special Operations patch', objectName: 'patch' });
  phone(s, '03_overview', 9.3, 0.75, 6.0, 'Overview screen');
  s.addNotes('Purpose: brief the chiefs on the USAR 301 logistics app built in-house by Special Operations. About 10 minutes.'); }

// 2 Bottom line
{ const s = slide('CONTENT', 'Overview');
  s.addText('Bottom line', { placeholder: 'title' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.5, w: 12.1, h: 1.5, rectRadius: 0.15, fill: { color: C.text1 }, objectName: 'bluf box' });
  s.addText('USAR 301 now has a phone-based system that tracks every item on the truck, logs what is used on each incident and training, shows who has gear out, and totals the cost of what we use. It is live today and built on accounts the department already has.',
    { x: 0.95, y: 1.5, w: 11.4, h: 1.5, fontSize: 19, color: C.background1, valign: 'middle', margin: 0, isTextBox: true, objectName: 'bluf' });
  stat(s, '140', 'line items tracked across 17 compartments', 0.8, 3.5);
  stat(s, '18', 'FOG shore types in the Shore Builder', 3.9, 3.5, C.accent3);
  stat(s, '2', 'admins (Chief Savage, Chad Lobo) with PIN access', 7.0, 3.5, C.accent4);
  stat(s, '0', 'apps to install – scan the QR code in the truck', 10.1, 3.5, C.accent2);
  s.addText('Ask of command staff: support use on every USAR 301 response and training, and review the next steps on the last slide.', { x: 0.8, y: 5.7, w: 11.8, h: 0.8, fontSize: 16, italic: true, color: C.text2, margin: 0, isTextBox: true, objectName: 'ask' }); }

// 3 Problem
{ const s = slide('CONTENT', 'Overview');
  s.addText('The problem we set out to fix', { placeholder: 'title' });
  const L = [['Paper and memory', 'Inventory lived on printed lists. After a call, nobody knew exactly what came off the truck.'],
             ['Slow, uneven restock', 'Restocking depended on who remembered what was used. Shortages showed up on the next call.'],
             ['No gear accountability', 'Kits and tools went out to crews with no record of who had them or whether they came back.'],
             ['No cost picture', 'We could not tell command what an incident or a training day cost in equipment and lumber.']];
  const R = [['Live inventory', 'Full load vs. on hand for every item, updated the moment it is logged.'],
             ['Restock list builds itself', 'Anything short shows amber, anything out shows red, and the list is ready to shop.'],
             ['Issued to a person or squad', 'Gear is signed out by name or squad and checked back in by anyone.'],
             ['Cost per incident', 'Equipment, consumables and lumber priced and totaled per call or training.']];
  s.addText('BEFORE', { x: 0.6, y: 1.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: C.accent6, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText('NOW', { x: 6.9, y: 1.4, w: 5.8, h: 0.4, fontSize: 14, bold: true, color: C.accent4, charSpacing: 2, margin: 0, isTextBox: true });
  iconRows(s, L.map(r => [...r, C.accent6]), 0.6, 2.0, 5.8, 1.2);
  iconRows(s, R.map(r => [...r, C.accent4]), 6.9, 2.0, 5.8, 1.2); }

// 4 How it works
{ const s = slide('CONTENT', 'What we built');
  s.addText('How it works', { placeholder: 'title' });
  const boxes = [['Phone', 'Members scan the QR code in the truck or open the link. Sign in with name, unit and shift.', C.accent1],
                 ['Web app', 'One page hosted on GitHub Pages. Updates itself when we publish changes.', C.accent3],
                 ['Google Sheet', 'The department Google account holds Inventory, Log, Tickets, Admins and Assignments tabs.', C.accent4]];
  boxes.forEach((b, i) => { const x = 0.6 + i * 4.2;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.6, w: 3.6, h: 2.6, rectRadius: 0.15, fill: { color: C.background2 }, line: { color: b[2], width: 2 }, objectName: 'flow ' + b[0] });
    s.addText(b[0], { x: x + 0.3, y: 1.8, w: 3.0, h: 0.6, fontSize: 22, bold: true, color: b[2], margin: 0, isTextBox: true });
    s.addText(b[1], { x: x + 0.3, y: 2.45, w: 3.0, h: 1.6, fontSize: 15, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
    if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + 3.68, y: 2.65, w: 0.45, h: 0.5, fill: { color: C.accent6 }, objectName: 'arrow ' + (i + 1) }); });
  tip(s, 'No software to buy or install. Everything is kept in a Google Sheet the department owns, so it can be exported to Excel or CSV at any time and outlasts any one person.', 0.6, 4.6, 12.1, 1.0);
  tip(s, 'Built in-house by Special Operations and tested on phones before every change goes live.', 0.6, 5.8, 12.1, 0.8, 'FFF4D6'); }

// 5 On scene
{ const s = slide('CONTENT', 'What we built');
  s.addText('On scene: log it as it happens', { placeholder: 'title' });
  iconRows(s, [['Log Used / Returned', 'One screen to log items used, returned or replaced against the incident or training.', C.accent1],
               ['Squads & issued gear', 'Make squads per call (interior shoring, exterior shoring…), issue kits and move gear between squads.', C.accent2],
               ['Kit pieces', 'Pull or return single pieces out of a kit, so the kit count stays honest.', C.accent3],
               ['Over-full warning', 'If a return would put an item above full load, the app warns and asks for a note.', C.accent6]], 0.6, 1.55, 6.6, 1.25);
  phone(s, '08_quick', 7.8, 1.3, 5.4, 'Log used and returned');
  phone(s, '13_squads', 10.45, 1.3, 5.4, 'Squads and issued gear'); }

// 6 Shore Builder
{ const s = slide('CONTENT', 'What we built');
  s.addText('Shore Builder: FOG cut lists in one step', { placeholder: 'title' });
  iconRows(s, [['Every shore type in the FOG', 'Vertical, laced post, sloped floor, window/door, horizontal, rakers and cribbing, per the USACE Field Operations Guide (2022).', C.accent1],
               ['Enter the measurements', 'In inches or feet-and-inches. The app gives the cut list, lumber, wedges, gussets and nails.', C.accent3],
               ['Uses the Shoring Cache first', 'Pre-cut pieces come off the cache before new lumber is cut, then it logs everything used.', C.accent4],
               ['Crews never see prices', 'Cost is shown only to admins. Crews focus on building.', C.accent2]], 0.6, 1.55, 6.6, 1.25);
  phone(s, '14_shore1', 7.8, 1.3, 5.4, 'Shore Builder setup');
  phone(s, '16_shore3', 10.45, 1.3, 5.4, 'Shore Builder cut list'); }

// 7 Readiness
{ const s = slide('CONTENT', 'What we built');
  s.addText('Readiness: check-offs and restock', { placeholder: 'title' });
  iconRows(s, [['Check-off by shift and unit', 'Compartments are assigned per shift. Members see what is theirs and what is due.', C.accent4],
               ['Color at a glance', 'Soft amber when an item is low, red when it is out.', C.accent2],
               ['Restock list', 'Everything short of full load in one list, ready for the supply run.', C.accent1],
               ['Weather', 'Current conditions and forecast for the operating area.', C.accent3]], 0.6, 1.55, 6.6, 1.25);
  phone(s, '17_checkoff', 7.8, 1.3, 5.4, 'Check-off');
  phone(s, '22_restock', 10.45, 1.3, 5.4, 'Restock list'); }

// 8 Records & cost
{ const s = slide('CONTENT', 'Accountability');
  s.addText('Records and cost reporting', { placeholder: 'title' });
  iconRows(s, [['History per incident and training', 'Kept separate. Each one shows a timeline, who had what, and what was used.', C.accent3],
               ['Total cost of equipment used', 'Reports total cost per incident and per training, with consumables shown separately.', C.accent1],
               ['Lumber priced from the FOG', 'Wedges and gussets costed from lumber prices; charge by whole board or length used.', C.accent2],
               ['Activity log and export', 'Every entry has a name and time stamp. Everything exports to CSV and Excel.', C.accent4]], 0.6, 1.55, 6.6, 1.25);
  phone(s, '19_history', 7.8, 1.3, 5.4, 'History');
  phone(s, '26_reports', 10.45, 1.3, 5.4, 'Reports'); }

// 9 Security
{ const s = slide('CONTENT', 'Accountability');
  s.addText('Access and security', { placeholder: 'title' });
  const cards = [['Members', 'Sign in with name, unit and shift. Can log, check off, issue and return gear, and send ideas.', C.accent3],
                 ['Admins', 'Chief Savage and Chad Lobo. Add or edit items, assign check-offs, see costs and reports, see who is logged in, answer tickets. PIN locks for 15 minutes after 5 wrong tries.', C.accent1],
                 ['The data', 'Lives in the department Google Sheet. Sharing is restricted; the app talks to it through a Google script, not an open link.', C.accent4]];
  cards.forEach((c, i) => { const x = 0.6 + i * 4.1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.6, w: 3.8, h: 4.3, rectRadius: 0.15, fill: { color: C.background2 }, objectName: 'sec card ' + (i + 1) });
    s.addShape(pres.shapes.RECTANGLE, { x, y: 1.6, w: 3.8, h: 0.12, fill: { color: c[2] }, objectName: 'sec top ' + (i + 1) });
    s.addText(c[0], { x: x + 0.3, y: 1.95, w: 3.2, h: 0.6, fontSize: 22, bold: true, color: C.text1, margin: 0, isTextBox: true });
    s.addText(c[1], { x: x + 0.3, y: 2.65, w: 3.2, h: 3.1, fontSize: 15.5, color: C.text2, valign: 'top', margin: 0, isTextBox: true }); });
  s.addText('No personal or patient information is collected – only names, units and equipment.', { x: 0.6, y: 6.2, w: 12.1, h: 0.5, fontSize: 15, italic: true, color: C.text2, margin: 0, isTextBox: true }); }

// 10 Tickets
{ const s = slide('CONTENT', 'Accountability');
  s.addText('Ideas & Issues: members help improve it', { placeholder: 'title' });
  steps(s, [['Anyone can send one', 'Idea, problem, inventory fix or question, with where in the app and how urgent.'],
            ['Admins review every one', 'New tickets show a badge in the admin menu. Status: New, Reviewing, Planned, Done or Won’t do.'],
            ['Members see the answer', 'The reply shows under the ticket, and members can follow their own under “Mine”.'],
            ['Saved in the Sheet', 'A Tickets tab keeps the full record of requests and decisions.']], 0.6, 1.6, 6.6, 1.15);
  phone(s, '30_tickets', 7.8, 1.3, 5.4, 'Send an idea or issue');
  phone(s, '31_tickets_admin', 10.45, 1.3, 5.4, 'Admin reply'); }

// 11 Next steps
{ const s = slide('DARK', 'Next steps');
  s.addText('Next steps', { placeholder: 'title' });
  s.addText([
    { text: 'Done: app live, QR sign in the truck, sandbox for practice, crew training deck with walk-through scenarios', options: { bullet: true, breakLine: true } },
    { text: 'Now: train all three shifts and use it on every USAR 301 response and training', options: { bullet: true, breakLine: true } },
    { text: 'Review monthly: cost reports and the Ideas & Issues list with command staff', options: { bullet: true, breakLine: true } },
    { text: 'For discussion: extend the same app to other Special Operations units and apparatus', options: { bullet: true } }],
    { x: 0.7, y: 4.1, w: 11.8, h: 2.8, fontSize: 19, color: 'D0D7DE', valign: 'top', margin: 0, paraSpaceAfter: 8, isTextBox: true, objectName: 'next steps' });
  [['OPEN THE APP: LIVE', 'qr.png', 'usar301-sfr.github.io/usar301', 'Real truck inventory', 7.0, C.accent4],
   ['TRY IT: SANDBOX', 'qr_sandbox.png', 'usar301-sfr.github.io/usar301/sandbox', 'Practice copy – nothing touches the real truck', 9.95, C.accent1]].forEach(([h, img, url, sub, x, col], i) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 0.45, w: 2.8, h: 3.35, rectRadius: 0.15, fill: { color: C.background1 }, objectName: 'qr card ' + (i + 1) });
    s.addText(h, { x, y: 0.55, w: 2.8, h: 0.35, fontSize: 13, bold: true, color: col, align: 'center', margin: 0, isTextBox: true });
    s.addImage({ path: path.join(__dirname, img), x: x + 0.4, y: 0.95, w: 2.0, h: 2.0, altText: 'QR code: ' + url, objectName: 'qr ' + (i + 1) });
    s.addText([{ text: url, options: { fontSize: 9, bold: true, breakLine: true } }, { text: sub, options: { fontSize: 10 } }], { x: x + 0.1, y: 2.98, w: 2.6, h: 0.75, color: C.text2, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  }); }

(async () => { await pres.writeFile({ fileName: 'USAR301_Command_Briefing.pptx' }); await applyTheme('USAR301_Command_Briefing.pptx', THEME); console.log('ok'); })();
