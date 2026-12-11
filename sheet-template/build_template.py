"""Build the Pirate Hunt Google Sheet template (an .xlsx you import into Google Sheets).

usage: python build_template.py [output.xlsx] [log rows, default 500] [--fleets N] [--tasks tiles.csv]

  --fleets N         fleets named when the sheet is made (default 4). The sheet has room for up to
                     FLEET_SLOTS fleets: the hunt uses every fleet named on the Fleets tab, so add or
                     remove a fleet there at any time before the event starts.
  --tasks tiles.csv  the task list for the Bounties tab, with the columns
                     Task, Category, Details, Shots, Limit, Icon. Without it, the sample list below is used.

Tabs
  Read me        how to run the event (not published)
  Fleets         fleet names, admirals, crews, ammo          PUBLISH
  Bounties       the task list and each fleet's claims        PUBLISH
  Hunt Report    every shot with its result                   PUBLISH
  Fire Log       where the admin enters shots (does the maths)   PRIVATE
  Pirates 1..3   the secret pirate layout each fleet hunts       PRIVATE
  Admirals       each fleet's passphrase for the Admiral's Deck   PRIVATE

Pirate layouts are never stored here: deal them with deal_pirates.py and paste them into your own sheet.
"""
import argparse
import csv
from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

args = argparse.ArgumentParser(description="Build the Pirate Hunt Google Sheet template.")
args.add_argument("out", nargs="?", default="pirate-hunt-sheet-template.xlsx")
args.add_argument("log_rows", nargs="?", type=int, default=500, help="shots the Fire Log and Hunt Report have room for")
args.add_argument("--fleets", type=int, default=4, help="fleets named when the sheet is made")
args.add_argument("--tasks", help="CSV task list: Task, Category, Details, Shots, Limit, Icon")
args = args.parse_args()
OUT = args.out
FLEET_SLOTS = 8         # most fleets the sheet can hold. The hunt uses every fleet named on the Fleets tab.
FLEETS = FLEET_SLOTS    # every formula reaches all the slots
NAMED = max(2, min(args.fleets, FLEET_SLOTS))   # slots that start with a name and a visible Pirates tab
SHIPS = [("Pirate ship", 5), ("Charter ship", 4), ("Sloop", 3), ("Skiff", 3), ("Raft", 2)]
LOG_ROWS = args.log_rows
TASK_ROWS = 300         # tasks the Bounties tab has room for
SHIP_TOP = 5            # first ship row on a Fleet tab
SHIP_END = SHIP_TOP + len(SHIPS) - 1

