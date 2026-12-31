// ============ TINYHAMMER v2 — app logic ============

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

// ---------- tabs ----------
const tabButtons = $$('.tab');
tabButtons.forEach(btn => btn.addEventListener('click', () => {
  tabButtons.forEach(b => b.classList.toggle('active', b === btn));
  $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
}));

// ---------- codex ----------
function buildCodex() {
  const nav = $('#codex-nav');
  const content = $('#codex-content');
  const search = document.createElement('input');
  search.className = 'search';
  search.placeholder = 'Search rules…';
  nav.appendChild(search);

  CODEX_SECTIONS.forEach(sec => {
    const a = document.createElement('a');
    a.href = '#' + sec.id;
    a.textContent = sec.title.replace(/&amp;/g, '&');
    a.addEventListener('click', e => {
      e.preventDefault();
      const target = $('#sec-' + sec.id);
      target.classList.remove('collapsed');
      target.scrollIntoView({ behavior: 'smooth' });
    });
    nav.appendChild(a);

    const section = document.createElement('div');
    section.className = 'rule-section';
    section.id = 'sec-' + sec.id;
    section.innerHTML = `<h2>${sec.title}</h2><div class="rule-body">${sec.body}</div>`;
    $('h2', section).addEventListener('click', () => section.classList.toggle('collapsed'));
    content.appendChild(section);
  });

  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    CODEX_SECTIONS.forEach(sec => {
      const section = $('#sec-' + sec.id);
      const text = (sec.title + ' ' + sec.body).toLowerCase();
      const hit = !q || text.includes(q);
      section.style.display = hit ? '' : 'none';
      if (hit && q) section.classList.remove('collapsed');
    });
    // also highlight nav links
    $$('#codex-nav a').forEach(a => {
      const sec = CODEX_SECTIONS.find(s => 'sec-' + s.id === a.getAttribute('href').slice(1));
      a.style.display = $('#sec-' + sec.id).style.display === 'none' ? 'none' : '';
    });
  });
}

// ---------- army forge ----------
const CAT_ORDER = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];
const CAT_LABELS = { HQ: 'HEADQUARTERS', CMD: 'COMMAND', BTL: 'BATTLELINE', SPC: 'SPECIAL', ADV: 'ADVANCED' };

// roster: array of {unit (ref), counts: [n per model row]}
let roster = [];

function unitDefaultCounts(u) {
  return u.models.map(m => m.min);
}
function unitDefaultPoints(u) {
  return unitDefaultCounts(u).reduce((sum, c, i) => sum + c * u.models[i].pts, 0);
}
function entryPoints(entry) {
  return entry.counts.reduce((sum, c, i) => sum + c * entry.unit.models[i].pts, 0);
}
function armyPoints() {
  return roster.reduce((sum, e) => sum + entryPoints(e), 0);
}
function catCount(cat) {
  return roster.filter(e => e.unit.cat === cat).length;
}

function buildCatalog() {
  const catalog = $('#forge-catalog');
  catalog.innerHTML = '';
  CAT_ORDER.forEach(cat => {
    const units = UNITS.filter(u => u.cat === cat);
    if (!units.length) return;
    const group = document.createElement('div');
    group.className = 'cat-group';
    group.innerHTML = `<h3>${CAT_LABELS[cat]}</h3>`;
    const grid = document.createElement('div');
    grid.className = 'unit-grid';
    units.forEach(u => {
      const card = document.createElement('div');
      card.className = 'unit-card';
      card.innerHTML = `
        <div class="u-count" data-count="${u.name}"></div>
        <div class="u-name">${u.name}</div>
        <div class="u-meta">${u.models.map(m => m.name).join(' · ')}</div>
        <div class="u-pts">${unitDefaultPoints(u)} PTS
          <button class="px-btn small gold u-add" style="float:right;margin-top:-2px">ADD</button>
        </div>`;
      $('.u-add', card).addEventListener('click', e => { e.stopPropagation(); addUnit(u); });
      card.addEventListener('click', () => showUnit(u));
      grid.appendChild(card);
    });
    group.appendChild(grid);
    catalog.appendChild(group);
  });
}

