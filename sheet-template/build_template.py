"""Build the Fleet Royale Google Sheet template (an .xlsx you import into Google Sheets).

usage: python build_template.py [output.xlsx] [log rows, default 500]

Tabs
  Read me        how to run the event (not published)
  Fleets         fleet names, admirals, crews, ammo          PUBLISH
  Bounties       the task list and each fleet's claims        PUBLISH
  Battle Report  every shot with its result                   PUBLISH
  Fire Log       where the admin enters shots (does the maths)   PRIVATE
  Fleet 1..3     each fleet's secret ship layout                 PRIVATE
"""
import sys
from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

OUT = sys.argv[1] if len(sys.argv) > 1 else "fleet-royale-sheet-template.xlsx"
FLEETS = 3
SHIPS = [("Pirate ship", 5), ("Charter ship", 4), ("Sloop", 3), ("Skiff", 3), ("Raft", 2)]
LOG_ROWS = int(sys.argv[2]) if len(sys.argv) > 2 else 500   # shots the Fire Log and Battle Report have room for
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
    """CHOOSE(target, 'Fleet 1'!X, 'Fleet 2'!X, ...) so formulas reach the right layout."""
    return ",".join(f"'Fleet {i}'!{template}" for i in range(1, FLEETS + 1))


wb = Workbook()

# ---------------------------------------------------------------- Read me
ws = wb.active
ws.title = "Read me"
# (text, style): style is "title", "warn", "head" or "" for body text.
readme = [
    ("LoanSharks Fleet Royale: event host guide", "title"),
    ("This guide stays in your private sheet. Nothing on this tab is ever published.", ""),
    ("", ""),
    ("KEEP THE LAYOUTS SECRET", "head"),
    ("This spreadsheet holds every fleet's secret layout. Never share it with 'Anyone with the link', and never publish the whole document.", "warn"),
    ("Green tabs are published. Red tabs stay private.", ""),
    ("", ""),
    ("1. FLEETS", "head"),
    ("Fleets tab: type each fleet's name, its Admiral, and its crew (comma-separated). Ammo earned, shots fired and ammo left fill in automatically.", ""),
    ("", ""),
    ("2. TASK LIST (BOUNTIES)", "head"),
    ("Bounties tab: one row per task. To run a different event, paste in a different list.", ""),
    ("   Task: the name shown on the site.  Category: groups tasks on the Bounty Board (Raids, Bosses...).  Details: one line on what counts.", ""),
    ("   Shots: ammo paid each time the task is claimed.  Limit: how many times each fleet can claim it.", ""),
    ("   Icon: the OSRS Wiki image name without .png (for example Twisted bow). A full image URL also works.", ""),
    ("The sample list pays exactly 100 shots per fleet. The total at the bottom of this tab (Shots x Limit) helps you balance a new list.", ""),
    ("", ""),
    ("3. LAYOUTS", "head"),
    ("Each Admiral privately sends you their layout. On their fleet's tab (Fleet 1, 2, 3), enter each ship's bow square (its first square, such as C4) and heading (Across or Down).", ""),
    ("Every ship's Check must say OK: it flags overlaps, ships off the grid and bad squares. The grid on the right previews the layout so you can confirm it with the Admiral.", ""),
    ("Shots at a fleet are refused until its tab says Fleet ready.", ""),
    ("", ""),
    ("4. PUBLISH THE THREE GREEN TABS", "head"),
    ("File > Share > Publish to web > Published content and settings: untick Entire document, tick only Fleets, Bounties and Battle Report.", ""),
    ("Tick 'Automatically republish when changes are made'.", ""),
    ("Under Link, pick each of the three tabs in turn with 'Web page' selected, and copy each link.", ""),
    ("", ""),
    ("5. CONNECT THE WEBSITE", "head"),
    ("In the website repo, open js/config.js and paste the three links into sheets: fleets, bounties and report.", ""),
    ("In the same file, fill in the event details (dates, buy-in, prizes, submission and firing-order rules) and, if you like, the fleet colours.", ""),
    ("Until the links are filled in, the site shows a sample battle. Add ?demo=final to the site address to preview a finished war with a winner.", ""),
    ("Put it online: publish the repo from GitHub Desktop (public), then on GitHub go to Settings > Pages > Deploy from a branch > main, / (root).", ""),
    ("GitHub Pages can take up to 10 minutes to show code changes (Ctrl+F5 forces a refresh). Sheet changes show within a minute.", ""),
    ("", ""),
    ("DURING THE EVENT", "head"),
    ("Claims: on the Bounties tab, add 1 in a fleet's column each time that fleet completes the task. A count over the Limit turns red.", ""),
    ("Shots: on the Fire Log tab, fill one row per shot, in the order they're fired: Time, Firing fleet, Target fleet, Square (A1 to J10).", ""),
    ("   Check flags mistakes: no ammo, firing on its own fleet, a sunk fleet firing or being fired on, a target whose layout has errors, or a bad square.", ""),
    ("   It also enforces alternating targets: a fleet can't fire at the same enemy twice in a row while another enemy is still afloat.", ""),
    ("   A flagged row stays off the website until you fix it.", ""),
    ("   Result (HIT, MISS or REPEAT), Sunk ship and Sunk squares fill in automatically. The Battle Report copies only those safe columns.", ""),
    ("A repeat shot at the same square spends the ammo and does nothing. When a ship sinks, its squares are revealed. The last fleet afloat wins.", ""),
    ("", ""),
    ("CHANGING THE SHIPS OR ADDING A FLEET", "head"),
    ("The site reads ship names, lengths and pictures from js/config.js. They must match the Fleet tabs.", ""),
    ("To change the ships or the number of fleets, edit SHIPS or FLEETS at the top of sheet-template/build_template.py and run it (needs: pip install openpyxl) to make a fresh template.", ""),
]
styles = {"title": Font(bold=True, size=14), "warn": Font(bold=True, color="7A1F1F"), "head": Font(bold=True, color=NAVY), "": Font()}
for r, (text, style) in enumerate(readme, 1):
    ws.cell(r, 1, text).font = styles[style]