# Sample task list: 100 shots of ammo on offer per fleet. Replace it for a real event.
TASKS = [
    ("CoX purple", "Raids", "Any unique from Chambers of Xeric.", 3, 3, "Dexterous prayer scroll"),
    ("ToB purple", "Raids", "Any unique from Theatre of Blood.", 4, 2, "Avernic defender hilt"),
    ("ToA purple", "Raids", "Any unique from Tombs of Amascut at 300+ invocation.", 3, 3, "Tumeken's shadow (uncharged)"),
    ("Raid pet", "Raids", "Olmlet, Lil' Zik or Tumeken's guardian.", 5, 1, "Olmlet"),
    ("Raid cosmetic", "Raids", "Any kit or dust from a raid.", 1, 3, "Metamorphic dust"),
    ("Godsword hilt", "God Wars", "Any godsword hilt.", 2, 2, "Armadyl hilt"),
    ("Nex unique", "God Wars", "Torva piece, Zaryte vambraces, Nihil horn or Ancient hilt.", 3, 2, "Torva full helm (damaged)"),
    ("DT2 unique", "Desert Treasure II", "Any vestige or Virtus piece.", 2, 3, "Magus vestige"),
    ("Chromium ingot", "Desert Treasure II", "From any Desert Treasure II boss.", 1, 1, "Chromium ingot"),
    ("Zulrah unique", "Bosses", "Tanzanite fang, Magic fang, Serpentine visage or Onyx.", 1, 3, "Tanzanite fang"),
    ("Vorkath visage", "Bosses", "Draconic or skeletal visage.", 2, 1, "Draconic visage"),
    ("Hydra unique", "Bosses", "Hydra's claw, leather, tail or a ring piece.", 2, 2, "Hydra's claw"),
    ("Cerberus crystal", "Bosses", "Primordial, pegasian or eternal crystal.", 1, 2, "Primordial crystal"),
    ("Corp sigil", "Bosses", "Spectral, arcane or elysian sigil.", 5, 1, "Elysian sigil"),
    ("Nightmare unique", "Bosses", "Any unique from The Nightmare or Phosani's Nightmare.", 3, 1, "Nightmare staff"),
    ("Venator shard", "Bosses", "From the Phantom Muspah.", 2, 1, "Venator shard"),
    ("Yama unique", "Bosses", "Any Oathplate piece or the Soulflame horn.", 2, 2, "Oathplate helm"),
    ("Colosseum unique", "Bosses", "Echo crystal, Tonalztics of ralos or a Sunfire fanatic piece.", 2, 2, "Echo crystal"),
    ("Enhanced seed", "Bosses", "Enhanced crystal weapon seed from the Gauntlet.", 3, 1, "Enhanced crystal weapon seed"),
    ("Barrows item", "Bosses", "Any Barrows equipment piece.", 1, 3, "Dharok's helm"),
    ("Zenyte shard", "Bosses", "From demonic gorillas.", 1, 1, "Zenyte shard"),
    ("Infernal cape", "Milestones", "Complete the Inferno.", 5, 1, "Infernal cape"),
    ("Boss pet", "Milestones", "Any non-raid boss pet.", 3, 2, "Snakeling"),
    ("Master clue", "Milestones", "Complete a master clue scroll.", 1, 2, "Clue scroll (master)"),
]
if args.tasks:
    with open(args.tasks, newline="", encoding="utf-8-sig") as f:
        TASKS = [(r["Task"].strip(), r["Category"].strip(), r["Details"].strip(), int(r["Shots"]), int(r["Limit"]), r["Icon"].strip())
                 for r in csv.DictReader(f) if r.get("Task", "").strip()]
AMMO = sum(t[3] * t[4] for t in TASKS)

NAVY, SAND, GOLD = "1F3B57", "F4E7C5", "C8A24A"
head_font = Font(bold=True, color="FFFFFF")
head_fill = PatternFill("solid", fgColor=NAVY)
warn_fill = PatternFill("solid", fgColor="7A1F1F")
note_fill = PatternFill("solid", fgColor=SAND)
thin = Side(style="thin", color="8899AA")
box = Border(left=thin, right=thin, top=thin, bottom=thin)
wrap = Alignment(wrap_text=True, vertical="top")


def header(ws, row, labels, fill=head_fill):
    for c, label in enumerate(labels, 1):
        cell = ws.cell(row, c, label)
        cell.font, cell.fill, cell.border = head_font, fill, box
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)


def widths(ws, values):
    for col, w in values.items():
        ws.column_dimensions[col].width = w


def square_ok(ref):
    """TRUE when ref (already upper-cased, no spaces) is a square from A1 to J10."""
    return (f'IFERROR(AND(LEN({ref})>=2,LEN({ref})<=3,CODE(LEFT({ref},1))>=65,CODE(LEFT({ref},1))<=74,'
            f'VALUE(MID({ref},2,2))>=1,VALUE(MID({ref},2,2))<=10,VALUE(MID({ref},2,2))=INT(VALUE(MID({ref},2,2)))),FALSE)')


def per_fleet(template):
    """CHOOSE(fleet, 'Pirates 1'!X, 'Pirates 2'!X, ...) so formulas reach that fleet's pirate layout."""
    return ",".join(f"'Pirates {i}'!{template}" for i in range(1, FLEETS + 1))


wb = Workbook()

