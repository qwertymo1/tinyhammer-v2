# Tinyhammer v2

A fan-made companion app for the **Tinyhammer 40k** homebrew ruleset (Legiones Astartes),
with a dark gothic Warhammer aesthetic — skulls, cogs, and candlelight.

**Live:** https://qwertymo1.github.io/tinyhammer-v2/

## What's inside

- **CODEX** — the full rules, organized for new players: the nine-phase Game Turn,
  the attack sequence, Broken & Suppression, cover, army building, the Dawn of War
  mission, weapon special rules, universal special rules, stratagems, and psychic powers.
  Collapsible sections with a search box.
- **ARMY FORGE** — an army builder: all 36 unit datasheets grouped by category
  (HQ / Command / Battleline / Special / Advanced). Each added unit becomes an
  expandable card with **model-count steppers** and an interactive **wargear picker** —
  paid upgrades get their own steppers (cost shown per model where the datasheet says
  so), free swaps are listed for reference (a red **x2** badge marks gear that costs
  double when taken through that option). Live points total against a selectable
  budget, plus Force Organization validation (Special ≤ Battleline, Advanced < Battleline,
  HQ/Command ratios, 25% Command cap, duplicate caps). Click any unit for its full datasheet.
- **BATTLE** — a guided combat companion, headed by a **battle tracker**: load your War
  Host with one tap, then use −/+ to track each unit's models, wounds, and Broken /
  Suppressed / Rattled markers, with an **undo** that says what it will undo. Below it:
  a clickable nine-phase turn sequence, an **attack resolver** (pick attacker, weapon, and
  target — it computes the Hit / Wound / Armor Save target numbers and lets you roll each
  step), a dice roller (1D10, 2D6, 2D6 drop-lowest for charges), an interactive
  Strength-vs-Toughness wound chart, and a Broken/Suppressed quick reference.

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
- `style.css` — dark gothic Imperial theme