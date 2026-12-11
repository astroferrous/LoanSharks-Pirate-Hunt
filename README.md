# LoanSharks Pirate Hunt

A battleship bingo event for the LoanSharks OSRS clan. Fleets complete bounties to earn ammo, then fire at a hidden pirate fleet one square at a time. Every fleet hunts its own pirates, dealt in a different random layout that only the event host knows, so fleets can't team up or share answers. **The first fleet to sink every pirate ship wins.**

| Page | What it shows |
|---|---|
| **Chart Room** | The standings, each fleet's pirate chart (its hits and misses), its ammo and the latest volleys |
| **Bounty Board** | The bounties, the ammo each one pays, and every fleet's claims |
| **Hunt Log** | Every shot fired, filterable by fleet |
| **Hunter's Code** | The rules, the ships and the fleets |

Event hosts: the setup guide is on the **Read me** tab of the event sheet (`sheet-template/pirate-hunt-sheet-template.xlsx`). Deal the pirate layouts with `python sheet-template/deal_pirates.py`: it prints a fresh random layout for each fleet to paste into the sheet and saves nothing, so no layout ever lands in this public repo.

Game art by Jagex, images from the [Old School RuneScape Wiki](https://oldschool.runescape.wiki/). Fonts are the RuneLite client fonts.
