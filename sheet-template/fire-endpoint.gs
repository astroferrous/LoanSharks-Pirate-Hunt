/**
 * LoanSharks Pirate Hunt: the Admiral's Deck firing endpoint.
 *
 * Lets each fleet's Admiral fire from the website with their fleet's passphrase.
 * It runs inside your private event sheet, so the pirate layouts never leave it:
 * a shot is written to the Fire Log, the sheet's own formulas decide the result,
 * and only that fleet's shots (hit, miss, sunk ships) are sent back.
 *
 * Setup (see the Read me tab for the full steps):
 *   1. In the event sheet: Extensions > Apps Script. Replace everything in Code.gs with this file. Save.
 *   2. Deploy > New deployment > Select type: Web app.
 *      Execute as: Me.   Who has access: Anyone.   Deploy, and allow access when Google asks.
 *   3. Copy the Web app URL (it ends in /exec) into fireUrl in js/config.js.
 * After changing this code, use Deploy > Manage deployments > Edit > Version: New version,
 * so the same URL keeps working.
 */

const TABS = { fleets: 'Fleets', log: 'Fire Log', admirals: 'Admirals' };
const SHIP_COUNT = 5;   // pirate ships per fleet: must match the Pirates tabs
const RESULTS = ['HIT', 'MISS', 'REPEAT'];
// A broken formula displays an error such as #VALUE!, #N/A or #REF!. Never pass one on as a ship name.
const SHEET_ERROR = /^#(NULL!|DIV\/0!|VALUE!|REF!|NAME\?|NUM!|N\/A|ERROR!|SPILL!|CALC!)/i;
function cell(value) {
  const text = String(value == null ? '' : value).trim();
  return SHEET_ERROR.test(text) ? '' : text;
}

function doGet() {
  return reply({ ok: true, service: 'pirate-hunt' });
}

function doPost(e) {
  let request;
  try {
    request = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: 'That request could not be read.' });
  }
  try {
    return reply(handle(request));
  } catch (err) {
    return reply({ ok: false, error: String((err && err.message) || err) });
  }
}

function reply(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function handle(request) {
  if (request.bot && typeof botRequest === 'function') return botRequest(SpreadsheetApp.getActive(), request);   // the Discord submissions bot
  const book = SpreadsheetApp.getActive();
  const fleet = fleetFor(book, request.pass);
  if (!fleet) {
    Utilities.sleep(1500);   // slows down anyone guessing passphrases
    return { ok: false, error: 'That passphrase doesn\'t match any fleet.', signedOut: true };
  }
  if (request.action === 'login') return Object.assign({ ok: true }, state(book, fleet));
  if (request.action === 'fire') return fire(book, fleet, request.square);
  return { ok: false, error: 'Unknown action.' };
}

// Passphrases ignore case and extra spaces. Returns the fleet name, or null.
function fleetFor(book, pass) {
  const clean = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const wanted = clean(pass);
  if (wanted.length < 6) return null;
  const sheet = book.getSheetByName(TABS.admirals);
  if (!sheet) throw Error('The sheet has no Admirals tab.');
  const rows = sheet.getRange(2, 1, Math.max(1, sheet.getLastRow() - 1), 2).getValues();
  const matches = rows.filter(row => row[0] && clean(row[1]) === wanted);
  if (matches.length > 1) throw Error('Two fleets share this passphrase. Ask the host to fix the Admirals tab.');
  return matches.length ? String(matches[0][0]).trim() : null;
}

function fire(book, fleet, square) {
  square = String(square || '').toUpperCase().replace(/\s+/g, '');
  if (!/^[A-J](10|[1-9])$/.test(square)) return { ok: false, error: 'Pick a square from A1 to J10.' };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'The cannons are busy. Try again in a moment.' };
  try {
    const before = state(book, fleet);
    if (before.finished) return Object.assign({ ok: false, error: 'Your pirates are already sunk.' }, before);
    if (before.ammo <= 0) return Object.assign({ ok: false, error: 'No ammo left. Earn more on the Bounty Board.' }, before);
    if (before.shots.some(s => s.square === square)) {
      return Object.assign({ ok: false, error: 'You\'ve already fired at ' + square + '.' }, before);
    }

    const log = book.getSheetByName(TABS.log);
    const squares = log.getRange(2, 4, log.getMaxRows() - 1, 1).getValues();
    let last = squares.length;
    while (last > 0 && String(squares[last - 1][0]).trim() === '') last--;
    const row = last + 2;   // the row after the last logged shot
    if (row > log.getMaxRows() || log.getRange(row, 5).getFormula() === '') {
      return { ok: false, error: 'The Fire Log is full. Ask the host to add more rows.' };
    }

    log.getRange(row, 2, 1, 3).setValues([[new Date(), fleet, square]]);
    SpreadsheetApp.flush();
    const [check, result, sunk, sunkSquares] = log.getRange(row, 5, 1, 4).getDisplayValues()[0].map(cell);
    if (check !== 'OK' || RESULTS.indexOf(result) < 0) {
      log.getRange(row, 2, 1, 3).clearContent();   // the sheet refused it: take it back out
      SpreadsheetApp.flush();
      const problem = check && check !== 'OK' ? check
        : 'a formula on the Fire Log tab shows an error. Ask the host to fix the Fire Log formulas';
      return Object.assign({ ok: false, error: 'The sheet refused that shot: ' + problem + '.' }, state(book, fleet));
    }
    const after = state(book, fleet);
    return Object.assign({ ok: true, shot: { square: square, result: result, sunk: sunk, sunkSquares: sunkSquares } }, after);
  } finally {
    lock.releaseLock();
  }
}

// What an Admiral may see: their fleet's ammo and their own shots. Never a pirate layout.
function state(book, fleet) {
  const fleets = book.getSheetByName(TABS.fleets).getRange('A2:G').getValues();
  const row = fleets.find(r => String(r[0]).trim() === fleet);
  if (!row) throw Error('Fleet ' + fleet + ' is not on the Fleets tab.');
  const log = book.getSheetByName(TABS.log);
  const rows = log.getRange(2, 1, log.getMaxRows() - 1, 11).getDisplayValues();
  const shots = [];
  for (const r of rows) {
    if (String(r[2]).trim() !== fleet || RESULTS.indexOf(r[5]) < 0) continue;
    shots.push({ number: Number(r[0]) || shots.length + 1, time: r[1], square: r[10], result: r[5], sunk: cell(r[6]), sunkSquares: cell(r[7]) });
  }
  const sunk = shots.filter(s => s.sunk).length;
  return {
    fleet: fleet,
    admiral: String(row[1] || '').trim(),
    earned: Number(row[3]) || 0,
    fired: Number(row[4]) || 0,
    ammo: Number(row[5]) || 0,
    shots: shots,
    finished: sunk >= SHIP_COUNT,
  };
}
