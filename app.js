// ============ TINYHAMMER v2 — app logic ============

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const parseNum = s => { const m = String(s || '').match(/\d+/); return m ? parseInt(m[0]) : 0; };
const parseSigned = s => { const m = String(s || '').match(/([+-]?\d+)/); return m ? parseInt(m[1]) : 0; };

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
      const hit = !q || (sec.title + ' ' + sec.body).toLowerCase().includes(q);
      section.style.display = hit ? '' : 'none';
      if (hit && q) section.classList.remove('collapsed');
    });
    $$('#codex-nav a').forEach(a => {
      const sec = CODEX_SECTIONS.find(s => 'sec-' + s.id === a.getAttribute('href').slice(1));
      a.style.display = $('#sec-' + sec.id).style.display === 'none' ? 'none' : '';
    });
  });
}

// ---------- army forge ----------
const CAT_ORDER = ['HQ', 'CMD', 'BTL', 'SPC', 'ADV'];
const CAT_LABELS = { HQ: 'HEADQUARTERS', CMD: 'COMMAND', BTL: 'BATTLELINE', SPC: 'SPECIAL', ADV: 'ADVANCED' };

let roster = []; // {unit, counts:[], wg:{idx:count}, open:bool}

function unitDefaultCounts(u) { return u.models.map(m => m.min); }
function unitDefaultPoints(u) { return unitDefaultCounts(u).reduce((s, c, i) => s + c * u.models[i].pts, 0); }
function entryModelCount(e) { return e.counts.reduce((s, c) => s + c, 0); }
function entryPoints(e) {
  let pts = e.counts.reduce((s, c, i) => s + c * e.unit.models[i].pts, 0);
  (e.unit.wargear || []).forEach((w, j) => { if (w.cost && e.wg[j]) pts += e.wg[j] * w.cost[0]; });
  return pts;
}
function armyPoints() { return roster.reduce((s, e) => s + entryPoints(e), 0); }
function catCount(cat) { return roster.filter(e => e.unit.cat === cat).length; }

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
          <button class="px-btn small gold u-add">ADD</button>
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
  if (roster.filter(e => e.unit === u).length >= cap) {
    flashValidation(`Duplicate cap: ${u.name} max ${cap}×`, true); return;
  }
  roster.push({ unit: u, counts: unitDefaultCounts(u), wg: {}, wgItem: {}, open: true });
  renderRoster();
  // scroll the new card into view
  const cards = $$('#roster-list .roster-card');
  if (cards.length) cards[cards.length - 1].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Extract the concrete gear an option lets you choose: an inline "following: X; Y; Z"
// list, or the weapon list the option references ("from the Heavy Weapons list").
function wargearItems(u, w) {
  const text = w.text || '';
  const fol = text.match(/following:\s*(.+)$/i);
  if (fol) {
    const items = fol[1].split(/[;,]/).map(s => s.trim().replace(/^\d+\s+/, '').trim()).filter(Boolean);
    if (items.length) return items;
  }
  const wl = u.weaponLists || {};
  const m = text.match(/from\s+(.+?)\s+list/i);
  if (m) {
    const names = m[1].split(/\s+or\s+/i).map(s => s.replace(/^(?:either\s+)?the\s+/i, '').trim());
    const keys = Object.keys(wl);
    // datasheets are inconsistent about plurals ("Sergeant Pistols" vs key "Sergeants Pistols")
    const norm = s => s.toLowerCase().split(/\s+/).map(w => w.replace(/s+$/, '')).join(' ');
    const items = [];
    names.forEach(nm => {
      let key = keys.find(k => k.toLowerCase() === nm.toLowerCase());
      if (!key) key = keys.find(k => norm(k) === norm(nm));
      if (key) (wl[key] || []).forEach(s => s.split(',').forEach(x => {
        const t = x.trim(); if (t && !items.includes(t)) items.push(t);
      }));
    });
    if (items.length) return items;
  }
  return [];
}