# ---------------------------------------------------------------- Read me
ws = wb.active
ws.title = "Read me"
# (text, style): style is "title", "warn", "head" or "" for body text.
readme = [
    ("LoanSharks Pirate Hunt: event host guide", "title"),
    ("This guide stays in your private sheet. Nothing on this tab is ever published.", ""),
    ("", ""),
    ("HOW THE HUNT WORKS", "head"),
    ("Every fleet (team) hunts its own pirate fleet. You, the host, hide a different pirate layout for each fleet, so only you know where the pirates are.", ""),
    ("Fleets earn ammo from bounties and fire at their own pirate chart. The first fleet to sink all of its pirate ships wins.", ""),
    ("", ""),
    ("KEEP THE PIRATE LAYOUTS SECRET", "head"),
    ("This spreadsheet holds every pirate layout. Never share it with 'Anyone with the link', and never publish the whole document.", "warn"),
    ("Green tabs are published. Red tabs stay private.", ""),
    ("", ""),
    ("1. FLEETS", "head"),
    ("Fleets tab: type each fleet's name, its Admiral, and its crew (comma-separated). Ammo, shots fired and pirate ships sunk fill in automatically.", ""),
    (f"The hunt uses every fleet named on the Fleets tab, up to {FLEET_SLOTS}. To add a fleet, type its name in the next empty row, then show its Pirates tab", ""),
    ("   (View > Hidden sheets), deal its layout and give it a passphrase. To drop a fleet, clear its row before the event starts.", ""),
    ("", ""),
    ("2. TASK LIST (BOUNTIES)", "head"),
    ("Bounties tab: one row per task. To run a different event, paste in a different list.", ""),
    ("   Task: the name shown on the site.  Category: groups tasks on the Bounty Board (Raids, Bosses...).  Details: one line on what counts.", ""),
    ("   Shots: ammo paid each time the task is claimed.  Limit: how many times each fleet can claim it.", ""),
    ("   Icon: the OSRS Wiki image name without .png (for example Twisted bow). A full image URL also works.", ""),
    (f"This list offers {AMMO} shots per fleet if a fleet claims every bounty to its limit. The total at the bottom of this tab (Shots x Limit) updates as you edit.", ""),
    ("", ""),
    ("3. DEAL THE PIRATE LAYOUTS", "head"),
    ("Run: python sheet-template/deal_pirates.py   It prints a fresh random layout for each fleet. Every run is different and nothing is saved.", ""),
    ("For each fleet, select Bow square on the first ship row of its Pirates tab (C5) and paste that fleet's five lines: bow squares and headings fill in.", ""),
    ("You can also place the pirates by hand: enter each ship's bow square (such as C4) and heading (Across or Down).", ""),
    ("Every ship's Check must say OK: it flags overlaps, ships off the grid and bad squares. The grid on the right previews the layout.", ""),
    ("Shots are refused until that fleet's Pirates tab says Pirates ready. Once the first shot is fired, never change a layout.", ""),
    ("", ""),
    ("4. PUBLISH THE THREE GREEN TABS", "head"),
    ("File > Share > Publish to web > Published content and settings: untick Entire document, tick only Fleets, Bounties and Hunt Report.", ""),
    ("Tick 'Automatically republish when changes are made'.", ""),
    ("Under Link, pick each of the three tabs in turn (Web page or Comma-separated values both work), and copy each link.", ""),
    ("", ""),
    ("5. CONNECT THE WEBSITE", "head"),
    ("In the website repo, open js/config.js and paste the three links into sheets: fleets, bounties and report.", ""),
    ("In the same file, fill in the event details (dates, buy-in, prizes, submission and firing-order rules) and, if you like, the fleet colours.", ""),
    ("Until the links are filled in, the site shows a sample hunt. Add ?demo=final to the site address to preview a finished hunt with a winner.", ""),
    ("Put it online: publish the repo from GitHub Desktop (public), then on GitHub go to Settings > Pages > Deploy from a branch > main, / (root).", ""),
    ("GitHub Pages can take up to 10 minutes to show code changes (Ctrl+F5 forces a refresh). Sheet changes show within a minute.", ""),
    ("", ""),
    ("6. LET ADMIRALS FIRE FROM THE WEBSITE (OPTIONAL)", "head"),
    ("With this set up, each Admiral fires from the site's Admiral's Deck tab using their fleet's passphrase. You only approve bounties; shots log themselves.", ""),
    ("Admirals tab: give every fleet its own passphrase. deal_pirates.py prints a fresh one for each fleet. Send each Admiral theirs privately.", ""),
    ("Extensions > Apps Script: replace everything in Code.gs with sheet-template/fire-endpoint.gs from the website repo, then save.", ""),
    ("Deploy > New deployment > Select type: Web app. Execute as: Me. Who has access: Anyone. Deploy, and allow access when Google asks.", ""),
    ("Copy the Web app URL (it ends in /exec) into fireUrl in js/config.js.", ""),
    ("The script is the only thing that reads the Pirates tabs. It writes each shot to the Fire Log, lets the sheet's formulas decide the result, and sends back only that fleet's own shots.", ""),
    ("It refuses a shot the Check column would flag (no ammo, pirates already sunk, layout errors) and repeat shots at the same square.", ""),
    ("To change an Admiral's passphrase, just edit it on the Admirals tab. If you edit the script, use Deploy > Manage deployments > Edit > New version to keep the same URL.", ""),
    ("", ""),
    ("DURING THE EVENT", "head"),
    ("Claims: on the Bounties tab, add 1 in a fleet's column each time that fleet completes the task. A count over the Limit turns red.", ""),
    ("Shots from the Admiral's Deck appear on the Fire Log by themselves. You can still log a shot by hand:", ""),
    ("Shots: on the Fire Log tab, fill one row per shot, in the order they're fired: Time, Fleet, Square (A1 to J10). The shot goes at that fleet's own pirates.", ""),
    ("   Check flags mistakes: no ammo, a pirate layout with errors, a fleet that has already sunk all its pirates, or a bad square.", ""),
    ("   A flagged row stays off the website until you fix it.", ""),
    ("   Result (HIT, MISS or REPEAT), Sunk ship, Sunk squares and Heat fill in automatically. The Hunt Report copies only those safe columns.", ""),
    ("   Heat (Hot, Warm or Cold) is on misses only: squares to the nearest pirate ship still afloat, diagonals counting as 1. 1 = Hot, 2 = Warm, 3 or more = Cold.", ""),
    ("A repeat shot at the same square spends the ammo and does nothing. When a pirate ship sinks, its squares are revealed on that fleet's chart.", ""),
    ("The first fleet whose shot sinks its last pirate ship wins. The site ranks the rest by ships sunk, then hits, then fewest shots.", ""),
    ("", ""),
    ("CHANGING THE SHIPS OR ADDING A FLEET", "head"),
    ("The site reads ship names, lengths and pictures from js/config.js. They must match the Pirates tabs and deal_pirates.py.", ""),
    ("Fleets: see step 1. The sheet holds up to 8; for more, raise FLEET_SLOTS in sheet-template/build_template.py and add colours in js/config.js.", ""),
    ("To change the ships, edit SHIPS at the top of sheet-template/build_template.py and run it (needs: pip install openpyxl) to make a fresh template.", ""),
]
styles = {"title": Font(bold=True, size=14), "warn": Font(bold=True, color="7A1F1F"), "head": Font(bold=True, color=NAVY), "": Font()}
for r, (text, style) in enumerate(readme, 1):
    ws.cell(r, 1, text).font = styles[style]
