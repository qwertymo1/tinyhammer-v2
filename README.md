# Tinyhammer v2

A fan-made companion app for the **Tinyhammer 40k** homebrew ruleset (Legiones Astartes),
styled like a 16-bit era strategy game.

**Live:** https://qwertymo1.github.io/tinyhammer-v2/

## What's inside

- **CODEX** — the full rules, organized for new players: the nine-phase Game Turn,
  the attack sequence, Broken & Suppression, cover, army building, the Dawn of War
  mission, weapon special rules, universal special rules, stratagems, and psychic powers.
  Collapsible sections with a search box.
- **ARMY FORGE** — an army builder: all 36 unit datasheets grouped by category
  (HQ / Command / Battleline / Special / Advanced), model-count steppers, live points
  total against a selectable budget, and Force Organization validation
  (Special ≤ Battleline, Advanced < Battleline, HQ/Command ratios, 25% Command cap,
  duplicate caps). Click any unit for its full datasheet.
- **BATTLE** — a guided combat companion: a clickable nine-phase turn tracker with a
  turn counter, the attack sequence at a glance, a dice roller (1D10, 2D6, 2D6
  drop-lowest for charges), an interactive Strength-vs-Toughness wound chart, and a
  Broken/Suppressed quick reference.

## Data source

All rules and point values come from the **Tinyhammer 40k Rules** Google Drive folder
(Core-Rulebook-v2, unit datasheets, weapon tables), with the **12.20 / 12.23 / 12.26.26
update notes** applied — the newest point values throughout.

## Tech

Plain HTML/CSS/JS, no build step, no dependencies (fonts from Google Fonts).
Just open `index.html` or visit the GitHub Pages URL.

- `data.js` — generated unit/weapon/wound-chart data
- `rules.js` — Codex rules content
- `app.js` — tabs, army builder, battle guide
- `style.css` — 16-bit Imperial theme