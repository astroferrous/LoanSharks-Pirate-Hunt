# LoanSharks Fleet Royale

A battleship bingo event site for OSRS clans, built as a reusable template. Fleets complete bounties to earn ammo, then fire on each other's hidden fleets one square at a time. **The last fleet afloat wins.**

Ship layouts never touch the website. They live in private tabs of a Google Sheet, which works out every hit and miss and publishes only the results.

## Pages

| Page | What it shows |
|---|---|
| **War Room** (`index.html`) | Each fleet's *Damage Report*: the incoming fire on its board (hits, misses and wrecked ships), its ammo, its ships, and the latest volleys. A victory banner appears when one fleet is left. |
| **Bounty Board** (`bounties.html`) | The task list, the ammo each task pays, and every fleet's claims. |
| **Battle Log** (`log.html`) | Every shot fired, newest first, filterable by fleet. |
| **Articles of War** (`rules.html`) | Rules, the ship roster, event details and the fleet crews. |

With no sheet connected, the site runs a **sample battle** so you can see it working. Add `?demo=final` to the address to preview a finished war.

## Setting up an event

### 1. Make the Google Sheet

1. Upload `sheet-template/fleet-royale-sheet-template.xlsx` to Google Drive and open it with Google Sheets. Then use **File > Save as Google Sheets**.
2. **Never** share the spreadsheet with "Anyone with the link". It holds every fleet's secret layout.

| Tab | Who sees it | What goes in it |
|---|---|---|
| **Fleets** | Published | Fleet names, admirals and crew (comma-separated). Ammo totals fill in automatically. |
| **Bounties** | Published | The task list. Each fleet's column counts its claims. |
| **Battle Report** | Published | Nothing: it copies only the safe columns from the Fire Log. |
| **Fire Log** | Private | One row per shot: Time, Firing fleet, Target fleet, Square. |
| **Fleet 1 / 2 / 3** | Private | Each fleet's ship layout. |

Green tabs are published, red tabs are private.

### 2. Load the task list

On the **Bounties** tab, one row per task:

| Column | Meaning |
|---|---|
| Task | Name shown on the site |
| Category | Groups tasks on the Bounty Board (Raids, Bosses and so on) |
| Details | One line explaining what counts |
| Shots | Ammo paid each time the task is claimed |
| Limit | How many times each fleet can claim it |
| Icon | The OSRS Wiki image name without `.png`, for example `Twisted bow` or `Dexterous prayer scroll`. A full image URL also works. |

The template comes with a sample list worth exactly 100 shots per fleet. The **Read me** tab totals the ammo on offer (the sum of Shots × Limit), so you can balance a new list. To run a different event, paste in a different list.

### 3. Place the fleets

Each Admiral privately sends you their layout. On their fleet's tab, enter each ship's **bow square** (its first square, such as `C4`) and **heading** (`Across` or `Down`).

- Every ship's **Check** must say `OK`. It flags overlaps, ships that run off the grid and bad squares.
- The grid on the right previews the layout so you can confirm it with the Admiral.

### 4. Publish the three public tabs

1. Go to **File > Share > Publish to web**.
2. Under **Published content and settings**, untick *Entire document* and tick only **Fleets**, **Bounties** and **Battle Report**.
3. Tick **Automatically republish when changes are made**.
4. Under **Link**, pick each of the three tabs in turn with *Web page* selected, and copy each link into `js/config.js`:

```js
sheets: {
  fleets: "https://docs.google.com/spreadsheets/d/e/…/pubhtml?gid=…&single=true",
  bounties: "https://docs.google.com/spreadsheets/d/e/…/pubhtml?gid=…&single=true",
  report: "https://docs.google.com/spreadsheets/d/e/…/pubhtml?gid=…&single=true",
},
```

Also fill in the event details in `js/config.js`: dates, buy-in, prizes and the submission rules.

### 5. Put it online

1. Publish the repo from GitHub Desktop. It must be public for free GitHub Pages.
2. On GitHub, go to **Settings > Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.

GitHub Pages caches files for up to 10 minutes, so changes can take a moment to show (Ctrl+F5 forces a refresh). Sheet updates show within a minute, because the site re-reads the sheet every 60 seconds.

## Running the war

- **Claims:** on the Bounties tab, add 1 in a fleet's column each time it completes a task. A count over the Limit turns red.
- **Shots:** on the Fire Log tab, add one row per shot, in the order they're fired. **Check** flags mistakes:
  - firing with no ammo
  - firing at its own fleet
  - firing at, or from, a fleet that's already sunk
  - a square outside A1 to J10

  A flagged shot stays off the site until you fix the row.
- **Results:** Result (HIT, MISS or REPEAT), Sunk ship and Sunk squares fill in automatically.
  - A repeat shot at the same square spends the ammo and does nothing.
  - When a ship sinks, its squares are revealed on the board.
- A fleet is out when all of its ships are sunk. The last fleet afloat wins, and the War Room shows the victory banner.

## Customising

- **Fleet colours, ship images and names:** in `js/config.js`. Ship names and lengths must match the **Fleet** tabs.
- **Different ships, or a fourth fleet:** edit `SHIPS` or `FLEETS` at the top of `sheet-template/build_template.py`, then run:

  ```
  python sheet-template/build_template.py
  ```

  It needs `pip install openpyxl`. The site adapts to any number of fleets and ships.
- **Music:** Sea Shanty 2 at 30% volume. It's off until a visitor clicks *Play music*.

## Credits

Game art by Jagex, images from the [Old School RuneScape Wiki](https://oldschool.runescape.wiki/). Fonts are the RuneLite client fonts.