function renderRoster() {
  const list = $('#roster-list');
  const empty = $('#roster-empty');
  list.innerHTML = '';
  empty.style.display = roster.length ? 'none' : '';

  roster.forEach((e, idx) => {
    const u = e.unit;
    const card = document.createElement('div');
    card.className = 'roster-card';

    // ---- head ----
    const head = document.createElement('div');
    head.className = 'roster-head';
    head.innerHTML = `
      <span class="r-toggle">${e.open ? '▼' : '▶'}</span>
      <span class="r-name">${u.name}</span>
      <span class="r-cat">${u.cat}</span>
      <span class="r-pts">${entryPoints(e)}</span>
      <button class="px-btn small danger r-del" title="Remove">X</button>`;
    head.addEventListener('click', ev => {
      if (ev.target.closest('.r-del')) return;
      e.open = !e.open; renderRoster();
    });
    $('.r-del', head).addEventListener('click', () => { roster.splice(idx, 1); renderRoster(); });
    card.appendChild(head);

    if (!e.open) { $('#roster-list').appendChild(card); return; }

    // ---- body ----
    const body = document.createElement('div');
    body.className = 'roster-body';

    // models
    const modelsHtml = u.models.map((m, r) => {
      const fixed = m.min === m.max;
      const ctrl = fixed
        ? `<span class="count">×${e.counts[r]}</span>`
        : `<span class="stepper">
             <button class="px-btn" data-act="m-down" data-row="${r}" ${e.counts[r] > m.min ? '' : 'disabled'}>−</button>
             <span class="count">${e.counts[r]}</span>
             <button class="px-btn" data-act="m-up" data-row="${r}" ${e.counts[r] < m.max ? '' : 'disabled'}>+</button>
           </span>`;
      const range = fixed ? '' : `<span class="m-info">${m.min === 0 ? 'optional · ' : ''}${m.pts} pts/ea · max ${m.max}</span>`;
      return `<div class="model-row"><span class="m-name">${m.name}</span>${range}${ctrl}</div>`;
    }).join('');
    body.innerHTML += `<div class="section-label">Models</div>${modelsHtml}`;

    // wargear
    const paid = [], free = [];
    (u.wargear || []).forEach((w, j) => { (w.cost ? paid : free).push({ w, j }); });
    const totalModels = entryModelCount(e);

    if (paid.length) {
      const paidHtml = paid.map(({ w, j }) => {
        const count = e.wg[j] || 0;
        const cost = w.cost[0], perModel = w.cost[1];
        return `<div class="wg-row paid">
          <span class="wg-text">${w.text}</span>
          <span class="wg-cost">${cost} pts${perModel ? '/ea' : ''}</span>
          <span class="stepper">
            <button class="px-btn" data-act="wg-down" data-wj="${j}" ${count > 0 ? '' : 'disabled'}>−</button>
            <span class="count">${count}</span>
            <button class="px-btn" data-act="wg-up" data-wj="${j}" ${count < totalModels ? '' : 'disabled'}>+</button>
          </span>
        </div>`;
      }).join('');
      body.innerHTML += `<div class="section-label">Upgrades</div>${paidHtml}`;
    }
    if (free.length) {
      const freeHtml = free.map(({ w, j }) => {
        const on = !!e.wg[j];
        const items = wargearItems(u, w);
        const sel = (e.wgItem && e.wgItem[j]) || '';
        const itemHtml = items.length ? `
          <select class="wg-item" data-act="wg-item" data-wj="${j}">
            <option value="">— choose —</option>
            ${items.map(it => `<option value="${it}" ${it === sel ? 'selected' : ''}>${it}</option>`).join('')}
          </select>` : '';
        return `<div class="wg-row free ${on ? 'on' : ''}">
          <button class="wg-toggle ${on ? 'on' : ''}" data-act="wg-free" data-wj="${j}" title="${on ? 'Equipped — click to remove' : 'Click to equip this option'}">${on ? '✓' : ''}</button>
          <div class="wg-free-body">
            <div class="wg-text-line"><span class="wg-text">${w.text}</span>${w.costNote === 'x2' ? '<span class="wg-x2" title="The gear taken through this option costs double">x2</span>' : ''}</div>
            ${itemHtml}
          </div>
        </div>`;
      }).join('');
      body.innerHTML += `<div class="section-label">Options</div>${freeHtml}`;
    }

    // wire controls
    $$('button[data-act]', body).forEach(btn => btn.addEventListener('click', () => {
      const act = btn.dataset.act;
      if (act === 'm-down') { e.counts[+btn.dataset.row]--; }
      else if (act === 'm-up') { e.counts[+btn.dataset.row]++; }
      else if (act === 'wg-down') { e.wg[+btn.dataset.wj] = Math.max(0, (e.wg[+btn.dataset.wj] || 0) - 1); }
      else if (act === 'wg-up') { e.wg[+btn.dataset.wj] = (e.wg[+btn.dataset.wj] || 0) + 1; }
      else if (act === 'wg-free') { e.wg[+btn.dataset.wj] = e.wg[+btn.dataset.wj] ? 0 : 1; }
      renderRoster();
    }));
    $$('select[data-act="wg-item"]', body).forEach(selEl => selEl.addEventListener('change', () => {
      e.wgItem[+selEl.dataset.wj] = selEl.value;
      if (selEl.value) e.wg[+selEl.dataset.wj] = 1; // choosing gear equips the option
      renderRoster();
    }));

    card.appendChild(body);
    $('#roster-list').appendChild(card);
  });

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
  if (adv > 0 && adv >= btl) msgs.push(`Advanced (${adv}) must be fewer than Battleline (${btl})`);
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

  const paid = (u.wargear || []).filter(w => w.cost);
  const free = (u.wargear || []).filter(w => !w.cost);
  if (paid.length) html += '<h4>Upgrades</h4><ul>' + paid.map(w =>
    `<li>${w.text} <em>(${w.cost[0]} pts${w.cost[1] ? '/ea' : ''})</em></li>`).join('') + '</ul>';
  if (free.length) html += '<h4>Options</h4><ul>' + free.map(w => `<li>${w.text}${w.costNote === 'x2' ? ' <em>(gear taken through this option costs double)</em>' : ''}</li>`).join('') + '</ul>';

  const abilities = (u.abilitiesClean && u.abilitiesClean.length) ? u.abilitiesClean : u.abilities;
  if (abilities && abilities.length) html += '<h4>Abilities</h4><ul>' + abilities.map(c => `<li>${c}</li>`).join('') + '</ul>';
  Object.entries(u.weaponLists).forEach(([name, items]) => {
    html += `<h4>${name}</h4><p class="kw">${items.join(', ')}</p>`;
  });
  const kws = [...u.keywords.unit, ...u.keywords.faction].filter(Boolean);
  if (kws.length) html += `<h4>Keywords</h4><p class="kw">${kws.join(' · ')}</p>`;

  body.innerHTML = html;
  $('#modal-backdrop').classList.remove('hidden');
}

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
    'Firing into combat: a miss hits the friendly unit engaged instead.'] },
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

  buildResolver();

  $$('.dice-btn').forEach(btn => btn.addEventListener('click', () => rollDice(btn.dataset.dice)));

  const sSel = $('#wound-s'), tSel = $('#wound-t');
  for (let i = 1; i <= 20; i++) { sSel.add(new Option(i, i)); tSel.add(new Option(i, i)); }
  sSel.value = 4; tSel.value = 4;
  sSel.addEventListener('change', updateWound);
  tSel.addEventListener('change', updateWound);
  buildWoundTable();
  updateWound();

  $('#morale-ref').innerHTML = `
    <p><strong>Rattled token:</strong> casualty removed · &gt;50% casualties · friendly within 3" destroyed · began turn Broken.</p>
    <p><strong>Rattled test:</strong> Ld test for at least half (round up) of tokens. Fail = 1 Broken marker.
    Each Broken marker: −1 SR, CR, OS. At Ld Broken = Shattered.</p>
    <p><strong>Suppression:</strong> Cmd test per token on a Suppression weapon&rsquo;s hits. Fail = 1 Suppressed marker.
    Each Suppressed: −1 M, SR, CR. Remove 1 in Resolution (all if Regrouped).</p>
    <p><strong>Regroup:</strong> in Priority Phase; removes all Broken markers at Resolution.</p>`;
}