function addUnit(u) {
  const cap = u.cat === 'BTL' ? 6 : 3;
  const existing = roster.filter(e => e.unit === u).length;
  if (existing >= cap) { flashValidation(`Duplicate cap: ${u.name} max ${cap}×`, true); return; }
  roster.push({ unit: u, counts: unitDefaultCounts(u) });
  renderRoster();
}

function removeEntry(idx) {
  roster.splice(idx, 1);
  renderRoster();
}

function bumpCount(idx, rowIdx, delta) {
  const e = roster[idx];
  const m = e.unit.models[rowIdx];
  const next = e.counts[rowIdx] + delta;
  if (next < m.min || next > m.max) return;
  e.counts[rowIdx] = next;
  renderRoster();
}

function renderRoster() {
  const list = $('#roster-list');
  const empty = $('#roster-empty');
  list.innerHTML = '';
  empty.style.display = roster.length ? 'none' : '';

  roster.forEach((e, idx) => {
    const div = document.createElement('div');
    div.className = 'roster-entry';
    const rowsHtml = e.unit.models.map((m, r) => {
      if (m.min === 0 && m.max === 0) return '';
      // only show stepper for rows that can vary or are present
      if (e.counts[r] === 0 && m.min === 0) return '';
      return `<span style="font-size:.95rem;color:var(--bone-dim)">${m.name} ×${e.counts[r]}</span>`;
    }).join(' ');
    div.innerHTML = `
      <div style="flex:1;min-width:0">
        <div class="r-name">${e.unit.name}</div>
        <div>${rowsHtml}</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:.25rem;align-items:flex-end">
        <span class="r-pts">${entryPoints(e)}</span>
        <div class="r-controls">
          ${e.unit.models.map((m, r) => {
            const canDown = e.counts[r] > m.min;
            const canUp = e.counts[r] < m.max;
            if (!canDown && !canUp) return '';
            return `<button class="px-btn" data-act="down" data-row="${r}" ${canDown ? '' : 'disabled'}>−</button>
                    <button class="px-btn" data-act="up" data-row="${r}" ${canUp ? '' : 'disabled'}>+</button>`;
          }).join('')}
          <button class="px-btn danger" data-act="del">X</button>
        </div>
      </div>`;
    $$('button[data-act]', div).forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'del') removeEntry(idx);
        else bumpCount(idx, parseInt(btn.dataset.row), act === 'up' ? 1 : -1);
      });
    });
    list.appendChild(div);
  });

  // catalog count badges
  $$('.u-count').forEach(el => {
    const n = roster.filter(e => e.unit.name === el.dataset.count).length;
    el.textContent = n ? '×' + n : '';
  });

  renderTotals();
}

let validationTimer = null;
function flashValidation(msg, isWarn) {
  const el = $('#force-validation');
  el.innerHTML = `<span class="${isWarn ? 'warn' : 'ok'}">${msg}</span>`;
  clearTimeout(validationTimer);
  validationTimer = setTimeout(renderValidation, 2500);
}

