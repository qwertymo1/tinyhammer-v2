// ============ TINYHAMMER v2 — Codex rules content ============
// Faithful to Core-Rulebook-v2.docx ("Reordered & Revised Edition") and the
// supporting .odt/.txt docs in the Tinyhammer 40k Rules drive folder.

const CODEX_SECTIONS = [
{
  id: 'quick-start',
  title: 'NEW TO TINYHAMMER?',
  body: `
    <p> Tinyhammer is a sci-fi tabletop wargame of small armies on a 36&Prime; &times; 36&Prime; table.
     You build a force from <strong>unit datasheets</strong> (each unit has stats, weapons and points),
     then play a series of <strong>Game Turns</strong>, each made of nine phases.</p>
    <h3>The game in one breath</h3>
    <ol>
      <li><strong>Priority</strong> &mdash; roll a die per unit to decide who activates first.</li>
      <li>Units activate in order through <strong>Leader, Movement, Charge, Command, Shooting, Combat</strong>, then <strong>Reinforcement</strong> and <strong>Resolution</strong>.</li>
      <li>Attacks are rolled with <strong>1D10 Attack Dice</strong>: Hit, then Wound, then the target rolls Armor Save, then Damage is applied.</li>
      <li>Losses make units <strong>Rattled</strong>; failed tests leave <strong>Broken</strong> markers. Suppressive weapons leave <strong>Suppressed</strong> markers.</li>
      <li>Hold <strong>objectives</strong> to score Victory Points. Highest VP wins.</li>
    </ol>
    <div class="callout">New players: use the <strong>ARMY FORGE</strong> tab to build a force within a points budget,
    and the <strong>BATTLE</strong> tab to step through the turn and resolve attacks.</div>
    <h3>Key dice</h3>
    <ul>
      <li><strong>1D10 (Attack Die)</strong> &mdash; all hits, wounds and saves. Higher is better.</li>
      <li><strong>2D6 drop-lowest</strong> &mdash; Charge distance (minimum 2).</li>
      <li><strong>1D10 vs. a stat</strong> &mdash; Leadership, Command, Initiative tests. Roll equal to or under the stat to pass.</li>
    </ul>
  `
},
{
  id: 'game-turn',
  title: 'THE GAME TURN',
  body: `
    <p>Each Game Turn has <strong>nine phases</strong>. Most phases use an <em>Order formula</em>:
    a unit stat + its Priority Die. Units then activate in the order shown.</p>
    <div class="callout"><strong>Tie-breaker:</strong> on a tied result, the player who did <em>not</em> activate last goes next.
    If no units have activated yet, both players roll off.</div>
    <div class="phase-grid">
      <div class="phase-card"><div class="ph-num">PHASE 1</div><div class="ph-name">PRIORITY</div>
        <div class="ph-order">Roll 1D10 per unit</div>
        <p>Each unit rolls its Priority Die. Broken units may declare <strong>Regroup</strong> here.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 2</div><div class="ph-name">LEADER</div>
        <div class="ph-order">Ld + Priority &mdash; lowest first</div>
        <p>Each player gains 1 Stratagem Point; each Psyker gains 1 Warp Charge per Mastery Level. Army abilities fire here.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 3</div><div class="ph-name">MOVEMENT</div>
        <div class="ph-order">Ld + Priority &mdash; lowest first</div>
        <p>Move, Advance, Pile In, Fall Back, or Remain Stationary. Units locked in combat cannot Move or Advance.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 4</div><div class="ph-name">CHARGE</div>
        <div class="ph-order">Int + Priority &mdash; lowest declares, highest rolls</div>
        <p>Roll 2D6 drop-lowest (min 2) for charge distance. A successful charger immediately fights a Combat Action.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 5</div><div class="ph-name">COMMAND</div>
        <div class="ph-order">Cmd + Priority &mdash; lowest first</div>
        <p>Placeholder phase for army-specific abilities used after movement.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 6</div><div class="ph-name">SHOOTING</div>
        <div class="ph-order">Cmd + Priority &mdash; highest first</div>
        <p>Ranged attacks. Choose a Primary target and optionally one Secondary; every chosen target must receive at least one attack.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 7</div><div class="ph-name">COMBAT</div>
        <div class="ph-order">Int + Priority &mdash; highest first</div>
        <p>Engaged units that did not charge this turn make melee attacks.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 8</div><div class="ph-name">REINFORCEMENT</div>
        <div class="ph-order">1D10, 6+ arrives &mdash; alternating</div>
        <p>Units arrive from Strategic Reserves. If the roll fails, they auto-arrive next turn.</p></div>
      <div class="phase-card"><div class="ph-num">PHASE 9</div><div class="ph-name">RESOLUTION</div>
        <div class="ph-order">Simultaneous &mdash; Suppressed, then Rattled</div>
        <p>Remove 1 Suppressed marker (all if Regrouped), then test remaining Suppression and Rattled tokens.</p></div>
    </div>
    <h3>Movement actions</h3>
    <ul>
      <li><strong>Move</strong> &mdash; up to M&Prime; in any direction.</li>
      <li><strong>Advance</strong> &mdash; up to M + Adv&Prime;. Normally cannot Shoot (except Assault weapons) or Charge afterwards.</li>
      <li><strong>Pile In</strong> &mdash; locked units move models up to M&Prime; closer to the engaged enemy.</li>
      <li><strong>Fall Back</strong> &mdash; locked units immediately become Broken (no test), then move up to M&Prime;, ending &gt;1&Prime; from enemies.</li>
      <li><strong>Remain Stationary</strong> &mdash; stay put (maintain coherency).</li>
    </ul>
    <p><strong>Difficult Terrain:</strong> a unit touching or crossing it reduces total movement by 1&Prime; until no longer touching it.</p>
  `
},
{
  id: 'combat',
  title: 'COMBAT &amp; ATTACK SEQUENCE',
  body: `
    <p>Every attack uses a <strong>1D10 Attack Die</strong>. For each die, run the attack sequence:</p>
    <h3>1. Hit</h3>
    <p>Roll 1D10 and add the weapon&rsquo;s <strong>Hit</strong> modifier (and any other modifiers, e.g. cover,
    moving &amp; firing Heavy). The attack hits if the result meets or beats the unit&rsquo;s
    <strong>SR</strong> (shooting) or <strong>CR</strong> (melee) target number.</p>
    <h3>2. Wound</h3>
    <p>Roll 1D10 and cross-reference the attacker&rsquo;s <strong>Strength</strong> (row) against the
    defender&rsquo;s <strong>Toughness</strong> (column) on the Wound Chart. Meet or beat the target number to wound.
    See the interactive chart in the BATTLE tab.</p>
    <h3>3. Armor Save</h3>
    <p>The defender rolls 1D10 against its <strong>SV</strong>, modified by the weapon&rsquo;s
    <strong>AP</strong> (each point of AP worsens the save by 1) and any cover bonus.</p>
    <h3>4. Damage</h3>
    <p>A wound that fails its save inflicts the weapon&rsquo;s <strong>Damage</strong> (D). Wounds are removed
    from the model&rsquo;s Wounds (W). Damage exceeding a model&rsquo;s remaining W removes the whole model.</p>
    <div class="callout"><strong>Shooting order:</strong> pick one weapon by name (all copies fire together),
    distribute its attacks among the elected targets, check Range (out-of-range attacks automatically miss),
    then roll one Attack Die per Attacks (A) value. Repeat for each weapon.</div>
    <h3>Firing into combat</h3>
    <p>If a shooting unit targets an enemy engaged with a friendly unit, any attack that fails to hit the
    enemy automatically hits the friendly unit engaged in the combat instead.</p>
    <h3>Weapon types</h3>
    <table class="rule-table">
      <tr><th>Type</th><th>Rule</th></tr>
      <tr><td><strong>Melee</strong></td><td>Used in the Combat Phase against units locked in combat.</td></tr>
      <tr><td><strong>Pistol</strong></td><td>Can&rsquo;t fire if the model fired a non-Pistol this turn; can fire while locked in combat (only at the locked unit).</td></tr>
      <tr><td><strong>Grenade</strong></td><td>Usable in Shooting and/or Fight; no other weapon may be used that phase.</td></tr>
      <tr><td><strong>Rifle</strong></td><td>Fires at full range.</td></tr>
      <tr><td><strong>Heavy</strong></td><td>Full range, but if the model moved: Small &minus;3 to Hit, Large &minus;2, Extra Large &minus;1.</td></tr>
      <tr><td><strong>Ordnance</strong></td><td>Full range if stationary in the preceding Movement Phase; Small/Large can&rsquo;t fire if moved; Extra Large moves &rarr; &minus;2 to Hit and half range.</td></tr>
    </table>
  `
},
{
  id: 'broken',
  title: 'BROKEN &amp; SUPPRESSED',
  body: `
    <h3>Rattled tokens</h3>
    <p>A unit gains 1 <strong>Rattled token</strong> when:</p>
    <ul>
      <li>a casualty model is removed;</li>
      <li>more than 50% of the unit is removed as casualties;</li>
      <li>a friendly unit within 3&Prime; is completely destroyed; or</li>
      <li>the unit began the turn Broken.</li>
    </ul>
    <p>After any enemy attack action that generates Rattled tokens, take a <strong>Leadership test</strong>
    for at least half (rounding up) of the accumulated tokens. A natural 1 always succeeds; a natural 10 always fails.</p>
    <h3>Broken markers</h3>
    <ul>
      <li>Each failed Rattled test = 1 <strong>Broken marker</strong>.</li>
      <li>Each Broken marker reduces <strong>SR, CR and OS by 1</strong>.</li>
      <li>When Broken markers equal the unit&rsquo;s Ld, it is <strong>Shattered</strong> (can only Regroup) and suffers 1 extra Broken marker for the rest of the game.</li>
      <li>A Broken unit may <strong>Regroup</strong> in its Priority Phase step; it cannot voluntarily activate again that turn until Resolution, then removes all Broken tokens.</li>
    </ul>
    <h3>Suppression</h3>
    <ul>
      <li>Weapons/abilities with <strong>Suppression</strong> generate tokens equal to the Suppression value on each successful hit.</li>
      <li>After the enemy attack action, take a <strong>Command test</strong> per accumulated token.</li>
      <li>Each failed test = 1 <strong>Suppressed marker</strong>; each reduces <strong>M, SR and CR by 1</strong>.</li>
      <li>Remove 1 Suppressed marker in Resolution (all if the unit Regrouped).</li>
    </ul>
    <div class="callout"><strong>And They Shall Know No Fear:</strong> Advantage on all Rattled and Suppression tests;
    automatically remove 1 extra Broken and 1 extra Suppression marker at the end of each Resolution Phase.</div>
  `
},
{
  id: 'cover',
  title: 'COVER &amp; OBSCURING',
  body: `
    <h3>Cover types</h3>
    <table class="rule-table">
      <tr><th>Type</th><th>Values</th><th>Dense variant</th></tr>
      <tr><td><strong>Soft</strong> (foliage, mesh, cyber-nets)</td>
          <td>Light &minus;1 / Medium &minus;2 / Heavy &minus;3 to Hit on shooting attacks</td>
          <td>Reduces shooting Range against the unit by 50% (minimum reduction 12&Prime;)</td></tr>
      <tr><td><strong>Hard</strong> (rubble, debris, shielding)</td>
          <td>Light +1 / Medium +2 / Heavy +3 to Armor Save</td>
          <td>Unit may re-roll any failed Armor Save</td></tr>
      <tr><td><strong>Negative</strong> (mud, gem fields, sludge, ponds)</td>
          <td>&minus;1 to M for all units in it; enemy attacks improve Hit results against them by +1</td>
          <td>&mdash;</td></tr>
    </table>
    <p>Most terrain is Medium by default. A feature may have a single value from either or both cover types.</p>
    <h3>Obscuring</h3>
    <p>A shot is obscured when a direct line between bases passes over another <em>enemy</em> unit (friendly units never obscure).</p>
    <ul>
      <li><strong>Small target:</strong> &ge;50% obscured by another Small = &minus;1 to Hit; by Large/Extra Large = &minus;2.</li>
      <li><strong>Large target:</strong> &ge;50% obscured by Large/Extra Large = &minus;1 to Hit.</li>
      <li><strong>Extra Large target:</strong> obscured by another Extra Large = &minus;1 to Hit.</li>
    </ul>
    <h3>Verticality</h3>
    <p>Every full inch of vertical height difference is 1 level. Firing up from a negative level: the target always
    counts as obscured, and an already-obscured target counts as outside line of sight.</p>
  `
},
{
  id: 'army',
  title: 'ARMY BUILDING',
  body: `
    <h3>Force Organization</h3>
    <ul>
      <li>No more <strong>Special</strong> units than <strong>Battleline</strong> units.</li>
      <li>Fewer <strong>Advanced</strong> units than <strong>Battleline</strong> units.</li>
      <li>At least 2 non-HQ units per <strong>HQ</strong> unit (a 1/3 maximum mix).</li>
      <li>At least 2 non-Command units per <strong>Command</strong> unit.</li>
      <li>Total points on <strong>Command</strong> units &le; 25% of the entire force.</li>
      <li>Duplicate caps: <strong>Battleline</strong> up to 6 times each; all others up to 3 times each.</li>
    </ul>
    <h3>Unit categories</h3>
    <p><strong>HQ</strong> &mdash; characters (Praetor, Captain, Chaplain, Librarian, etc.).
    <strong>Command</strong> &mdash; the Astartes Praetor warlord slot.
    <strong>Battleline</strong> &mdash; core troops (Tactical, Assault, Neophytes, Scouts).
    <strong>Special</strong> &mdash; elites and support.
    <strong>Advanced</strong> &mdash; heavy choices (tanks, dreadnoughts).</p>
    <h3>Size classes</h3>
    <table class="rule-table">
      <tr><th>Class</th><th>Tags</th><th>Special rules</th></tr>
      <tr><td><strong>Small</strong></td><td>Infantry</td><td>No additional rules.</td></tr>
      <tr><td><strong>Small</strong></td><td>Swarm</td><td>Counts as double the models for Blast (triple for Large Blast).</td></tr>
      <tr><td><strong>Large</strong></td><td>Monster, Vehicle</td><td>Cover value reduced by 1; may Fall Back from Small without Breaking; if locked with Small units, may shoot that unit or others at &minus;1 to Hit.</td></tr>
      <tr><td><strong>Extra Large</strong></td><td>Gargantuan, Titanic</td><td>No Cover at all; may Fall Back from Small/Large without Breaking; if locked with Small/Large, may shoot that unit or others at &minus;1 to Hit.</td></tr>
    </table>
    <h3>Coherency</h3>
    <ul>
      <li><strong>Non-Infantry:</strong> every model needs B2B contact with at least 1 other model.</li>
      <li><strong>Infantry:</strong> B2B with at least 1 other model (with 4+ models, at least 2 others).</li>
      <li><strong>Chaining:</strong> all models must be reachable through B2B contact chains.</li>
      <li><strong>Maximum spread:</strong> no model more than 6&Prime; from any other model in the unit.</li>
      <li>B2B = base-to-base contact, with up to a &frac12;&Prime; allowance.</li>
    </ul>
  `
},
{
  id: 'missions',
  title: 'MISSION: DAWN OF WAR',
  body: `
    <p>Complex Mission | Any-Points Mission | Standard 36&Prime; &times; 36&Prime; table.</p>
    <div class="callout"><strong>Mission Ruse:</strong> all Battleline units score an additional 1 VP for holding objectives.</div>
    <h3>Objectives</h3>
    <table class="rule-table">
      <tr><th>Objective</th><th>Placement</th><th>Scoring</th></tr>
      <tr><td><strong>Relic</strong> (Primary)</td><td>1 token, table center</td><td>(Current Game Turn &minus; 1) VP at end of turn held. Always 0 VP on Turn 1.</td></tr>
      <tr><td><strong>Critical Locations</strong> (Secondary)</td><td>2 tokens, unoccupied corners, 6&Prime; from each edge</td><td>1D6 VP each at end of turn held. Always 0 VP on Turn 1.</td></tr>
      <tr><td><strong>Strategic Points</strong> (Tertiary)</td><td>2 tokens, occupied corners, 10&Prime; from each edge</td><td>1 VP each at end of turn held.</td></tr>
    </table>
    <p>A unit must have at least 1 model within 1&Prime; of an objective to hold it. Objectives are not terrain &mdash;
    models can move over and end their turn on them.</p>
    <h3>Optional objectives</h3>
    <ul>
      <li><strong>First Blood:</strong> first enemy unit destroyed &amp; removed: +1D3 VP.</li>
      <li><strong>Kill Points:</strong> 1 VP per enemy unit destroyed the first time.</li>
      <li><strong>Designated Targets:</strong> enemy HQ or CMD still dead at game end: +1D3 VP.</li>
      <li><strong>Tactical Restraint:</strong> spend zero Stratagem Points all game: bonus VP.</li>
    </ul>
    <h3>Transports</h3>
    <ul>
      <li>A transport cannot carry a unit larger than itself unless stated. Characters don&rsquo;t count against capacity.</li>
      <li>Embark/disembark in the Movement Phase, before or after the transport moves. Not in a turn it Advances.</li>
      <li><strong>Destroyed transport:</strong> the embarked unit disembarks first (within 3&Prime;, &gt;1&Prime; from enemies), then roll 2D6 (ignore 6s; ignore both on doubles) &mdash; that many automatic hits at the transport&rsquo;s S.</li>
    </ul>
    <h3>Strategic Reserves &amp; Deep Strike</h3>
    <p>Deep Strike units may be placed anywhere wholly within 12&Prime; of a friendly unit and more than 4&Prime; from any enemy models.</p>
  `
},
{
  id: 'weapons',
  title: 'WEAPON SPECIAL RULES',
  body: `
    <table class="rule-table">
      <tr><th>Rule</th><th>Effect</th></tr>
      <tr><td><strong>AA</strong></td><td>Against Airborne units, improve Hit and Wound results by 2.</td></tr>
      <tr><td><strong>Anti-X Y</strong></td><td>Against keyword (X), improve Hit, Wound and AP by Y each (or 1 if Y not listed).</td></tr>
      <tr><td><strong>Assault</strong></td><td>May fire after Advancing, at &minus;2 to Hit results.</td></tr>
      <tr><td><strong>Barrage</strong></td><td>Can target a unit without LoS: &minus;2 to Hit, target gets +2 Armor Save.</td></tr>
      <tr><td><strong>Blast X</strong></td><td>For every 10 models in the target unit, X additional Hit rolls.</td></tr>
      <tr><td><strong>Braced</strong></td><td>If stationary in the preceding Movement Phase, improve Hit results by 1.</td></tr>
      <tr><td><strong>Burst</strong></td><td>If the Hit roll exceeds the target number, 1 additional Wound roll.</td></tr>
      <tr><td><strong>Charge Only</strong></td><td>Only used by a unit that declared a Charge, immediately after base-to-base contact.</td></tr>
      <tr><td><strong>Cluster (X+)</strong></td><td>Every successful Wound roll of X+ causes 1 additional Hit roll (can chain).</td></tr>
      <tr><td><strong>Cover Reduction (X/Y)</strong></td><td>Against cover type X, reduce that cover&rsquo;s value by Y (both Soft and Hard if no type given).</td></tr>
      <tr><td><strong>Deflagrate X</strong></td><td>On a failed Armor Save, target suffers X additional auto-hit attacks (can&rsquo;t re-trigger).</td></tr>
      <tr><td><strong>Devastating X+</strong></td><td>On a Wound roll of X+, improve Damage by 1.</td></tr>
      <tr><td><strong>Explosive</strong></td><td>On a failed Armor Save that is a natural 1, target suffers 1 additional auto-hit attack (can&rsquo;t re-trigger).</td></tr>
      <tr><td><strong>Extremely Volatile</strong></td><td>Each Hit roll of 1&ndash;3 causes 1 Mortal Wound to the attacking model.</td></tr>
      <tr><td><strong>Full Auto X</strong></td><td>Against a unit within half range, or if stationary last Movement Phase, X additional attacks.</td></tr>
      <tr><td><strong>Gauss</strong></td><td>For each point the Hit roll exceeds the target number, +1 to the Wound result.</td></tr>
      <tr><td><strong>Graviton</strong></td><td>Always wounds on the target&rsquo;s Armor Save value regardless of S/T (+2 higher vs Extra Large).</td></tr>
      <tr><td><strong>Haywire X+</strong></td><td>Against Vehicles, always wounds on X+ irrespective of Toughness.</td></tr>
      <tr><td><strong>Hazardous</strong></td><td>Each Hit roll of 1 causes 1 Mortal Wound to the attacking model.</td></tr>
      <tr><td><strong>Holdout</strong></td><td>If chosen for melee, no other weapon may attack that action.</td></tr>
      <tr><td><strong>Ignores Cover</strong></td><td>Cover value treated as 0 against these attacks.</td></tr>
      <tr><td><strong>Lance</strong></td><td>Against higher-Toughness targets, treat the target&rsquo;s T as equal to this weapon&rsquo;s S.</td></tr>
      <tr><td><strong>Large Blast X</strong></td><td>For every 5 models in the target unit, X additional Hit rolls.</td></tr>
      <tr><td><strong>Lethal X+</strong></td><td>On a successful Hit roll of X+, auto-wound at the minimum value (no wound roll).</td></tr>
      <tr><td><strong>Poisoned X+</strong></td><td>Against non-Vehicles, always wounds on X+ irrespective of Toughness.</td></tr>
      <tr><td><strong>Overcharge</strong></td><td>Alternate profile: +1 A, AP and Strength, and gains Extremely Volatile.</td></tr>
      <tr><td><strong>Overkill</strong></td><td>For each point the Wound roll exceeds the target number, +1 Damage.</td></tr>
      <tr><td><strong>Rapid Fire X</strong></td><td>Against a unit within half range, X additional attacks.</td></tr>
      <tr><td><strong>Rending (X/Y+)</strong></td><td>On a Hit roll of Y+, improve AP by X.</td></tr>
      <tr><td><strong>Shieldbreaker</strong></td><td>Ignore rules that reduce incoming AP, Strength and Damage.</td></tr>
      <tr><td><strong>Shred</strong></td><td>Against targets with T &le; this weapon&rsquo;s S, re-roll failed Wound rolls.</td></tr>
      <tr><td><strong>Sniper X+</strong></td><td>Always wounds on X+ regardless of the roll needed.</td></tr>
      <tr><td><strong>Sunder</strong></td><td>Successful Armor Saves against this weapon must be re-rolled.</td></tr>
      <tr><td><strong>Sustained X+</strong></td><td>On a Hit roll of X+, generate 1 additional identical hit.</td></tr>
      <tr><td><strong>Terror</strong></td><td>Each successful Wound exceeding its target number causes an immediate Rattled test.</td></tr>
      <tr><td><strong>Tesla</strong></td><td>For each point the Hit roll exceeds the target number, 1 additional auto-hit.</td></tr>
      <tr><td><strong>Torrent</strong></td><td>Against units in cover terrain, improve Hit, Wound and AP by 1 each.</td></tr>
      <tr><td><strong>Twin-Linked</strong></td><td>Failed Hit results must be re-rolled. (Costs 1.5&times;, rounded down; &ldquo;Twin&rdquo; is &times;2 shots, &times;2 cost.)</td></tr>
      <tr><td><strong>Volatile</strong></td><td>Each Hit roll of 1&ndash;2 causes 1 Mortal Wound to the attacking model.</td></tr>
    </table>
  `
},
{
  id: 'usrs',
  title: 'UNIVERSAL SPECIAL RULES',
  body: `
    <table class="rule-table">
      <tr><th>Rule</th><th>Effect</th></tr>
      <tr><td><strong>Bulky</strong></td><td>Counts as 2 models for Transport Capacity and model-count rules such as Blast.</td></tr>
      <tr><td><strong>Fearless</strong></td><td>Automatically passes any Leadership test.</td></tr>
      <tr><td><strong>Feel No Pain X+</strong></td><td>When wounded, roll 1D10 per point of Damage; on X+, that wound is not lost.</td></tr>
      <tr><td><strong>Fleet</strong></td><td>If the entire unit has Fleet, ignore movement penalties from Difficult Terrain and Negative Cover.</td></tr>
      <tr><td><strong>Fly</strong></td><td>Ignores intervening models and terrain when moving or charging.</td></tr>
      <tr><td><strong>Furious Charge</strong></td><td>On a turn the unit declares a Charge: +1 S for the turn and +1&Prime; final Charge distance.</td></tr>
      <tr><td><strong>Hammer of Wrath</strong></td><td>Usually paired with Jump Packs: on a Charge turn, +1 A, +1 S, and Blast on melee attacks.</td></tr>
      <tr><td><strong>Hard To Hit</strong></td><td>Enemy attacks against this unit suffer &minus;1 to Hit.</td></tr>
      <tr><td><strong>Immobile</strong></td><td>May never move; compulsory moves are always 0&Prime;.</td></tr>
      <tr><td><strong>Insignificant</strong></td><td>Models do not count as casualties for generating Rattled tokens.</td></tr>
      <tr><td><strong>Jink</strong></td><td>If this unit Advances, it gains Hard To Hit against enemy Shooting attacks.</td></tr>
      <tr><td><strong>Jump Pack</strong></td><td>If the entire unit has Jump Packs: can Fly when Advancing or Charging; +1D6 to Charge distance; usually grants Hammer of Wrath.</td></tr>
      <tr><td><strong>Rage</strong></td><td>On a turn this unit declared or was successfully Charged: +2 A.</td></tr>
      <tr><td><strong>Relentless</strong></td><td>Reduces the Hit penalty for moving and firing Heavy weapons by 1.</td></tr>
      <tr><td><strong>Resilient (X)</strong></td><td>Enemy attacks roll 1D10 vs their Wound roll; if lower, reduce Damage by 1 (or X).</td></tr>
      <tr><td><strong>Shrouded</strong></td><td>Improves the value of all cover this unit benefits from by 1.</td></tr>
      <tr><td><strong>Stealth (X)</strong></td><td>Enemy attacks suffer &minus;1 to Hit per full 6&Prime; (or X&Prime;) between attacker and target.</td></tr>
      <tr><td><strong>Swift</strong></td><td>May declare a Charge at the end of the Movement Phase if it did not Advance and is not engaged; alternatively, may Charge after Advancing by rolling 1 less die.</td></tr>
      <tr><td><strong>Thunderous Charge</strong></td><td>On a successful Charge, roll 1D6&minus;3; immediately make that many normal close combat attacks at +2 S.</td></tr>
    </table>
  `
},
{
  id: 'stratagems',
  title: 'UNIVERSAL STRATAGEMS',
  body: `
    <p>Stratagem Points (SP) are generated in the Leader Phase (1 per player per turn, plus modifiers).</p>
    <table class="rule-table">
      <tr><th>Stratagem</th><th>Cost</th><th>When</th><th>Effect</th><th>Limit</th></tr>
      <tr><td><strong>Insane Bravery</strong></td><td>1 SP</td><td>Broken/Suppressed unit, its Leader Phase step</td>
          <td>Immediately regroups and does not act as Broken/Suppressed this turn. Does not remove remaining Suppression tokens.</td><td>1 unit/turn</td></tr>
      <tr><td><strong>Raise Flag</strong></td><td>2 SP</td><td>Unit within 1&Prime; of an Objective, its Leader Phase step</td>
          <td>Places a Flag token on the Objective if it remains within 1&Prime; until end of Resolution.</td><td>1/unit/turn</td></tr>
      <tr><td><strong>Firefight</strong></td><td>1 SP</td><td>Unit targeted by enemy Shooting (Reaction)</td>
          <td>Immediately makes a Shooting action wholly against that enemy unit, ignoring own Priority. Cannot act again this Shooting Phase.</td><td>1/unit/turn</td></tr>
      <tr><td><strong>Overwatch</strong></td><td>2 SP</td><td>Unit declared target of a Charge (Reaction)</td>
          <td>Immediately makes a Shooting action against the charging unit at &minus;1 to Hit and &minus;1 to Wound.</td><td>1/unit/turn</td></tr>
      <tr><td><strong>Heroic Charge</strong></td><td>1 SP</td><td>Unit that failed its Charge roll (Reaction)</td>
          <td>Re-rolls the Charge Distance roll.</td><td>1 unit/turn</td></tr>
      <tr><td><strong>Knifefight</strong></td><td>1 SP</td><td>Unit targeted by enemy Combat (Reaction)</td>
          <td>Immediately makes a Combat action wholly against that enemy unit, ignoring own Priority. Cannot act again this Combat Phase.</td><td>1/unit/turn</td></tr>
    </table>
  `
},
{
  id: 'psychic',
  title: 'PSYCHIC POWERS',
  body: `
    <p>When a Psyker is deployed, roll 1D6 per Mastery Level to gain starting <strong>Warp Charges</strong>.
    In subsequent Leader Phases, it generates 1 Warp Charge per Mastery Level while on the table.</p>
    <h3>Manifesting</h3>
    <p>During a phase, a Psyker may expend any number of current Warp Charges, rolling 1D10 for each.
    Each result equal to or less than the model&rsquo;s Leadership is successfully manifested.
    Every natural 1 causes 1 Mortal Wound on the Psyker; every natural 10 causes 1 Mortal Wound (per the source).</p>
    <h3>Limits</h3>
    <ul>
      <li>A Psyker may not manifest more powers in a single phase than its Mastery Level.</li>
      <li>It cannot manifest the same power more than once per turn.</li>
    </ul>
    <h3>Smite</h3>
    <p><em>Shooting Phase &mdash; 2 Warp Charges:</em> select one visible enemy unit within 8&Prime;.
    That unit takes a Leadership test with disadvantage (select the highest result rolled) and suffers
    1 Mortal Wound for every point it fails by.</p>
  `
},
];