// ---- battle tracker ----
const FIELD_LABELS = { models: 'models', wounds: 'wounds', broken: 'Broken', suppressed: 'Suppressed', rattled: 'Rattled' };
let battle = { units: [], undo: [] };

function trackerGroup(label, value, i, field) {
  return `<span class="tracker-group">
    <span class="tracker-label">${label}</span>
    <button class="px-btn" data-act="chg" data-i="${i}" data-field="${field}" data-delta="-1" ${value <= 0 ? 'disabled' : ''}>&minus;</button>
    <span class="tracker-val">${value}</span>
    <button class="px-btn" data-act="chg" data-i="${i}" data-field="${field}" data-delta="1">+</button>
  </span>`;
}

// Concise label for a wargear option (best-effort: "Name: …" -> Name, "… take: 1 X" -> X).
function wargearShort(w) {
  const t = (w.text || '').trim();
  let m = t.match(/^([^:]{3,40}):\s/);
  if (m) return m[1].trim();
  m = t.match(/:\s*(.+)$/);
  if (m) {
    const items = m[1].split(/[;,]/).map(s => s.trim().replace(/^\d+\s+/, '').trim()).filter(Boolean);
    if (items.length === 1) return items[0];
    if (items.length <= 2 && items.every(x => x.length <= 30)) return items.join(' / ');
  }
  m = t.match(/upgrade to\s+(.+?)(?:\s+and\b|\s+to\b|[,.:]|\s*$)/);
  if (m && m[1].trim().length <= 40) return m[1].trim();
  return t.length > 45 ? t.slice(0, 45).trim() + '…' : t;
}

