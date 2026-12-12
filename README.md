# LoanSharks Pirate Hunt

A battleship bingo event for the LoanSharks OSRS clan. Fleets complete bounties to earn ammo, then fire at a hidden pirate fleet one square at a time. Every fleet hunts its own pirates, dealt in a different random layout that only the event host knows, so fleets can't team up or share answers. **The first fleet to sink every pirate ship wins.**

| Page | What it shows |
|---|---|
| **Chart Room** | The standings, each fleet's pirate chart (its hits and misses), its ammo and the latest volleys |
| **Bounty Board** | The bounties, the ammo each one pays, and every fleet's claims |
| **Hunt Log** | Every shot fired, filterable by fleet |
| **Hunter's Code** | The rules and the ships |
| **Fleets** | Who is on each fleet: its Admiral and crew |
| **Admiral's Deck** | Where each Admiral signs in with their fleet's passphrase and fires |

Event hosts: the setup guide is on the **Read me** tab of the event sheet (`sheet-template/pirate-hunt-sheet-template.xlsx`). Deal the pirate layouts with `python sheet-template/deal_pirates.py`: it prints a fresh random layout for each fleet to paste into the sheet and saves nothing, so no layout ever lands in this public repo.

The Admiral's Deck talks to `sheet-template/fire-endpoint.gs`, a Google Apps Script that runs inside the private event sheet. It checks the passphrase, writes the shot to the Fire Log, lets the sheet's own formulas decide hit or miss, and sends back only that fleet's own shots. The pirate layouts never leave the sheet. Setup is step 6 on the sheet's Read me tab.

Game art by Jagex, images from the [Old School RuneScape Wiki](https://oldschool.runescape.wiki/). Fonts are the RuneLite client fonts.
