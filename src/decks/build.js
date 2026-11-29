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
pres.title = 'USAR 301 App – Crew Training';
pres.author = 'Summerville Fire-Rescue Special Operations';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

pres.defineSlideMaster({ title: 'DARK', background: { color: C.text1 },
  objects: [ { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 2.3, w: 7.4, h: 1.6, fontSize: 48, bold: true, color: C.background1, valign: 'bottom', align: 'left' }, text: '' } },
             { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 4.0, w: 7.4, h: 1.4, fontSize: 20, color: 'D0D7DE', valign: 'top', align: 'left' }, text: '' } } ] });
pres.defineSlideMaster({ title: 'CONTENT', background: { color: C.background1 },
  objects: [ { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontSize: 34, bold: true, color: C.text1, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
             { text: { text: 'USAR 301 · Crew Training', options: { x: 0.6, y: 7.0, w: 5, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } } ],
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

// 1 ─ Title
{ const s = slide('DARK', 'Start');
  s.addText('USAR 301 Truck App', { placeholder: 'title' });
  s.addText('Crew training · Summerville Fire-Rescue Special Operations', { placeholder: 'body' });
  s.addImage({ path: path.join(__dirname, 'patch.png'), x: 0.7, y: 0.6, w: 1.45, h: 1.6, altText: 'Special Operations patch', objectName: 'patch' });
  phone(s, '03_overview', 9.3, 0.75, 6.0, 'Overview screen');
  s.addNotes('This app is the inventory, logging and check-off tool for USAR 301. Everything you log goes into one shared sheet the officers can report from. About 25 minutes with hands-on time at the end.'); }

// 2 ─ Why
{ const s = slide('CONTENT', 'Start');
  s.addText('What the app does for us', { placeholder: 'title' });
  const cards = [
    ['Know what is on the truck', 'Every item by compartment, with full load and what is on hand right now.', C.accent3],
    ['Log what we use', 'Used, returned and replaced items go against the incident or training.', C.accent1],
    ['Track who has gear', 'Kits and tools issued to a person or a squad, until they come back.', C.accent2],
    ['Build shores faster', 'Cut lists from the FOG, and the lumber logged in one step.', C.accent4] ];
  cards.forEach((c, i) => { const x = 0.6 + i * 3.08, y = 1.9;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 2.85, h: 3.9, rectRadius: 0.15, fill: { color: C.background2 }, objectName: 'card ' + (i + 1) });
    s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.35, w: 0.8, h: 0.8, fill: { color: c[2] }, objectName: 'card icon ' + (i + 1) });
    s.addText(String(i + 1), { x: x + 0.3, y: y + 0.35, w: 0.8, h: 0.8, fontSize: 26, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText(c[0], { x: x + 0.3, y: y + 1.45, w: 2.3, h: 1.0, fontSize: 20, bold: true, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
    s.addText(c[1], { x: x + 0.3, y: y + 2.5, w: 2.3, h: 1.9, fontSize: 15, color: C.text2, valign: 'top', margin: 0, isTextBox: true }); });
  s.addNotes('One place, one truth. If it came off the truck, it gets logged. That is how we restock right and get reimbursed after deployments.'); }

// 3 ─ Getting on
{ const s = slide('CONTENT', 'Getting started');
  s.addText('Get on the app', { placeholder: 'title' });
  steps(s, [
    ['Scan the QR code in the truck', 'Or open usar301-sfr.github.io/usar301 in Safari or Chrome.'],
    ['Add it to your home screen', 'iPhone: Share > Add to Home Screen. Android: menu > Add to Home screen.'],
    ['Sign in with your name', 'Pick your shift, then tap your name. Everything you log is saved under it.'],
    ['Sign out when you hand off', 'Menu > Sign out, so the next person does not log under your name.'] ], 0.6, 1.55, 6.3, 1.25);
  s.addImage({ path: path.join(__dirname, 'qr.png'), x: 7.05, y: 1.6, w: 2.1, h: 2.1, altText: 'QR code for the USAR 301 app', objectName: 'QR code' });
  s.addText('Scan me', { x: 7.05, y: 3.75, w: 2.1, h: 0.35, fontSize: 13, bold: true, color: C.accent6, align: 'center', margin: 0, isTextBox: true });
  phone(s, '01_signin', 9.85, 1.4, 5.35, 'Sign-in screen');
  s.addNotes('Have everyone do this now on their own phone. Not on the roster? Tap "Not on the list? Type your name." The app updates itself; if it ever looks old, close it fully and reopen.'); }

// 4 ─ Overview
{ const s = slide('CONTENT', 'Getting started');
  s.addText('The Overview screen', { placeholder: 'title' });
  phone(s, '03_overview', 0.75, 1.4, 5.35, 'Overview top');
  phone(s, '04_overview2', 3.6, 1.4, 5.35, 'Overview lower');
  const rows = [['Status tiles', 'Pieces on a full load, what is full, and what is short. Tap one to jump to that list.'],
    ['Truck', 'Logistics, Shore Builder, Log Used / Returned and Check-Off.'],
    ['Tracking', 'Squads & Issued Gear, History, Restock List and Activity Log.'],
    ['Top bar', '‹ back, the patch takes you home, ↻ refreshes, ☰ opens the full menu.']];
  rows.forEach((r, i) => { const y = 1.55 + i * 1.3;
    s.addText([{ text: r[0], options: { bold: true, fontSize: 18, color: C.text1, breakLine: true } }, { text: r[1], options: { fontSize: 15, color: C.text2 } }],
      { x: 6.9, y, w: 5.8, h: 1.15, valign: 'top', margin: 0, isTextBox: true, objectName: 'overview point ' + (i + 1) }); });
  s.addNotes('The orange "+ Log Used / Returned" button floats at the bottom of Overview and Logistics; it hides while you scroll.'); }

// 5 ─ Logistics colors
{ const s = slide('CONTENT', 'Everyday use');
  s.addText('Logistics: read the truck at a glance', { placeholder: 'title' });
  phone(s, '06_logistics', 0.75, 1.4, 5.35, 'Logistics sections');
  phone(s, '07_logistics_open', 3.6, 1.4, 5.35, 'Logistics items');
  const leg = [['FFFFFF', 'D3D9DF', 'Full load', 'White: everything is there.'],
    ['FFF8E7', 'E3A21A', 'Low', 'Amber: some used. "Low · 6 left".'],
    ['FDECEB', 'D9472F', 'Out', 'Red: none left on the truck.'],
    ['EEF4FC', '3B6FB6', 'Issued out', 'Blue: a person or squad has it.']];
  leg.forEach((l, i) => { const y = 1.5 + i * 0.95;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.9, y, w: 0.75, h: 0.7, rectRadius: 0.08, fill: { color: l[0] }, line: { color: l[1], width: 2 }, objectName: 'legend ' + l[2] });
    s.addText([{ text: l[2], options: { bold: true, fontSize: 17, color: C.text1, breakLine: true } }, { text: l[3], options: { fontSize: 14.5, color: C.text2 } }],
      { x: 7.85, y: y - 0.05, w: 4.9, h: 0.85, valign: 'middle', margin: 0, isTextBox: true }); });
  tip(s, 'Tap a section to open it. Search, or tap the Low / Out filter to see every short item on the truck.', 6.9, 5.45, 5.85, 0.95);
  s.addNotes('When someone asks for equipment, check the color first: red means we cannot fill it from the truck. Section headers show "1 out" and "1 low" even when closed.'); }

// 6 ─ Log used / returned
{ const s = slide('CONTENT', 'Everyday use');
  s.addText('Log used and returned items', { placeholder: 'title' });
  steps(s, [
    ['Pick what happened', 'Used, Returned, Needs replacing, or Restocked.'],
    ['Incident or Training (required)', 'Incident # or training name, so it lands on the right call.'],
    ['Set the quantities', 'Search or scroll, then use − / + on each item.'],
    ['Save', 'On Hand updates for everyone right away.'] ], 0.6, 1.55, 6.6, 1.2);
  tip(s, 'Bringing back more than a full load? The app stops you and asks where the extra came from.', 0.6, 6.25, 6.6, 0.6, 'FFF8E7');
  phone(s, '08_quick', 8.9, 1.4, 5.35, 'Log Used / Returned');
  s.addNotes('Log before the truck goes back in service. You can also tap any item in Logistics to log just that one.'); }

// 7 ─ Kits
{ const s = slide('CONTENT', 'Kits & squads');
  s.addText('Kits: issue, check in, check pieces', { placeholder: 'title' });
  phone(s, '09_kit', 0.75, 1.4, 5.35, 'Kit contents');
  phone(s, '10_kit_issue', 3.6, 1.4, 5.35, 'Kit issue');
  steps(s, [
    ['Open the kit in Logistics', 'The navy bar lists every piece. Kits inside kits drop down.'],
    ['Issue', 'Type a name or tap a squad. One kit per person or squad.'],
    ['Check in', 'Pick who is returning it and mark every piece ✓ or ✕. All pieces must be marked.'],
    ['Missing pieces stay flagged', 'Until the kit is restocked or checked again.'] ], 6.9, 1.55, 5.9, 1.2);
  s.addNotes('Tool belts, Packouts, Ridgid kit, Airbag kit, Shoring Cache are all kits. Use the ✓/✕ list for a kit check any time.'); }

// 8 ─ Pieces from a kit
{ const s = slide('CONTENT', 'Kits & squads');
  s.addText('Pull a few pieces from a kit', { placeholder: 'title' });
  steps(s, [
    ['Open the kit', 'Under Log, find "Just some pieces".'],
    ['Pull pieces from kit', 'Set how many of each piece came out. The kit stays on the truck.'],
    ['Put pieces back', 'Shows only what is out. Return what came back.'],
    ['Watch the kit turn amber', '"Pieces out: 2×4 Wedges ×6" until they are put back.'] ], 0.6, 1.55, 6.6, 1.2);
  phone(s, '11_pieces', 8.9, 1.4, 5.35, 'Pull pieces');
  s.addNotes('Example: 6 wedges out of the Shoring Cache for a quick crib. Log them out, put back what returns, the rest counts as used on that call.'); }

// 9 ─ Squads
{ const s = slide('CONTENT', 'Kits & squads');
  s.addText('Squads & Issued Gear', { placeholder: 'title' });
  phone(s, '12_issue_item', 0.75, 1.4, 5.35, 'Issue to squad');
  phone(s, '13_squads', 3.6, 1.4, 5.35, 'Squads board');
  steps(s, [
    ['Issue any gear', 'Open the item, pick Used, then a squad chip (Exterior Shoring, Rescue…) or a name.'],
    ['See who has what', 'Squads & Issued Gear shows every squad and person and what they have.'],
    ['Move it', 'Reshuffled mid-call? Move gear to another squad. Nothing changes on the truck.'],
    ['Check it in', 'Anyone signed in can check gear back in.'] ], 6.9, 1.55, 5.9, 1.2);
  s.addNotes('Use "+ New squad" for anything that is not in the list. At the end of the call the board should be empty.'); }

// 10 ─ Shore Builder 1
{ const s = slide('CONTENT', 'Shore Builder');
  s.addText('Shore Builder: pick and measure', { placeholder: 'title' });
  steps(s, [
    ['Open Shore Builder', 'Orange card on the Overview, or from Log Used / Returned.'],
    ['Pick the shore', 'Every shore in the USACE FOG: T, Double-T, laced posts, sloped floor, window/door, horizontal, rakers, cribbing.'],
    ['Enter what you measured', 'Inches by default (switch to ft + in). Boxes start empty every time.'],
    ['Pick the stock', 'Best fit, 12′ or 16′ boards.'] ], 0.6, 1.55, 6.6, 1.25);
  phone(s, '14_shore1', 8.9, 1.4, 5.35, 'Shore Builder picker');
  s.addNotes('The FOG page for each shore is linked right in the builder. Warnings show if you go past a height limit or need a Structures Specialist.'); }

// 11 ─ Shore Builder 2
{ const s = slide('CONTENT', 'Shore Builder');
  s.addText('Shore Builder: cut, then log it once', { placeholder: 'title' });
  phone(s, '15_shore2', 0.75, 1.4, 5.35, 'Cut list');
  phone(s, '16_shore3', 3.6, 1.4, 5.35, 'Nails and log');
  steps(s, [
    ['Cut list & board plan', 'Every cut length, and which board to cut it from.'],
    ['Shoring Cache first', 'Wedges and gussets come from the cache until it runs out, then from stock.'],
    ['Check the nail counts', 'Change them to what you actually used.'],
    ['Incident or Training, then Log', 'All lumber, pieces and nails logged in one tap.'] ], 6.9, 1.55, 5.9, 1.2);
  s.addNotes('"Cut to fit" means braces and diagonals are estimated; cut them to the real measurement. Whole boards come off the truck so restocking matches.'); }

// 12 ─ Check-off
{ const s = slide('CONTENT', 'Check-off & tracking');
  s.addText('Daily Check-Off', { placeholder: 'title' });
  phone(s, '17_checkoff', 0.75, 1.4, 5.35, 'Truck check');
  phone(s, '18_checkoff2', 3.6, 1.4, 5.35, 'Sections');
  steps(s, [
    ['Truck Check first', 'Mileage, then every item ✓ or ✕. Any ✕ needs a note.'],
    ['Walk each section', 'Tap a section, then "All match full load" or count each item.'],
    ['Notes per section', 'Anything wrong in a compartment goes in its note box.'],
    ['My sections', 'If sections are assigned to your shift and unit, tap My sections.'] ], 6.9, 1.55, 5.9, 1.2);
  s.addNotes('Sections show a red Due tag when they are past their check interval.'); }

// 13 ─ History & Restock
{ const s = slide('CONTENT', 'Check-off & tracking');
  s.addText('History and the Restock List', { placeholder: 'title' });
  phone(s, '20_history_detail', 0.75, 1.4, 5.35, 'History detail');
  phone(s, '22_restock', 3.6, 1.4, 5.35, 'Restock List');
  const rows = [['History', 'Every incident and training on its own tab. Who logged what, what each squad had, and what never came back.'],
    ['Still out', 'Red list of gear from that call still with a squad or person.'],
    ['Restock List', 'Full load minus on hand, grouped by where we buy it. Tap Restocked when it goes back on.'],
    ['Print or export', 'Print an after-action sheet or export a call to a spreadsheet.']];
  rows.forEach((r, i) => { s.addText([{ text: r[0], options: { bold: true, fontSize: 18, color: C.text1, breakLine: true } }, { text: r[1], options: { fontSize: 15, color: C.text2 } }],
      { x: 6.9, y: 1.55 + i * 1.3, w: 5.8, h: 1.15, valign: 'top', margin: 0, isTextBox: true, objectName: 'history point ' + (i + 1) }); });
  s.addNotes('Before you leave a call, open History and make sure Still out is empty.'); }

// 14 ─ Help
{ const s = slide('CONTENT', 'Check-off & tracking');
  s.addText('Help on the truck', { placeholder: 'title' });
  phone(s, '23_cuts', 0.75, 1.4, 5.35, 'Shoring Cut Sheet');
  const rows = [['Shoring Cut Sheet', 'Wedge, gusset and sole plate sizes, how to cut them, and the yield per board or sheet.'],
    ['USACE FOG', 'Linked from the Cut Sheet and the Shore Builder. Needs a signal, so keep a copy on your phone.'],
    ['Weather', 'Conditions, wind and NWS alerts for where you are.'],
    ['How to use', 'Quick guide in the menu under Help.']];
  rows.forEach((r, i) => { s.addText([{ text: r[0], options: { bold: true, fontSize: 18, color: C.text1, breakLine: true } }, { text: r[1], options: { fontSize: 15, color: C.text2 } }],
      { x: 4.1, y: 1.55 + i * 1.3, w: 8.6, h: 1.15, valign: 'top', margin: 0, isTextBox: true, objectName: 'help point ' + (i + 1) }); });
  s.addNotes('Weather uses your phone location; allow it when asked.'); }

// ─── Real-life scenarios ───
function scenario(n, title, situation, stepsArr, check, shot, shotName) {
  const s = slide('CONTENT', 'Scenarios');
  s.addText([{ text: 'Scenario ' + n + '  ', options: { color: C.accent1 } }, { text: title }], { placeholder: 'title' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 1.4, w: 8.4, h: 1.2, rectRadius: 0.12, fill: { color: C.background2 }, objectName: 'situation box' });
  s.addText([{ text: 'THE SITUATION', options: { bold: true, fontSize: 11, color: C.accent1, charSpacing: 1, breakLine: true } }, { text: situation, options: { fontSize: 15, color: C.text1 } }],
    { x: 0.85, y: 1.4, w: 7.95, h: 1.2, valign: 'middle', margin: 0, paraSpaceAfter: 3, isTextBox: true, objectName: 'situation' });
  stepsArr.forEach((it, i) => { const yy = 2.9 + i * 0.8;
    s.addShape(pres.shapes.OVAL, { x: 0.6, y: yy, w: 0.46, h: 0.46, fill: { color: C.accent1 }, objectName: 'scenario step ' + (i + 1) });
    s.addText(String(i + 1), { x: 0.6, y: yy, w: 0.46, h: 0.46, fontSize: 16, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText([{ text: it[0], options: { bold: true, fontSize: 16, color: C.text1, breakLine: true } }, { text: it[1], options: { fontSize: 14, color: C.text2 } }],
      { x: 1.25, y: yy - 0.06, w: 7.75, h: 0.76, valign: 'top', margin: 0, isTextBox: true, objectName: 'scenario step text ' + (i + 1) }); });
  if (shot) phone(s, shot, 10.1, 1.4, 4.35, shotName);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.35, y: 6.0, w: 3.4, h: 0.85, rectRadius: 0.1, fill: { color: 'E8F3EC' }, objectName: 'check box' });
  s.addText([{ text: 'Check yourself: ', options: { bold: true, color: C.accent4 } }, { text: check, options: { color: C.text1 } }],
    { x: 9.5, y: 6.0, w: 3.1, h: 0.85, fontSize: 12, valign: 'middle', margin: 0, isTextBox: true, objectName: 'check yourself' });
  return s;
}
{ const s = slide('CONTENT', 'Scenarios');
  s.addText('Run it as a drill', { placeholder: 'title' });
  steps(s, [
    ['Pair up', 'One reads the situation, one drives the app. Swap each scenario.'],
    ['Practice in the Sandbox', 'Scan this code. It is the same app, but nothing touches the real truck inventory.'],
    ['5 minutes per scenario', 'Go in order: 1 through 5, then the quick questions.'],
    ['Debrief in History', 'Log each scenario as Training, then open it in History together. Is Still out empty?'],
    ['Then go live', 'Once everyone is comfortable, open the real app from the QR code in the truck.']], 0.6, 1.55, 7.6, 1.0);
  s.addImage({ path: path.join(__dirname, 'qr_sandbox.png'), x: 9.4, y: 1.6, w: 2.8, h: 2.8, altText: 'QR code for the USAR 301 practice sandbox', objectName: 'QR drill sandbox' });
  s.addText('SANDBOX · practice only', { x: 9.0, y: 4.6, w: 3.6, h: 0.6, fontSize: 14, bold: true, color: C.text1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  s.addNotes('Have one person also play the officer asking the Scenario 6 questions while others work 1-5.'); }

{ const s = slide('DARK', 'Scenarios');
  s.addText('Real-life scenarios', { placeholder: 'title' });
  s.addText('Walk through each one on your own phone. Log it as Training: "App training".', { placeholder: 'body' });
  s.addImage({ path: path.join(__dirname, 'patch.png'), x: 0.7, y: 0.6, w: 1.45, h: 1.6, altText: 'Special Operations patch', objectName: 'patch scenarios' });
  const list = ['Morning truck check', 'Collapse call: gear goes out', 'Build two Double-T shores', 'End of the call: get it all back', 'Training night: rakers', 'Quick questions on scene'];
  list.forEach((t, i) => { const y = 1.0 + i * 0.85;
    s.addShape(pres.shapes.OVAL, { x: 8.6, y, w: 0.55, h: 0.55, fill: { color: C.accent1 }, objectName: 'scenario list ' + (i + 1) });
    s.addText(String(i + 1), { x: 8.6, y, w: 0.55, h: 0.55, fontSize: 18, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText(t, { x: 9.35, y, w: 3.6, h: 0.55, fontSize: 18, color: C.background1, valign: 'middle', margin: 0, isTextBox: true }); });
  s.addNotes('Split into pairs: one reads the situation, the other drives the app. About 5 minutes per scenario. Everything logged during training goes under Training "App training" so it never mixes with real incidents.'); }

scenario(1, 'Morning truck check',
  'B shift, Ladder 302. You are first on the truck. The extinguisher gauge is in the red and the Entry tote only has 5 of its 6 double gussets.',
  [['Sign in', 'Pick B Shift, tap your name.'],
   ['Do the Truck Check', 'Enter the mileage, ✓ each item, ✕ the Fire Extinguisher.'],
   ['Explain the ✕', 'Note: "Gauge in the red – needs service."'],
   ['Walk your sections', 'Tap My sections. Entry wall all there? Tap ✓ All match full load.'],
   ['Count the short one', 'Entry tote: set Double Gussets to 5, add a section note, then save.']],
  'Double Gussets now show amber (Low) in Logistics.', '17_checkoff', 'Check-Off');

scenario(2, 'Collapse call: gear goes out',
  'Incident 2026-0412, partial collapse at 123 Main St. Command forms an Exterior Shoring squad and an Interior Shoring squad.',
  [['Set the incident', 'Logistics: tap Incident, enter 2026-0412 and "Bldg collapse 123 Main St".'],
   ['Issue the Airbag Kit', 'Open it > Issue > tap Interior Shoring > Issue.'],
   ['Issue 2 chainsaws', 'Chainsaw, M18 > Used > quantity 2 > tap Exterior Shoring.'],
   ['Pull wedges for a crib', 'Shoring Cache > Pull pieces from kit > 2×4 Wedges: 6.'],
   ['Squads get reshuffled', 'Squads & Issued Gear > Move 1 chainsaw to Rescue.']],
  'Squads board shows 3 squads with gear; those items are blue.', '13_squads', 'Squads board');

scenario(3, 'Build two Double-T shores',
  'Interior Shoring needs two Double-T shores in a hallway. Floor to ceiling measures 108 inches.',
  [['Open Shore Builder', 'Overview > Shore Builder > Double T-Shore.'],
   ['Enter what you measured', 'Height 108, How many 2, Best fit.'],
   ['Cut from the plan', 'Posts 99½". Header and sole 36" come pre-cut from the Entry tote.'],
   ['Check the nails', 'Change the 8d and 16d duplex counts to what you actually used.'],
   ['Log it', 'Pick Incident 2026-0412 > Log materials as Used.']],
  'Gussets and 4×4s drop in Logistics; the shore is in History.', '15_shore2', 'Cut list');

scenario(4, 'End of the call: get it all back',
  'Demob. Interior Shoring brings back the Airbag Kit missing the red hose. 4 of the 6 wedges come back. Chainsaws return from both squads.',
  [['Check in the kit', 'Squads & Issued Gear > Check in Airbag Kit. ✓ each hose, ✕ the red one.'],
   ['Check in the chainsaws', 'Check in from Exterior Shoring, then from Rescue.'],
   ['Put the wedges back', 'Shoring Cache > Put pieces back > 2×4 Wedges: 4.'],
   ['Look for stragglers', 'History > Bldg collapse 123 Main St > Still out should be empty.'],
   ['Hand off', 'Menu > Sign out.']],
  'Airbag Kit flagged for the hose; 2 wedges count as used.', '28_kitcheckin', 'Kit check-in');

scenario(5, 'Training night: rakers',
  'Wednesday drill: two solid sole rakers against the tower wall, 96-inch insertion point, 45°. Two uncut 4×4s go back on the truck.',
  [['Pick Training', 'Name it "Raker drill".'],
   ['Build the rakers', 'Shore Builder > Solid Sole Raker. Insertion 96, 45°, How many 2.'],
   ['Log it', 'Log materials as Used. Raker 136", wall plate and sole 126".'],
   ['Return the uncut lumber', 'Log Used / Returned > Returned > 4×4 +2 > Save.'],
   ['Review it', 'History > Trainings tab > Raker drill.']],
  'The drill shows under Trainings, not Incidents.', '27_raker', 'Raker cut list');

{ const s = slide('CONTENT', 'Scenarios');
  s.addText([{ text: 'Scenario 6  ', options: { color: C.accent1 } }, { text: 'Quick questions on scene' }], { placeholder: 'title' });
  const qa = [
    ['"Do we have another airbag?"', 'Logistics > search "airbag". Red = none on the truck. Blue = out, and it shows which squad has it.', C.accent1],
    ['"Who has the chainsaw?"', 'Squads & Issued Gear lists every squad and person and exactly what they have.', C.accent3],
    ['"Can we shore a 72-inch window?"', 'Shore Builder > Window / Door. The app warns that over 4 ft wide needs a header designed by the StS.', C.accent2],
    ['"Mutual aid dropped off extra straps"', 'Log them Returned. The app stops you, asks where the extra came from, and saves your note.', C.accent4]];
  qa.forEach((q, i) => { const col = i % 2, row = Math.floor(i / 2), x = 0.6 + col * 6.2, y = 1.5 + row * 2.6;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 5.9, h: 2.3, rectRadius: 0.14, fill: { color: C.background2 }, objectName: 'question ' + (i + 1) });
    s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.3, w: 0.6, h: 0.6, fill: { color: q[2] }, objectName: 'question badge ' + (i + 1) });
    s.addText('?', { x: x + 0.3, y: y + 0.3, w: 0.6, h: 0.6, fontSize: 22, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText(q[0], { x: x + 1.1, y: y + 0.25, w: 4.55, h: 0.7, fontSize: 18, bold: true, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(q[1], { x: x + 0.3, y: y + 1.05, w: 5.3, h: 1.1, fontSize: 15, color: C.text2, valign: 'top', margin: 0, isTextBox: true }); });
  s.addNotes('Fire these at the group and have them find the answer on their phones. Fastest correct answer wins.'); }


// 16 ─ Admin
{ const s = slide('CONTENT', 'Wrap-up');
  s.addText('For admins', { placeholder: 'title', align: 'center' });
  phone(s, '25_admin', 0.75, 1.4, 5.35, 'Admin');
  phone(s, '26_reports', 3.6, 1.4, 5.35, 'Reports');
  steps(s, [
    ['Admin menu with your PIN', 'Add or edit items and kits, the crew roster, and check-off assignments.'],
    ['Costs are admin only', 'Crews never see prices. Admins see cost in the builder, History and Restock.'],
    ['Reports', 'Consumables vs. equipment, by incident or date range. Lumber by whole board or length used.'],
    ['Full data in Google Sheets', 'Download the Sheet any time for a full backup.'] ], 6.9, 1.55, 5.9, 1.2);
  s.addNotes('Crews can skip this slide. PINs are set in the Admins tab of the Sheet.'); }

// 17 ─ Close
{ const s = slide('DARK', 'Wrap-up');
  s.addText('Questions?', { placeholder: 'title' });
  s.addText('Hands-on: sign in, log a training item, issue and check in a kit, and build a 100" T-shore.', { placeholder: 'body' });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.2, y: 1.6, w: 3.4, h: 4.1, rectRadius: 0.15, fill: { color: C.background1 }, objectName: 'QR card' });
  s.addText('PRACTICE SANDBOX', { x: 9.3, y: 1.62, w: 3.2, h: 0.32, fontSize: 13, bold: true, color: C.accent1, align: 'center', margin: 0, isTextBox: true });
  s.addImage({ path: path.join(__dirname, 'qr_sandbox.png'), x: 9.6, y: 1.95, w: 2.6, h: 2.6, altText: 'QR code for the USAR 301 practice sandbox', objectName: 'QR code close sandbox' });
  s.addText('usar301-sfr.github.io/usar301/?sandbox=1', { x: 9.3, y: 4.8, w: 3.2, h: 0.6, fontSize: 14, bold: true, color: C.text1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
  s.addImage({ path: path.join(__dirname, 'patch.png'), x: 0.7, y: 0.6, w: 1.45, h: 1.6, altText: 'Special Operations patch', objectName: 'patch close' });
  s.addNotes('Hands-on drill: everyone scans the Sandbox code. It is the same app with practice data that stays on each phone, so nothing reaches the real inventory or the Sheet. Admin screens in the Sandbox: sign in as Chris Savage, PIN 0000.'); }

(async () => { await pres.writeFile({ fileName: path.join(__dirname, 'USAR301_App_Training.pptx') }); await applyTheme(path.join(__dirname, 'USAR301_App_Training.pptx'), THEME); console.log('ok'); })();
