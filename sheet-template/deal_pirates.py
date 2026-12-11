"""Deal a random pirate layout for every fleet, ready to paste into the event sheet.

usage: python deal_pirates.py [fleets, default 3]

Each fleet gets its own layout, so no two fleets hunt the same pirates.
Nothing is saved: the layouts only appear in this window. For each fleet,
select C5 (Bow square, first ship row) on its Pirates tab and paste that
fleet's five lines. Bow squares and headings fill in, and every Check
should say OK.

SHIPS must match the list at the top of build_template.py and js/config.js.
"""
import random
import sys

SHIPS = [("Pirate ship", 5), ("Charter ship", 4), ("Sloop", 3), ("Skiff", 3), ("Raft", 2)]
SIZE = 10
rng = random.SystemRandom()   # unpredictable: there is no seed to recover a layout from


def square(col, row):
    return chr(65 + col) + str(row + 1)


def deal():
    taken = set()
    layout = []
    for name, length in SHIPS:
        while True:
            heading = rng.choice(["Across", "Down"])
            if heading == "Across":
                col, row = rng.randrange(SIZE - length + 1), rng.randrange(SIZE)
                cells = {(col + k, row) for k in range(length)}
            else:
                col, row = rng.randrange(SIZE), rng.randrange(SIZE - length + 1)
                cells = {(col, row + k) for k in range(length)}
            if not cells & taken:
                taken |= cells
                layout.append((name, square(col, row), heading))
                break
    return layout


def main():
    fleets = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    print("Pirate layouts: keep this window private and close it when you're done.\n")
    for f in range(1, fleets + 1):
        print(f"Pirates {f}  (paste into C5 on the 'Pirates {f}' tab)")
        for name, bow, heading in deal():
            print(f"{bow}\t{heading}")
        print()
    print("Ship order: " + ", ".join(name for name, _ in SHIPS))


if __name__ == "__main__":
    main()