ws.cell(len(readme) + 2, 1, "Ammo on offer per fleet (sum of Shots x Limit):").font = Font(bold=True)
ws.cell(len(readme) + 2, 2, f"=SUMPRODUCT(Bounties!$D$2:$D${TASK_ROWS},Bounties!$E$2:$E${TASK_ROWS})").font = Font(bold=True)
widths(ws, {"A": 150, "B": 10})

# ---------------------------------------------------------------- Fleets (published)
ws = wb.create_sheet("Fleets")
header(ws, 1, ["Fleet", "Admiral", "Crew", "Ammo earned", "Shots fired", "Ammo left"])
fleet_cols = [chr(ord("G") + i) for i in range(FLEETS)]   # fleet claim columns on Bounties
for i in range(FLEETS):
    r = 2 + i
    ws.cell(r, 1, f"Fleet {chr(65 + i)}")
    ws.cell(r, 2, "")
    ws.cell(r, 3, "")
    col = fleet_cols[i]
    ws.cell(r, 4, f"=SUMPRODUCT(Bounties!$D$2:$D${TASK_ROWS},Bounties!{col}$2:{col}${TASK_ROWS})")
    ws.cell(r, 5, f"=SUMPRODUCT(('Fire Log'!$C$2:$C${LOG_ROWS + 1}=A{r})*('Fire Log'!$G$2:$G${LOG_ROWS + 1}<>\"CHECK\")*('Fire Log'!$G$2:$G${LOG_ROWS + 1}<>\"\"))")
    ws.cell(r, 6, f"=D{r}-E{r}")
    for c in range(1, 7):
        ws.cell(r, c).border = box
        ws.cell(r, c).alignment = wrap
widths(ws, {"A": 24, "B": 18, "C": 60, "D": 13, "E": 12, "F": 11})
ws.freeze_panes = "A2"

# ---------------------------------------------------------------- Bounties (published)
ws = wb.create_sheet("Bounties")
header(ws, 1, ["Task", "Category", "Details", "Shots", "Limit", "Icon"] + [f"=Fleets!A{2 + i}" for i in range(FLEETS)])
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