// The wargear a roster entry has equipped: paid upgrades (with counts) and free options
// (with the chosen gear when the option offered a pick).
function equippedWargear(e) {
  const out = [];
  (e.unit.wargear || []).forEach((w, j) => {
    const count = e.wg[j] || 0;
    if (!count) return;
    if (w.cost) out.push({ label: wargearShort(w), count, full: w.text });
    else out.push({ label: (e.wgItem && e.wgItem[j]) || wargearShort(w), count: 1, full: w.text });
  });
  return out;
}

function renderBattle() {
  const list = $('#tracker-list');
  const empty = $('#tracker-empty');
  list.innerHTML = '';
  empty.style.display = battle.units.length ? 'none' : '';
  battle.units.forEach((u, i) => {
    const row = document.createElement('div');
    row.className = 'tracker-unit';
    row.innerHTML = `
      <div class="tracker-unit-head">
        <span class="tracker-unit-name">${u.name}</span>
        <button class="px-btn small danger" data-act="rm" data-i="${i}" title="Remove unit">&#10005;</button>
      </div>
      <div class="tracker-stats">
        ${trackerGroup('Models', u.models, i, 'models')}
        ${trackerGroup('Wounds', u.wounds, i, 'wounds')}
        ${trackerGroup('Broken', u.broken, i, 'broken')}
        ${trackerGroup('Suppressed', u.suppressed, i, 'suppressed')}
        ${trackerGroup('Rattled', u.rattled, i, 'rattled')}
      </div>
      ${u.wargear && u.wargear.length ? `<div class="tracker-wargear"><span class="tracker-wg-label">Wargear</span>${u.wargear.map(w => `<span class="tracker-chip" title="${(w.full || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${w.label}${w.count > 1 ? ' &times;' + w.count : ''}</span>`).join('')}</div>` : ''}`;
    list.appendChild(row);
  });
  $$('button[data-act]', list).forEach(btn => btn.addEventListener('click', () => {
    const i = +btn.dataset.i;
    if (btn.dataset.act === 'rm') { battle.units.splice(i, 1); renderBattle(); return; }
    changeUnit(i, btn.dataset.field, +btn.dataset.delta);
  }));
  const undoBtn = $('#tracker-undo');
  if (battle.undo.length) {
    undoBtn.disabled = false;
    undoBtn.textContent = 'UNDO: ' + battle.undo[battle.undo.length - 1].label;
  } else {
    undoBtn.disabled = true;
    undoBtn.textContent = 'UNDO';
  }
}