function renderValidation() {
  const el = $('#force-validation');
  const msgs = [];
  const btl = catCount('BTL'), spc = catCount('SPC'), adv = catCount('ADV');
  const hq = catCount('HQ'), cmd = catCount('CMD');
  const total = roster.length;
  const pts = armyPoints();
  const cmdPts = roster.filter(e => e.unit.cat === 'CMD').reduce((s, e) => s + entryPoints(e), 0);

  if (spc > btl) msgs.push(`Special (${spc}) exceeds Battleline (${btl})`);
  if (adv >= btl && adv > 0) msgs.push(`Advanced (${adv}) must be fewer than Battleline (${btl})`);
  if (hq > 0 && total - hq < 2 * hq) msgs.push(`Need 2+ non-HQ units per HQ (have ${hq} HQ, ${total - hq} other)`);
  if (cmd > 0 && total - cmd < 2 * cmd) msgs.push(`Need 2+ non-Command units per Command unit`);
  if (pts > 0 && cmdPts > pts * 0.25) msgs.push(`Command points (${cmdPts}) exceed 25% of force (${Math.floor(pts * 0.25)})`);

  el.innerHTML = msgs.length
    ? msgs.map(m => `<span class="warn">✗ ${m}</span>`).join(' &nbsp; ')
    : (roster.length ? '<span class="ok">✓ Force Organization valid</span>' : '');
}

function renderTotals() {
  const pts = armyPoints();
  const budget = parseInt($('#budget').value);
  const ptsEl = $('#army-points');
  ptsEl.textContent = pts;
  ptsEl.classList.toggle('over', budget > 0 && pts > budget);
  $('#budget-label').textContent = budget > 0 ? budget : '∞';
  renderValidation();
}

// ---------- unit modal ----------
const STAT_LABELS = {
  m: 'M', adv: 'Adv', sr: 'SR', cr: 'CR', sv: 'SV', av: 'AV', a: 'A',
  s: 'S', t: 'T', w: 'W', ld: 'Ld', cmd: 'Cmd', int: 'Int', bs: 'BS', ws: 'WS',
};

function showUnit(u) {
  const body = $('#modal-body');
  const cols = u.statCols;
  let html = `<h2>${u.name}</h2><div class="u-cat">${u.catName} · OS ${u.os}</div>`;

  // stats table
  html += '<table class="stat-table"><tr><th>Model</th>' +
    cols.map(c => `<th>${STAT_LABELS[c.toLowerCase()] || c}</th>`).join('') +
    '<th>Pt/ea</th></tr>';
  u.models.forEach(m => {
    html += `<tr><td>${m.name}${m.min !== m.max ? ` (${m.min}–${m.max})` : ''}</td>` +
      cols.map(c => `<td>${m[c.toLowerCase()] || '—'}</td>`).join('') +
      `<td>${m.pts}</td></tr>`;
  });
  html += '</table>';

  if (u.composition.length) html += '<h4>Composition</h4><ul>' + u.composition.map(c => `<li>${c}</li>`).join('') + '</ul>';
  if (u.equipment.length) html += '<h4>Equipment</h4><ul>' + u.equipment.map(c => `<li>${c}</li>`).join('') + '</ul>';
  if (u.options.length) html += '<h4>Wargear Options</h4><ul>' + u.options.map(c => `<li>${c}</li>`).join('') + '</ul>';
  if (u.abilities.length) html += '<h4>Abilities</h4><ul>' + u.abilities.map(c => `<li>${c}</li>`).join('') + '</ul>';
  Object.entries(u.weaponLists).forEach(([name, items]) => {
    html += `<h4>${name}</h4><p class="kw">${items.join(', ')}</p>`;
  });
  const kws = [...u.keywords.unit, ...u.keywords.faction].filter(Boolean);
  if (kws.length) html += `<h4>Keywords</h4><p class="kw">${kws.join(' · ')}</p>`;

  body.innerHTML = html;
  $('#modal-backdrop').classList.remove('hidden');
}

// unit cards open the detail modal directly (see buildCatalog); ADD button adds to roster.
$('#modal-close').addEventListener('click', () => $('#modal-backdrop').classList.add('hidden'));
$('#modal-backdrop').addEventListener('click', e => {
  if (e.target === $('#modal-backdrop')) $('#modal-backdrop').classList.add('hidden');
});