ws.cell(len(readme) + 2, 1, "Ammo on offer per fleet (sum of Shots x Limit):").font = Font(bold=True)
ws.cell(len(readme) + 2, 2, f"=SUMPRODUCT(Bounties!$D$2:$D${TASK_ROWS},Bounties!$E$2:$E${TASK_ROWS})").font = Font(bold=True)
widths(ws, {"A": 150, "B": 10})

# ---------------------------------------------------------------- Fleets (published)
ws = wb.create_sheet("Fleets")
header(ws, 1, ["Fleet", "Admiral", "Crew", "Ammo earned", "Shots fired", "Ammo left", "Pirate ships sunk"])
fleet_cols = [chr(ord("G") + i) for i in range(FLEETS)]   # fleet claim columns on Bounties
log = lambda col: f"'Fire Log'!${col}$2:${col}${LOG_ROWS + 1}"
for i in range(FLEETS):
    r = 2 + i
    ws.cell(r, 1, f"Fleet {chr(65 + i)}" if i < NAMED else None)   # an empty row is a free slot
    ws.cell(r, 2, "")
    ws.cell(r, 3, "")
    col = fleet_cols[i]
    ws.cell(r, 4, f'=IF(A{r}="","",SUMPRODUCT(Bounties!$D$2:$D${TASK_ROWS},Bounties!{col}$2:{col}${TASK_ROWS}))')
    ws.cell(r, 5, f'=IF(A{r}="","",SUMPRODUCT(({log("C")}=A{r})*({log("F")}<>"CHECK")*({log("F")}<>"")))')
    ws.cell(r, 6, f'=IF(A{r}="","",D{r}-E{r})')
    ws.cell(r, 7, f'=IF(A{r}="","",SUMIFS({log("P")},{log("C")},A{r}))')
    for c in range(1, 8):
        ws.cell(r, c).border = box
        ws.cell(r, c).alignment = wrap