function changeUnit(i, field, delta) {
  const u = battle.units[i];
  const old = u[field];
  const nv = Math.max(0, old + delta);
  if (nv === old) return;
  u[field] = nv;
  battle.undo.push({ unit: u, field, delta, label: u.name + ' ' + FIELD_LABELS[field] + ' ' + (delta > 0 ? '+' : '\u2212') + Math.abs(delta) });
  if (battle.undo.length > 50) battle.undo.shift();
  renderBattle();
}

function undoBattle() {
  const a = battle.undo.pop();
  if (!a) return;
  a.unit[a.field] = Math.max(0, a.unit[a.field] - a.delta);
  renderBattle();
}

function battleUnitDefaults(name) {
  const u = UNITS.find(x => x.name === name);
  const w = u && u.models[0] && u.models[0].w ? parseNum(u.models[0].w) : 1;
  return { name, models: 1, wounds: w || 1, broken: 0, suppressed: 0, rattled: 0, wargear: [] };
}

function startFromArmy() {
  if (!roster.length) { flashValidation('Your War Host is empty — add units in the Army Forge first.', true); return; }
  battle.units = roster.map(e => {
    const w = e.unit.models[0] && e.unit.models[0].w ? parseNum(e.unit.models[0].w) : 1;
    return { name: e.unit.name, models: entryModelCount(e), wounds: w || 1, broken: 0, suppressed: 0, rattled: 0, wargear: equippedWargear(e) };
  });
  battle.undo = [];
  renderBattle();
}

function buildTracker() {
  const sel = $('#tracker-add-unit');
  UNITS.forEach(u => sel.add(new Option(u.name, u.name)));
  $('#tracker-from-army').addEventListener('click', startFromArmy);
  $('#tracker-add').addEventListener('click', () => { battle.units.push(battleUnitDefaults(sel.value)); renderBattle(); });
  $('#tracker-undo').addEventListener('click', undoBattle);
  renderBattle();
}

function updateTurn() { $('#turn-display').textContent = 'TURN ' + currentTurn; }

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

// ---- attack resolver ----
function weaponOptions() {
  const opts = [];
  WEAPONS.forEach(w => {
    if (w.profiles && w.profiles.length) {
      w.profiles.forEach(p => opts.push({ label: `${w.name} › ${p.name}`, w: { ...p, section: w.section } }));
    } else if (w.type || w.s) {
      opts.push({ label: w.name, w });
    }
  });
  return opts;
}

function buildResolver() {
  const el = $('#attack-resolver');
  const wopts = weaponOptions();
  el.innerHTML = `
    <div class="resolver-row">
      <label>ATTACKER</label>
      <select id="res-att"></select>
    </div>
    <div class="resolver-row">
      <label>WEAPON</label>
      <select id="res-wep"></select>
    </div>
    <div class="resolver-row">
      <label>TARGET</label>
      <select id="res-tgt"></select>
    </div>
    <div class="resolver-steps" id="res-steps"></div>
    <div class="resolver-result" id="res-result"></div>`;

  const att = $('#res-att'), wep = $('#res-wep'), tgt = $('#res-tgt');
  UNITS.forEach(u => att.add(new Option(u.name, u.name)));
  wopts.forEach((o, i) => wep.add(new Option(o.label, i)));
  UNITS.forEach(u => tgt.add(new Option(u.name, u.name)));
  att.value = 'Tactical Astartes';
  // sensible default weapon: Boltgun if present, else first
  const boltgunIdx = wopts.findIndex(o => o.label === 'Boltgun');
  wep.value = boltgunIdx >= 0 ? boltgunIdx : 0;
  tgt.value = 'Infantry Neophytes';

  [att, wep, tgt].forEach(s => s.addEventListener('change', updateResolver));
  updateResolver();
}