# ---------------------------------------------------------------- Fleet layouts (private)
for f in range(1, FLEETS + 1):
    ws = wb.create_sheet(f"Fleet {f}")
    ws["A1"] = f"Fleet {f} layout: PRIVATE. Never publish this tab."
    ws["A1"].font = Font(bold=True, size=13, color="7A1F1F")
    ws["A2"] = "Fleet:"
    ws["B2"] = f"=Fleets!A{1 + f}"
    ws["B2"].font = Font(bold=True)
    ws["A3"] = "Bow = the ship's first square. Across runs to the right (B3, C3, D3...), Down runs downward (B3, B4, B5...)."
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
    ws.cell(status_row, 1, f'=IF(COUNTIF(J{SHIP_TOP}:J{SHIP_END},"OK")={len(SHIPS)},"Fleet ready","Fix the ships above")').font = Font(bold=True, size=12)
    heading = DataValidation(type="list", formula1='"Across,Down"', allow_blank=True)
    ws.add_data_validation(heading)
    heading.add(f"D{SHIP_TOP}:D{SHIP_END}")
    # Grid preview: columns M..V are A..J, rows 5..14 are 1..10.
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
ws = wb.create_sheet("Fire Log")
labels = ["#", "Time", "Firing fleet", "Target fleet", "Square", "Check", "Result", "Sunk ship", "Sunk squares",
          "Ship", "Ship row", "Square (clean)", "Target #", "Valid square", "Times fired here", "Ship length", "Sinks",
          "Last shot row", "Last target", "Other targets afloat"]
header(ws, 1, labels)
for c in range(10, len(labels) + 1):
    ws.cell(1, c).fill = PatternFill("solid", fgColor="667788")
layouts = per_fleet(f"$E${SHIP_TOP}:$I${SHIP_END}")
names = per_fleet(f"$A${SHIP_TOP}:$A${SHIP_END}")
lengths = per_fleet(f"$B${SHIP_TOP}:$B${SHIP_END}")
rows_const = "{" + ";".join(str(i + 1) for i in range(len(SHIPS))) + "}"
fleet_names = f"Fleets!$A$2:$A${1 + FLEETS}"
# Each Fleet tab's "Fleet ready" status cell: shots only resolve against a valid layout.
ready = per_fleet(f"$A${SHIP_END + 2}")
for r in range(2, LOG_ROWS + 2):
    f = {
        "A": f'=IF(E{r}="","",ROW()-1)',
        "L": f'=IF(E{r}="","",UPPER(SUBSTITUTE(E{r}," ","")))',
        "M": f'=IF(D{r}="",0,IFERROR(MATCH(D{r},{fleet_names},0),0))',
        "N": f'=IF(L{r}="",FALSE,{square_ok(f"L{r}")})',
        # Earlier shots at this square of this fleet (rows still marked CHECK don't count), plus this one.
        "O": f'=IF(L{r}="",0,SUMPRODUCT((D$1:D{r - 1}=D{r})*(L$1:L{r - 1}=L{r})*(G$1:G{r - 1}<>"CHECK"))+1)',
        "K": f'=IF(OR(M{r}=0,NOT(N{r})),0,SUMPRODUCT((CHOOSE(M{r},{layouts})=L{r})*{rows_const}))',
        "J": f'=IF(K{r}=0,"",INDEX(CHOOSE(M{r},{names}),K{r}))',
        "P": f'=IF(K{r}=0,0,INDEX(CHOOSE(M{r},{lengths}),K{r}))',
        # Anything Check flags stays CHECK (and off the Battle Report) until the row is fixed.
        "G": f'=IF(E{r}="","",IF(F{r}<>"OK","CHECK",IF(O{r}>1,"REPEAT",IF(K{r}>0,"HIT","MISS"))))',
        "H": f'=IF(G{r}<>"HIT","",IF(COUNTIFS(D$2:D{r},D{r},J$2:J{r},J{r},G$2:G{r},"HIT")=P{r},J{r},""))',
        "Q": f'=IF(H{r}="",0,1)',
        # Alternate targets: the firing fleet's previous logged shot (CHECK rows don't count) and where it went.
        "R": f'=IF(C{r}="",0,SUMPRODUCT(MAX((C$1:C{r - 1}=C{r})*(G$1:G{r - 1}<>"CHECK")*(G$1:G{r - 1}<>"")*ROW(C$1:C{r - 1}))))',
        "S": f'=IF(R{r}=0,"",INDEX(D$1:D{r - 1},R{r}))',
        # Enemies other than this target that are still afloat: while there are any, the target must change.
        "T": "=" + "+".join(
            f'(Fleets!$A${1 + i}<>"")*(Fleets!$A${1 + i}<>C{r})*(Fleets!$A${1 + i}<>D{r})'
            f'*(SUMIFS(Q$1:Q{r - 1},D$1:D{r - 1},Fleets!$A${1 + i})<{len(SHIPS)})' for i in range(1, FLEETS + 1)),
        "I": (f'=IF(H{r}="","",TRIM(' + '&" "&'.join(f"INDEX(CHOOSE(M{r},{layouts}),K{r},{k})" for k in range(1, 6)) + '))'),
        "F": (f'=IF(E{r}="","",IF(C{r}="","Pick the firing fleet",IF(M{r}=0,"Pick the target fleet",'
              f'IF(CHOOSE(M{r},{ready})<>"Fleet ready","Target fleet\'s layout has errors",'
              f'IF(C{r}=D{r},"A fleet can\'t fire on itself",IF(NOT(N{r}),"Square must be A1 to J10",'
              f'IF(SUMIFS(Q$1:Q{r - 1},D$1:D{r - 1},D{r})>={len(SHIPS)},"Target fleet is already sunk",'
              f'IF(SUMIFS(Q$1:Q{r - 1},D$1:D{r - 1},C{r})>={len(SHIPS)},"Firing fleet is sunk",'
              f'IF(AND(S{r}=D{r},T{r}>0),"Alternate targets: last shot was at "&S{r},'
              f'IF(SUMPRODUCT((C$1:C{r - 1}=C{r})*(G$1:G{r - 1}<>"CHECK"))+1>IFERROR(INDEX(Fleets!$D$2:$D${1 + FLEETS},MATCH(C{r},{fleet_names},0)),0),"Out of ammo","OK"))))))))))'),
    }
    for col, formula in f.items():
        ws[f"{col}{r}"] = formula
    ws[f"B{r}"].number_format = "mmm d, h:mm am/pm"