// ---------- battle ----------
const PHASES = [
  { name: 'PRIORITY', order: 'Roll 1D10 per unit', steps: [
    'Player with the most units on the board picks a single unit, rolls its Priority Die.',
    'Alternate rolling one Priority Die per remaining unit.',
    'Broken units may declare Regroup here.'] },
  { name: 'LEADER', order: 'Ld + Priority — lowest first', steps: [
    'Each player generates 1 Stratagem Point (plus unit modifiers).',
    'Each Psyker generates 1 Warp Charge per Mastery Level.',
    'Units activate lowest Leader Priority first; army abilities fire here.'] },
  { name: 'MOVEMENT', order: 'Ld + Priority — lowest first', steps: [
    'Movement Action: up to M".',
    'Advance: up to M + Adv" (no Shooting except Assault, no Charge).',
    'Pile In / Fall Back for locked units.',
    'Remain Stationary: stay put, keep coherency.'] },
  { name: 'CHARGE', order: 'Int + Priority — lowest declares, highest rolls', steps: [
    'Eligible: not Engaged, no enemy within 1", did not Advance, enemy within max charge distance.',
    'Declare charges lowest Charge Order first.',
    'Highest rolls 2D6 drop-lowest (min 2).',
    'Successful charger immediately makes a Combat Action.'] },
  { name: 'COMMAND', order: 'Cmd + Priority — lowest first', steps: [
    'Placeholder phase for army-specific abilities used after movement.'] },
  { name: 'SHOOTING', order: 'Cmd + Priority — highest first', steps: [
    'Declare a Primary target and optionally one Secondary; every chosen target must receive at least one attack.',
    'Check Line of Sight (1mm base-center to base-center; solid impassable terrain blocks).',
    'Resolve attacks by weapon: pick one weapon by name, distribute attacks, check Range, roll 1 Attack Die per A.',
    'Firing into combat: missed attacks hit the friendly unit engaged instead.'] },
  { name: 'COMBAT', order: 'Int + Priority — highest first', steps: [
    'Units that charged this turn may not activate again.',
    'Each Engaged unit targets an enemy unit it is Engaged with.',
    'Resolve melee attacks with the same Attack Sequence.'] },
  { name: 'REINFORCEMENT', order: '1D10, 6+ arrives — alternating', steps: [
    'Players alternate bringing in units from Strategic Reserves.',
    'On a 6+, the unit arrives wholly within your deployment zone.',
    'If the roll fails, the unit auto-arrives next turn.'] },
  { name: 'RESOLUTION', order: 'Simultaneous — Suppressed, then Rattled', steps: [
    'Suppressed units test remaining Suppression tokens (remove 1 Suppressed marker, or all if Regrouped).',
    'Then Rattled tests for remaining tokens.',
    'Remove Broken/Suppressed markers as appropriate.'] },
];

let currentPhase = 0;
let currentTurn = 1;