widths(ws, {"A": 24, "B": 18, "C": 60, "D": 13, "E": 12, "F": 11, "G": 12})
ws.freeze_panes = "A2"

# ---------------------------------------------------------------- Bounties (published)
ws = wb.create_sheet("Bounties")
header(ws, 1, ["Task", "Category", "Details", "Shots", "Limit", "Icon"] + [f'=IF(Fleets!A{2 + i}="","",Fleets!A{2 + i})' for i in range(FLEETS)])
for r, task in enumerate(TASKS, 2):
    for c, value in enumerate(task, 1):
        ws.cell(r, c, value)
for r in range(2, TASK_ROWS + 1):
    for c in range(1, 7 + FLEETS):
        ws.cell(r, c).border = box
over = f"AND(ISNUMBER(G2),G2>$E2)"
ws.conditional_formatting.add(f"G2:{fleet_cols[-1]}{TASK_ROWS}", FormulaRule(formula=[over], fill=warn_fill, font=Font(color="FFFFFF", bold=True)))
widths(ws, {"A": 22, "B": 18, "C": 56, "D": 7, "E": 7, "F": 30, **{c: 16 for c in fleet_cols}})
ws.freeze_panes = "A2"


# ---------------------------------------------------------------- Pirate layouts (private, one per fleet)
for f in range(1, FLEETS + 1):
    ws = wb.create_sheet(f"Pirates {f}")
    ws["A1"] = f"Pirates {f}: the pirate fleet that fleet {f} hunts. PRIVATE. Never publish this tab."
    ws["A1"].font = Font(bold=True, size=13, color="7A1F1F")
    ws["A2"] = "Hunted by:"
    ws["B2"] = f'=IF(Fleets!A{1 + f}="","(no fleet in this slot)",Fleets!A{1 + f})'
    ws["B2"].font = Font(bold=True)
    ws["A3"] = ("Paste a layout from deal_pirates.py into C5, or place ships by hand. Bow = the ship's first square. "
                "Across runs to the right (B3, C3, D3...), Down runs downward (B3, B4, B5...).")
    ws["A3"].font = Font(italic=True)
    header(ws, 4, ["Ship", "Length", "Bow square", "Heading", "Square 1", "Square 2", "Square 3", "Square 4", "Square 5", "Check"])
    ws.cell(4, 11, "Bow (clean)").font = Font(color="999999")
    for i, (name, length) in enumerate(SHIPS):
        r = SHIP_TOP + i
        ws.cell(r, 1, name).font = Font(bold=True)
        ws.cell(r, 2, length)
        ws.cell(r, 11, f'=UPPER(SUBSTITUTE(C{r}," ",""))').font = Font(color="999999")
        letter, number = f"LEFT($K{r},1)", f"VALUE(MID($K{r},2,2))"
        for k in range(5):
            ws.cell(r, 5 + k, f'=IFERROR(IF(OR($K{r}="",$D{r}="",{k}>=$B{r}),"",IF(UPPER(LEFT($D{r},1))="A",'
                              f'CHAR(CODE({letter})+{k})&{number},{letter}&({number}+{k}))),"")')
        off_grid = f'IF(UPPER(LEFT(D{r},1))="A",CODE(LEFT(K{r},1))+B{r}-1>74,VALUE(MID(K{r},2,2))+B{r}-1>10)'
        overlap = f'SUMPRODUCT(COUNTIF($E${SHIP_TOP}:$I${SHIP_END},E{r}:I{r})*(E{r}:I{r}<>""))>B{r}'
        ws.cell(r, 10, f'=IF(K{r}="","Not placed",IF(D{r}="","Pick a heading",IF(NOT({square_ok(f"K{r}")}),"Bow must be A1 to J10",'
                       f'IF({off_grid},"Runs off the grid",IF({overlap},"Overlaps another ship","OK")))))')
        for c in range(1, 11):
            ws.cell(r, c).border = box
    status_row = SHIP_END + 2
    ws.cell(status_row, 1, f'=IF(COUNTIF(J{SHIP_TOP}:J{SHIP_END},"OK")={len(SHIPS)},"Pirates ready","Fix the ships above")').font = Font(bold=True, size=12)
    heading = DataValidation(type="list", formula1='"Across,Down"', allow_blank=True)
    ws.add_data_validation(heading)
    heading.add(f"D{SHIP_TOP}:D{SHIP_END}")
    # Grid preview: columns N..W are A..J, rows 5..14 are 1..10.
    ws.cell(4, 13, "Preview").font = Font(bold=True)
    for k in range(10):
        ws.cell(4, 14 + k, chr(65 + k)).font = Font(bold=True)
        ws.cell(5 + k, 13, k + 1).font = Font(bold=True)
    rows_const = "{" + ";".join(str(i + 1) for i in range(len(SHIPS))) + "}"
    for k in range(10):
        for j in range(10):
            col = 14 + j
            cl = ws.cell(4, col).column_letter
            match = f'SUMPRODUCT(($E${SHIP_TOP}:$I${SHIP_END}={cl}$4&$M{5 + k})*{rows_const})'
            cell = ws.cell(5 + k, col, f'=IF({match}=0,"",UPPER(LEFT(INDEX($A${SHIP_TOP}:$A${SHIP_END},{match}),2)))')
            cell.alignment = Alignment(horizontal="center")
            cell.border = box
    ws.conditional_formatting.add("N5:W14", FormulaRule(formula=['N5<>""'], fill=PatternFill("solid", fgColor=GOLD), font=Font(bold=True)))
    widths(ws, {"A": 16, "B": 8, "C": 11, "D": 10, **{c: 9 for c in "EFGHI"}, "J": 22, "K": 11, "L": 3, "M": 8,
                **{chr(78 + j): 4.5 for j in range(10)}})

