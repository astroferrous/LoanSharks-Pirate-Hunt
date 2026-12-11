"""Deal a random pirate layout for every fleet, ready to paste into the event sheet.

usage: python deal_pirates.py [fleets, default 3]

Each fleet gets its own layout, so no two fleets hunt the same pirates.
Nothing is saved: the layouts only appear in this window. For each fleet,
select C5 (Bow square, first ship row) on its Pirates tab and paste that
fleet's five lines. Bow squares and headings fill in, and every Check
should say OK.

It also prints a passphrase per fleet for the Admirals tab, used to fire
from the website's Admiral's Deck. Send each Admiral theirs privately.

SHIPS must match the list at the top of build_template.py and js/config.js.
"""
import random
import sys

SHIPS = [("Pirate ship", 5), ("Charter ship", 4), ("Sloop", 3), ("Skiff", 3), ("Raft", 2)]
SIZE = 10
rng = random.SystemRandom()   # unpredictable: there is no seed to recover a layout from
# Passphrase words: four of them give billions of combinations, so a passphrase can't be guessed.
WORDS = """
    anchor apple arrow ash axe badger bait banana bandit barrel basket beacon beard bell berry
    bilge biscuit blade blaze boar bolt bone boot bottle boulder bow brass bread breeze brick
    bridge bronze broom bubble bucket buckle bugle cabin cactus candle cannon canoe canvas cape
    captain cargo carrot castle cat cave chain chalk cheese cherry chest chisel cider clam claw
    cliff cloak clock cloud clover coal coast cobra coconut coin comet compass copper coral cork
    cotton crab crane crate crow crown crystal cutlass dagger daisy deck desert dew diamond dinghy
    dolphin dove dragon drum dune eagle eel ember emerald falcon feather fern ferret fig fish flag
    flame flask flint flute fog forest fox frog galleon garlic gem ghost giant ginger goat gold
    goose granite grape gull hammer harbor harp hawk helm herb heron hill hook horn horse iron
    island ivory jade jelly jungle kelp kettle key kite knot lamp lantern lark lava lemon lizard
    lobster lock log lotus lute mango map maple marsh mast meadow melon mint mirror mist moon moss
    mule mussel nail net newt nut oak oar ocean olive onion orange otter owl oyster paddle palm
    parrot pearl pebble pepper pine pipe pirate plank plum pony port potion prawn pumpkin quill
    rabbit raft rain raven reef ribbon river robin rock rope ruby rudder rum rune sail salt sand
    scroll seal shark shell shield ship shrimp silver skiff skull sloop snail snake spear spice
    squid star stone storm sugar swan sword tar tide tiger timber toad torch tower trout tulip
    turtle wagon walrus wave whale wheat whistle willow wind wolf wreck yew
""".split()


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


def passphrase():
    return " ".join(rng.choice(WORDS) for _ in range(4))


def main():
    fleets = int(sys.argv[1]) if len(sys.argv) > 1 else 3
    print("Pirate layouts: keep this window private and close it when you're done.\n")
    for f in range(1, fleets + 1):
        print(f"Pirates {f}  (paste into C5 on the 'Pirates {f}' tab)")
        for name, bow, heading in deal():
            print(f"{bow}\t{heading}")
        print(f"Admiral's Deck passphrase for fleet {f} (Admirals tab, B{f + 1}): {passphrase()}")
        print()
    print("Ship order: " + ", ".join(name for name, _ in SHIPS))


if __name__ == "__main__":
    main()