fleet_list = DataValidation(type="list", formula1=f"={fleet_names}", allow_blank=True)
ws.add_data_validation(fleet_list)
fleet_list.add(f"C2:D{LOG_ROWS + 1}")
ws.conditional_formatting.add(f"F2:F{LOG_ROWS + 1}", FormulaRule(formula=['AND(F2<>"",F2<>"OK")'], fill=warn_fill, font=Font(color="FFFFFF", bold=True)))
widths(ws, {"A": 5, "B": 17, "C": 20, "D": 20, "E": 8, "F": 34, "G": 9, "H": 14, "I": 22,
            **{c: 11 for c in "JKLMNOPQRST"}})
for c in "JKLMNOPQRST":
    ws.column_dimensions[c].outlineLevel = 1
ws.freeze_panes = "A2"

# ---------------------------------------------------------------- Battle Report (published, safe columns only)
ws = wb.create_sheet("Battle Report")
header(ws, 1, ["#", "Time", "Firing fleet", "Target fleet", "Square", "Result", "Sunk ship", "Sunk squares"])
source = {"A": "A", "B": "B", "C": "C", "D": "D", "E": "L", "F": "G", "G": "H", "H": "I"}
for r in range(2, LOG_ROWS + 2):
    for col, src in source.items():
        ws[f"{col}{r}"] = f"=IF('Fire Log'!$E{r}=\"\",\"\",'Fire Log'!{src}{r})"
    ws[f"B{r}"].number_format = "mmm d, h:mm am/pm"
widths(ws, {"A": 5, "B": 17, "C": 20, "D": 20, "E": 8, "F": 9, "G": 14, "H": 22})
ws.freeze_panes = "A2"

order = ["Read me", "Fleets", "Bounties", "Battle Report", "Fire Log"] + [f"Fleet {i}" for i in range(1, FLEETS + 1)]
wb._sheets = [wb[name] for name in order]

# Tab colours: green = publish, red = private.
for name in ("Fleets", "Bounties", "Battle Report"):
    wb[name].sheet_properties.tabColor = "2E7D32"
for name in ["Fire Log"] + [f"Fleet {i}" for i in range(1, FLEETS + 1)]:
    wb[name].sheet_properties.tabColor = "B71C1C"

wb.save(OUT)
print("saved", OUT, "ammo per fleet:", sum(t[3] * t[4] for t in TASKS))