function updateResolver() {
  const att = UNITS.find(u => u.name === $('#res-att').value);
  const tgt = UNITS.find(u => u.name === $('#res-tgt').value);
  const wopts = weaponOptions();
  const w = wopts[+$('#res-wep').value].w;
  const am = att.models[0], tm = tgt.models[0];

  const isMelee = (w.type || '').toLowerCase() === 'melee';
  const baseHit = Math.max(2, isMelee ? parseNum(am.cr) : parseNum(am.sr));
  const hitMod = parseSigned(w.hit);
  const effHit = Math.max(2, baseHit - hitMod);

  let effS;
  const ws = (w.s || '').trim();
  const aS = parseNum(am.s);
  if (/^[+-]\d+$/.test(ws)) effS = aS + parseInt(ws);
  else if (/^\d+$/.test(ws)) effS = parseInt(ws);
  else effS = aS;
  effS = Math.min(20, Math.max(1, effS));
  const tT = Math.min(20, Math.max(1, parseNum(tm.t)));
  const woundTarget = WOUND_CHART[effS - 1][tT - 1];

  const sv = parseNum(tm.sv) || parseNum(tm.av) || 0;
  const ap = parseSigned(w.ap);
  const saveTarget = sv ? Math.max(2, sv - ap) : null;

  const steps = $('#res-steps');
  steps.innerHTML = `
    <div class="resolver-step">
      <span class="step-name">HIT</span>
      <span class="step-target">${isMelee ? 'CR' : 'SR'} ${baseHit}+ ${hitMod ? `(weapon ${hitMod > 0 ? '+' : ''}${hitMod})` : ''} → need</span>
      <span class="step-roll" data-base="${effHit}">${effHit}+</span>
      <button class="px-btn small" data-roll="hit">ROLL</button>
    </div>
    <div class="resolver-step">
      <span class="step-name">WOUND</span>
      <span class="step-target">S${effS} vs T${tT} → need</span>
      <span class="step-roll" data-base="${woundTarget}">${woundTarget}+</span>
      <button class="px-btn small" data-roll="wound">ROLL</button>
    </div>
    ${saveTarget ? `
    <div class="resolver-step">
      <span class="step-name">SAVE</span>
      <span class="step-target">SV ${sv}+ ${ap ? `(AP ${ap})` : ''} → need</span>
      <span class="step-roll" data-base="${saveTarget}">${saveTarget}+</span>
      <button class="px-btn small" data-roll="save">ROLL</button>
    </div>` : ''}`;

  $$('button[data-roll]', steps).forEach(btn => btn.addEventListener('click', () => {
    const rollEl = btn.previousElementSibling;
    const base = +rollEl.dataset.base;
    const r = 1 + Math.floor(Math.random() * 10);
    rollEl.textContent = r;
    rollEl.classList.toggle('hit', r >= base);
    rollEl.classList.toggle('miss', r < base);
  }));

  $('#res-result').innerHTML =
    `<strong>${att.name}</strong> attacks <strong>${tgt.name}</strong> with <strong>${w.name}</strong>: ` +
    `hit on ${effHit}+, wound on ${woundTarget}+${saveTarget ? `, target saves on ${saveTarget}+` : ''}.`;
}

function rollDice(kind) {
  const out = $('#dice-result');
  if (kind === '1d10') {
    out.innerHTML = `${1 + Math.floor(Math.random() * 10)} <span class="rolls">(1D10)</span>`;
  } else if (kind === '2d6') {
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    out.innerHTML = `${a + b} <span class="rolls">(${a} + ${b})</span>`;
  } else {
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    out.innerHTML = `${Math.max(a, b)} <span class="rolls">(kept ${Math.max(a, b)}, dropped ${Math.min(a, b)})</span>`;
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
buildTracker();
$('#budget').addEventListener('change', renderTotals);
renderRoster();