# ---------------------------------------------------------------- Fire Log (private)
# Every shot goes at the firing fleet's own pirates, so the fleet picks the layout.
ws = wb.create_sheet("Fire Log")
labels = ["#", "Time", "Fleet", "Square", "Check", "Result", "Sunk ship", "Sunk squares",
          "Ship", "Ship row", "Square (clean)", "Fleet #", "Valid square", "Times fired here", "Ship length", "Sinks",
          "Heat"] + [f"Squares to ship {k}" for k in range(1, len(SHIPS) + 1)]
header(ws, 1, labels)
HEAT_COL = 17           # Q: Hot, Warm or Cold on a miss. R onwards: squares from the shot to each pirate ship still afloat
step_cols = [chr(ord("R") + k) for k in range(len(SHIPS))]
for c in range(9, len(labels) + 1):
    if c != HEAT_COL:
        ws.cell(1, c).fill = PatternFill("solid", fgColor="667788")
layouts = per_fleet(f"$E${SHIP_TOP}:$I${SHIP_END}")
names = per_fleet(f"$A${SHIP_TOP}:$A${SHIP_END}")
lengths = per_fleet(f"$B${SHIP_TOP}:$B${SHIP_END}")
rows_const = "{" + ";".join(str(i + 1) for i in range(len(SHIPS))) + "}"
fleet_names = f"Fleets!$A$2:$A${1 + FLEETS}"
# Each Pirates tab's status cell: shots only resolve against a valid layout.
ready = per_fleet(f"$A${SHIP_END + 2}")
for r in range(2, LOG_ROWS + 2):
    f = {
        "A": f'=IF(D{r}="","",ROW()-1)',
        "K": f'=IF(D{r}="","",UPPER(SUBSTITUTE(D{r}," ","")))',
        "L": f'=IF(C{r}="",0,IFERROR(MATCH(C{r},{fleet_names},0),0))',
        "M": f'=IF(K{r}="",FALSE,{square_ok(f"K{r}")})',
        # Earlier shots by this fleet at this square (rows still marked CHECK don't count), plus this one.
        "N": f'=IF(K{r}="",0,SUMPRODUCT((C$1:C{r - 1}=C{r})*(K$1:K{r - 1}=K{r})*(F$1:F{r - 1}<>"CHECK"))+1)',
        "J": f'=IF(OR(L{r}=0,NOT(M{r})),0,SUMPRODUCT((CHOOSE(L{r},{layouts})=K{r})*{rows_const}))',
        "I": f'=IF(J{r}=0,"",INDEX(CHOOSE(L{r},{names}),J{r}))',
        "O": f'=IF(J{r}=0,0,INDEX(CHOOSE(L{r},{lengths}),J{r}))',
        # Anything Check flags stays CHECK (and off the Hunt Report) until the row is fixed.
        "F": f'=IF(D{r}="","",IF(E{r}<>"OK","CHECK",IF(N{r}>1,"REPEAT",IF(J{r}>0,"HIT","MISS"))))',
        "G": f'=IF(F{r}<>"HIT","",IF(COUNTIFS(C$2:C{r},C{r},I$2:I{r},I{r},F$2:F{r},"HIT")=O{r},I{r},""))',
        "P": f'=IF(G{r}="",0,1)',
        # Heat on a miss: squares to the nearest square of a pirate ship still afloat, diagonals counting as 1.
        # 1 = HOT, 2 = WARM, 3 or more = COLD. Only earlier rows decide which ships are sunk, so a heat never changes later.
        "Q": f'=IF(F{r}<>"MISS","",IF(MIN({step_cols[0]}{r}:{step_cols[-1]}{r})<=1,"HOT",IF(MIN({step_cols[0]}{r}:{step_cols[-1]}{r})=2,"WARM","COLD")))',
        "H": (f'=IF(G{r}="","",TRIM(' + '&" "&'.join(f"INDEX(CHOOSE(L{r},{layouts}),J{r},{k})" for k in range(1, 6)) + '))'),
        "E": (f'=IF(D{r}="","",IF(C{r}="","Pick the fleet",IF(L{r}=0,"Pick the fleet",'
              f'IF(CHOOSE(L{r},{ready})<>"Pirates ready","This fleet\'s pirate layout has errors",'
              f'IF(NOT(M{r}),"Square must be A1 to J10",'
              f'IF(SUMIFS(P$1:P{r - 1},C$1:C{r - 1},C{r})>={len(SHIPS)},"Pirates already sunk",'
              f'IF(SUMPRODUCT((C$1:C{r - 1}=C{r})*(F$1:F{r - 1}<>"CHECK"))+1>IFERROR(INDEX(Fleets!$D$2:$D${1 + FLEETS},MATCH(C{r},{fleet_names},0)),0),"Out of ammo","OK")))))))'),
    }
    for k, col in enumerate(step_cols, 1):
        sq = lambda j: f"INDEX(CHOOSE(L{r},{layouts}),{k},{j})"
        steps = ",".join(f'IF({sq(j)}="",99,MAX(ABS(CODE({sq(j)})-CODE(K{r})),ABS(VALUE(MID({sq(j)},2,2))-VALUE(MID(K{r},2,2)))))'
                         for j in range(1, max(n for _, n in SHIPS) + 1))
        sunk = f"COUNTIFS(C$1:C{r - 1},C{r},G$1:G{r - 1},INDEX(CHOOSE(L{r},{names}),{k}))>0"
        f[col] = f'=IF(F{r}<>"MISS","",IF({sunk},99,MIN({steps})))'
    for col, formula in f.items():
        ws[f"{col}{r}"] = formula
    ws[f"B{r}"].number_format = "mmm d, h:mm am/pm"