function buildBattle() {
  const track = $('#phase-track');
  PHASES.forEach((p, i) => {
    const li = document.createElement('li');
    li.textContent = (i + 1) + '. ' + p.name;
    li.addEventListener('click', () => selectPhase(i));
    track.appendChild(li);
  });
  selectPhase(0);

  $('#turn-prev').addEventListener('click', () => { if (currentTurn > 1) { currentTurn--; updateTurn(); } });
  $('#turn-next').addEventListener('click', () => { currentTurn++; updateTurn(); });

  // attack sequence card
  $('#attack-sequence').innerHTML = `
    <ol style="margin-left:1.3rem">
      <li><strong style="color:var(--gold)">HIT</strong> — 1D10 + weapon Hit modifier ≥ SR (shooting) / CR (melee)</li>
      <li><strong style="color:var(--gold)">WOUND</strong> — 1D10 vs the Strength/Toughness chart below</li>
      <li><strong style="color:var(--gold)">SAVE</strong> — defender 1D10 vs SV, modified by AP</li>
      <li><strong style="color:var(--gold)">DAMAGE</strong> — unsaved wounds inflict D</li>
    </ol>
    <p style="color:var(--bone-dim);font-size:1.05rem;margin-top:.5rem">Out-of-range attacks automatically miss.
    Firing into combat: a miss hits the friendly unit engaged instead.</p>`;

  // dice roller
  $$('.dice-btn').forEach(btn => btn.addEventListener('click', () => rollDice(btn.dataset.dice)));

  // wound chart
  const sSel = $('#wound-s'), tSel = $('#wound-t');
  for (let i = 1; i <= 20; i++) {
    sSel.add(new Option(i, i));
    tSel.add(new Option(i, i));
  }
  sSel.value = 4; tSel.value = 4;
  sSel.addEventListener('change', updateWound);
  tSel.addEventListener('change', updateWound);
  buildWoundTable();
  updateWound();

  // morale reference
  $('#morale-ref').innerHTML = `
    <p><strong>Rattled token:</strong> casualty removed · &gt;50% casualties · friendly within 3" destroyed · began turn Broken.</p>
    <p><strong>Rattled test:</strong> Ld test for at least half (round up) of tokens. Fail = 1 Broken marker.
    Each Broken marker: −1 SR, CR, OS. At Ld Broken = Shattered.</p>
    <p><strong>Suppression:</strong> Cmd test per token on a Suppression weapon&rsquo;s hits. Fail = 1 Suppressed marker.
    Each Suppressed: −1 M, SR, CR. Remove 1 in Resolution (all if Regrouped).</p>
    <p><strong>Regroup:</strong> in Priority Phase; removes all Broken markers at Resolution.</p>`;
}

function updateTurn() {
  $('#turn-display').textContent = 'TURN ' + currentTurn;
}

function selectPhase(i) {
  currentPhase = i;
  $$('#phase-track li').forEach((li, j) => {
    li.classList.toggle('active', j === i);
    li.classList.toggle('done', j < i);
  });
  const p = PHASES[i];
  $('#phase-detail').innerHTML = `
    <h3>PHASE ${i + 1}: ${p.name}</h3>
    <div class="order-formula">ORDER: ${p.order}</div>
    <ul>${p.steps.map(s => `<li>${s}</li>`).join('')}</ul>`;
}

function rollDice(kind) {
  const out = $('#dice-result');
  if (kind === '1d10') {
    const r = 1 + Math.floor(Math.random() * 10);
    out.innerHTML = `${r} <span class="rolls">(1D10)</span>`;
  } else if (kind === '2d6') {
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    out.innerHTML = `${a + b} <span class="rolls">(${a} + ${b})</span>`;
  } else { // 2d6 drop lowest, min 2
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    const kept = Math.max(a, b);
    const dropped = Math.min(a, b);
    out.innerHTML = `${kept} <span class="rolls">(kept ${kept}, dropped ${dropped})</span>`;
  }
}

function buildWoundTable() {
  const table = $('#wound-table');
  let html = '<tr><th>S\\T</th>' + Array.from({ length: 20 }, (_, i) => `<th>${i + 1}</th>`).join('') + '</tr>';
  for (let s = 1; s <= 20; s++) {
    html += `<tr><th>${s}</th>` + Array.from({ length: 20 }, (_, t) =>
      `<td data-s="${s}" data-t="${t + 1}">${WOUND_CHART[s - 1][t]}</td>`).join('') + '</tr>';
  }
  table.innerHTML = html;
}

function updateWound() {
  const s = parseInt($('#wound-s').value), t = parseInt($('#wound-t').value);
  const target = WOUND_CHART[s - 1][t - 1];
  $('#wound-result').textContent = `S${s} vs T${t} → wound on ${target}+`;
  $$('#wound-table td').forEach(td => {
    const ds = parseInt(td.dataset.s), dt = parseInt(td.dataset.t);
    td.classList.toggle('hl', ds === s && dt === t);
    td.classList.toggle('rowhl', ds === s);
  });
}

// ---------- init ----------
buildCodex();
buildCatalog();
buildBattle();
$('#budget').addEventListener('change', renderTotals);
renderRoster();