fleet_list = DataValidation(type="list", formula1=f"={fleet_names}", allow_blank=True)
ws.add_data_validation(fleet_list)
fleet_list.add(f"C2:C{LOG_ROWS + 1}")
ws.conditional_formatting.add(f"E2:E{LOG_ROWS + 1}", FormulaRule(formula=['AND(E2<>"",E2<>"OK")'], fill=warn_fill, font=Font(color="FFFFFF", bold=True)))
widths(ws, {"A": 5, "B": 17, "C": 20, "D": 8, "E": 30, "F": 9, "G": 14, "H": 22,
            **{c: 11 for c in "IJKLMNOP"}, "Q": 8, **{c: 11 for c in step_cols}})
for c in "IJKLMNOP" + "".join(step_cols):
    ws.column_dimensions[c].outlineLevel = 1
ws.freeze_panes = "A2"

# ---------------------------------------------------------------- Hunt Report (published, safe columns only)
ws = wb.create_sheet("Hunt Report")
header(ws, 1, ["#", "Time", "Fleet", "Square", "Result", "Sunk ship", "Sunk squares", "Heat"])
source = {"A": "A", "B": "B", "C": "C", "D": "K", "E": "F", "F": "G", "G": "H", "H": "Q"}
for r in range(2, LOG_ROWS + 2):
    for col, src in source.items():
        ws[f"{col}{r}"] = f"=IF('Fire Log'!$D{r}=\"\",\"\",'Fire Log'!{src}{r})"
    ws[f"B{r}"].number_format = "mmm d, h:mm am/pm"
widths(ws, {"A": 5, "B": 17, "C": 20, "D": 8, "E": 9, "F": 14, "G": 22, "H": 8})
ws.freeze_panes = "A2"

# ---------------------------------------------------------------- Admirals (private)
ws = wb.create_sheet("Admirals")
header(ws, 1, ["Fleet", "Passphrase", "Notes"])
for i in range(FLEETS):
    r = 2 + i
    ws.cell(r, 1, f'=IF(Fleets!A{r}="","",Fleets!A{r})')
    for c in range(1, 4):
        ws.cell(r, c).border = box
ws.cell(FLEETS + 3, 1, "PRIVATE. Each Admiral types their fleet's passphrase on the website's Admiral's Deck to fire. "
        "Use a different passphrase per fleet (deal_pirates.py prints some), and send each one privately.").font = Font(italic=True, color="7A1F1F")
widths(ws, {"A": 24, "B": 36, "C": 40})

order = ["Read me", "Fleets", "Bounties", "Hunt Report", "Fire Log", "Admirals"] + [f"Pirates {i}" for i in range(1, FLEETS + 1)]
wb._sheets = [wb[name] for name in order]

# Tab colours: green = publish, red = private.
for name in ("Fleets", "Bounties", "Hunt Report"):
    wb[name].sheet_properties.tabColor = "2E7D32"
for name in ["Fire Log", "Admirals"] + [f"Pirates {i}" for i in range(1, FLEETS + 1)]:
    wb[name].sheet_properties.tabColor = "B71C1C"
# Pirates tabs for empty fleet slots start hidden; show one when its fleet is added.
for f in range(NAMED + 1, FLEETS + 1):
    wb[f"Pirates {f}"].sheet_state = "hidden"

wb.save(OUT)
print("saved", OUT, "|", NAMED, "fleets named,", FLEET_SLOTS, "slots |", len(TASKS), "bounties | ammo per fleet:", AMMO)
