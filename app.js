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

let roster = []; // {unit, counts:[], picks:{optionKey:[choiceIndex]}, open:bool}

function unitDefaultCounts(u) { return u.models.map(m => m.min); }
function unitDefaultPoints(u) { return unitDefaultCounts(u).reduce((s, c, i) => s + c * u.models[i].pts, 0); }
function entryModelCount(e) { return e.counts.reduce((s, c) => s + c, 0); }
function profileCount(e, opt) {
  return e.unit.models.reduce((s, m, i) => s + (!opt.for || opt.for.includes(m.name) ? e.counts[i] : 0), 0);
}
function picksOf(e, key) { return e.picks[key] || []; }
// Is the option on the table at all for this loadout?
function optAvailable(e, opt) {
  if (opt.requires && !picksOf(e, opt.requires).length) return false;
  if (opt.unless && picksOf(e, opt.unless).length) return false;
  return profileCount(e, opt) > 0;
}
// How many times the unit may take it right now.
function optMax(e, opt) {
  if (opt.kind !== 'pick' || !optAvailable(e, opt)) return 0;
  if (opt.each) return 1;
  let max = profileCount(e, opt) * (opt.n || 1);
  if (opt.ratio) {
    let allowed = Math.floor(entryModelCount(e) / opt.ratio[0]) * opt.ratio[1];
    if (opt.group) {
      e.unit.wargear.forEach(o => { if (o.group === opt.group && o.key !== opt.key) allowed -= picksOf(e, o.key).length; });
    }
    max = Math.min(max, Math.max(0, allowed));
  }
  if (opt.cap !== undefined) max = Math.min(max, opt.cap);
  return max;
}
// Drop picks the unit can no longer take (after model counts or armour change).
function prunePicks(e) {
  e.unit.wargear.forEach(o => {
    if (!e.picks[o.key]) return;
    const picks = e.picks[o.key].filter(i => o.choices && o.choices[i]).slice(0, optMax(e, o));
    if (picks.length) e.picks[o.key] = picks; else delete e.picks[o.key];
  });
}
function entryPoints(e) {
  let pts = e.counts.reduce((s, c, i) => s + c * e.unit.models[i].pts, 0);
  e.unit.wargear.forEach(o => {
    const times = o.each ? profileCount(e, o) : 1;
    picksOf(e, o.key).forEach(i => { pts += ((o.choices[i] && o.choices[i].pts) || 0) * times; });
  });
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
  roster.push({ unit: u, counts: unitDefaultCounts(u), picks: {}, open: true });
  renderRoster();
  // scroll the new card into view
  const cards = $$('#roster-list .roster-card');
  if (cards.length) cards[cards.length - 1].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
function priceLabel(pts, opt) {
  if (pts === null || pts === undefined) return 'no price listed';
  if (!pts) return 'free';
  return (pts > 0 ? '+' : '\u2212') + Math.abs(pts) + ' pts' + (opt && opt.each ? '/model' : '');
}

// Indices of the armour variants that replace model r.
function variantsOf(u, r) {
  return u.models.map((m, i) => (m.swapFor === u.models[r].name ? i : -1)).filter(i => i >= 0);
}

function modelRows(e) {
  const u = e.unit;
  const stepper = (r, count, canDown, canUp) => `<span class="stepper">
      <button class="px-btn" data-act="m-down" data-row="${r}" ${canDown ? '' : 'disabled'}>\u2212</button>
      <span class="count">${count}</span>
      <button class="px-btn" data-act="m-up" data-row="${r}" ${canUp ? '' : 'disabled'}>+</button>
    </span>`;
  return u.models.map((m, r) => {
    const variants = variantsOf(u, r);
    // a single character in a choice of armour: one dropdown
    if (variants.length && m.max === 1) {
      const chosen = [r, ...variants].find(i => e.counts[i] > 0);
      return `<div class="model-row"><select class="wg-item armour" data-act="armour" data-row="${r}">
        ${[r, ...variants].map(i => `<option value="${i}" ${i === chosen ? 'selected' : ''}>${u.models[i].name} \u2014 ${u.models[i].pts} pts</option>`).join('')}
      </select></div>`;
    }
    if (m.swapFor) {
      const base = u.models.findIndex(x => x.name === m.swapFor);
      if (u.models[base].max === 1) return '';
      return `<div class="model-row"><span class="m-name">${m.name}</span><span class="m-info">replaces 1 ${m.swapFor} \u00b7 ${m.pts} pts</span>
        ${stepper(r, e.counts[r], e.counts[r] > 0, e.counts[base] > 0 && e.counts[r] < m.max)}</div>`;
    }
    const total = e.counts[r] + variants.reduce((s, i) => s + e.counts[i], 0);
    const fixed = m.min === m.max && !variants.length;
    const ctrl = fixed ? `<span class="count">\u00d7${e.counts[r]}</span>`
      : stepper(r, e.counts[r], variants.length ? total > m.min && e.counts[r] > 0 : e.counts[r] > m.min, total < m.max);
    const range = fixed ? '' : `<span class="m-info">${m.min === 0 ? 'optional \u00b7 ' : ''}${m.pts} pts/ea \u00b7 max ${m.max}</span>`;
    return `<div class="model-row"><span class="m-name">${m.name}</span>${range}${ctrl}</div>`;
  }).join('');
}

function changeModel(e, r, delta) {
  const m = e.unit.models[r];
  if (m.swapFor) { // upgrading converts a base model, downgrading gives it back
    e.counts[e.unit.models.findIndex(x => x.name === m.swapFor)] -= delta;
  }
  e.counts[r] += delta;
}

function optionRow(e, opt) {
  const text = `<span class="wg-text">${opt.text}</span>${opt.x2 ? '<span class="wg-x2" title="The gear taken through this option costs double">x2</span>' : ''}`;
  if (opt.kind === 'note') {
    const missing = opt.missing ? ` <em>(the datasheet has no ${opt.missing} list)</em>` : '';
    return profileCount(e, opt) ? `<div class="wg-row note"><span class="wg-text">${opt.text}${missing}</span></div>` : '';
  }
  if (opt.kind === 'transport') {
    const buttons = opt.choices.map(c => {
      const t = UNITS.find(x => x.name === c.label || x.name === c.label + ' APC');
      return t ? `<button class="px-btn small" data-act="transport" data-name="${esc(t.name)}">+ ${t.name} \u00b7 ${unitDefaultPoints(t)} pts</button>` : '';
    }).join('');
    return `<div class="wg-row free"><div class="wg-free-body">${text}<div class="wg-picks">${buttons}</div></div></div>`;
  }
  if (!optAvailable(e, opt)) return '';
  const picks = picksOf(e, opt.key);
  const max = optMax(e, opt);
  const slot = opt.slot ? ` <em>(replacing ${opt.slot})</em>` : '';
  const single = opt.choices.length === 1;
  const price = opt.choices.every(c => c.pts === opt.choices[0].pts) ? `<span class="wg-cost">${priceLabel(opt.choices[0].pts, opt)}</span>` : '';
  const select = (value, k, none) => `<select class="wg-item" data-act="wg-item" data-key="${opt.key}" data-k="${k}">
      ${none ? '<option value="">\u2014 none \u2014</option>' : ''}
      ${opt.choices.map((c, i) => {
        const used = opt.distinct && i !== value && picks.filter(p => p === i).length >= profileCount(e, opt);
        return `<option value="${i}" ${i === value ? 'selected' : ''} ${used ? 'disabled' : ''}>${esc(c.label)} \u00b7 ${priceLabel(c.pts, opt)}</option>`;
      }).join('')}
    </select>`;
  let control = '', extra = '';
  if (max <= 1 && single) {
    const on = picks.length > 0;
    control = `<button class="wg-toggle ${on ? 'on' : ''}" data-act="wg-toggle" data-key="${opt.key}" ${max ? '' : 'disabled'} title="${on ? 'Equipped \u2014 click to remove' : 'Click to equip this option'}">${on ? '\u2713' : ''}</button>`;
  } else if (max === 1) {
    extra = select(picks.length ? picks[0] : -1, 0, true);
  } else {
    control = `<span class="stepper">
      <button class="px-btn" data-act="wg-down" data-key="${opt.key}" ${picks.length ? '' : 'disabled'}>\u2212</button>
      <span class="count">${picks.length}/${max}</span>
      <button class="px-btn" data-act="wg-up" data-key="${opt.key}" ${picks.length < max ? '' : 'disabled'}>+</button>
    </span>`;
    if (!single) extra = picks.map((p, k) => select(p, k, false)).join('');
  }
  const full = !max && !picks.length ? ' <em>(limit reached)</em>' : '';
  return `<div class="wg-row free ${picks.length ? 'on' : ''}">
    ${control}
    <div class="wg-free-body">
      <div class="wg-text-line">${text}${slot}${full}${price}</div>
      ${extra ? `<div class="wg-picks">${extra}</div>` : ''}
    </div>
  </div>`;
}

function renderRoster() {
  const list = $('#roster-list');
  const empty = $('#roster-empty');
  list.innerHTML = '';
  empty.style.display = roster.length ? 'none' : '';

  roster.forEach((e, idx) => {
    const u = e.unit;
    prunePicks(e);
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

    body.innerHTML = `<div class="section-label">Models</div>${modelRows(e)}`;
    const rows = u.wargear.map(o => optionRow(e, o)).join('');
    if (rows) body.innerHTML += `<div class="section-label">Wargear</div>${rows}`;

    // wire controls
    $$('button[data-act]', body).forEach(btn => btn.addEventListener('click', () => {
      const { act, key } = btn.dataset;
      if (act === 'transport') { addUnit(UNITS.find(x => x.name === btn.dataset.name)); return; }
      if (act === 'm-down') changeModel(e, +btn.dataset.row, -1);
      else if (act === 'm-up') changeModel(e, +btn.dataset.row, 1);
      else if (act === 'wg-toggle') e.picks[key] = picksOf(e, key).length ? [] : [0];
      else if (act === 'wg-down') e.picks[key] = picksOf(e, key).slice(0, -1);
      else if (act === 'wg-up') {
        const opt = u.wargear.find(o => o.key === key);
        const picks = picksOf(e, key);
        const next = opt.distinct
          ? opt.choices.findIndex((c, i) => picks.filter(p => p === i).length < profileCount(e, opt))
          : (picks.length ? picks[picks.length - 1] : 0);
        e.picks[key] = [...picks, Math.max(0, next)];
      }
      renderRoster();
    }));
    $$('select[data-act]', body).forEach(sel => sel.addEventListener('change', () => {
      if (sel.dataset.act === 'armour') {
        const r = +sel.dataset.row;
        [r, ...variantsOf(u, r)].forEach(i => { e.counts[i] = i === +sel.value ? 1 : 0; });
      } else {
        const picks = [...picksOf(e, sel.dataset.key)];
        if (sel.value === '') picks.splice(+sel.dataset.k, 1);
        else picks[+sel.dataset.k] = +sel.value;
        e.picks[sel.dataset.key] = picks;
      }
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
  saveState();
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

  if (u.wargear.length) {
    html += '<h4>Wargear options</h4><ul>' + u.wargear.map(o => {
      const prices = o.kind === 'pick'
        ? o.choices.map(c => `${o.choices.length > 1 ? c.label + ' ' : ''}${priceLabel(c.pts, o)}`).join(', ') : '';
      return `<li>${o.text}${prices ? ` <em>(${prices})</em>` : ''}</li>`;
    }).join('') + '</ul>';
  }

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

// What a roster entry has taken, for the tracker: armour variant, then each chosen item.
function equippedWargear(e) {
  const out = [];
  e.unit.models.forEach((m, i) => {
    if (m.swapFor && e.counts[i]) out.push({ label: m.name, count: e.counts[i], full: 'Replaces ' + m.swapFor });
  });
  e.unit.wargear.forEach(o => {
    const counts = new Map();
    picksOf(e, o.key).forEach(i => counts.set(i, (counts.get(i) || 0) + 1));
    counts.forEach((count, i) => out.push({ label: o.choices[i].label, count, full: o.text }));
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
  saveState();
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
    const first = e.unit.models.find((m, i) => e.counts[i] > 0) || e.unit.models[0];
    const w = first && first.w ? parseNum(first.w) : 1;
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

function updateTurn() { $('#turn-display').textContent = 'TURN ' + currentTurn; saveState(); }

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
  const noWound = cannotWound(effS, tT);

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
    ${noWound ? `
    <div class="resolver-step">
      <span class="step-name">WOUND</span>
      <span class="step-target">S${effS} vs T${tT}</span>
      <span class="step-roll miss">cannot wound</span>
    </div>` : `
    <div class="resolver-step">
      <span class="step-name">WOUND</span>
      <span class="step-target">S${effS} vs T${tT} → need</span>
      <span class="step-roll" data-base="${woundTarget}">${woundTarget}+</span>
      <button class="px-btn small" data-roll="wound">ROLL</button>
    </div>`}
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
    `hit on ${effHit}+, ${noWound ? 'cannot wound' : `wound on ${woundTarget}+`}${saveTarget ? `, target saves on ${saveTarget}+` : ''}.`;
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

// Per the rules an attack cannot wound when the defender's Toughness exceeds the
// attacker's Strength by 7 or more — those cells are marked, not rolled.
function cannotWound(s, t) { return (t - s) >= 7; }

function buildWoundTable() {
  const table = $('#wound-table');
  let html = '<tr><th>S\\T</th>' + Array.from({ length: 20 }, (_, i) => `<th>${i + 1}</th>`).join('') + '</tr>';
  for (let s = 1; s <= 20; s++) {
    html += `<tr><th>${s}</th>` + Array.from({ length: 20 }, (_, t) => {
      const tt = t + 1, nw = cannotWound(s, tt);
      return `<td data-s="${s}" data-t="${tt}"${nw ? ' class="nw" title="cannot wound"' : ''}>${nw ? '&mdash;' : WOUND_CHART[s - 1][t]}</td>`;
    }).join('') + '</tr>';
  }
  table.innerHTML = html;
}

function updateWound() {
  const s = parseInt($('#wound-s').value), t = parseInt($('#wound-t').value);
  if (cannotWound(s, t)) {
    $('#wound-result').textContent = `S${s} vs T${t} → cannot wound`;
  } else {
    const target = WOUND_CHART[s - 1][t - 1];
    $('#wound-result').textContent = `S${s} vs T${t} → wound on ${target}+`;
  }
  $$('#wound-table td').forEach(td => {
    const ds = parseInt(td.dataset.s), dt = parseInt(td.dataset.t);
    td.classList.toggle('hl', ds === s && dt === t);
    td.classList.toggle('rowhl', ds === s);
  });
}

// ---------- persistence ----------
function saveState() {
  try {
    localStorage.setItem('tinyhammer-v2', JSON.stringify({
      roster: roster.map(e => ({ name: e.unit.name, counts: e.counts, picks: e.picks, open: e.open })),
      battle: { units: battle.units, turn: currentTurn },
      budget: $('#budget') ? $('#budget').value : null,
    }));
  } catch (err) { /* storage unavailable */ }
}
function loadState() {
  let data = null;
  try { data = JSON.parse(localStorage.getItem('tinyhammer-v2')); } catch (err) { data = null; }
  if (!data) return;
  if (Array.isArray(data.roster)) {
    roster = data.roster.map(s => {
      const u = UNITS.find(x => x.name === s.name);
      return u ? { unit: u, counts: s.counts || unitDefaultCounts(u), picks: s.picks || {}, open: s.open !== false } : null;
    }).filter(Boolean);
  }
  if (data.battle) {
    if (Array.isArray(data.battle.units)) battle.units = data.battle.units;
    if (typeof data.battle.turn === 'number') currentTurn = data.battle.turn;
  }
  if (data.budget && $('#budget')) $('#budget').value = data.budget;
}

// ---------- init ----------
loadState();
buildCodex();
buildCatalog();
buildBattle();
buildTracker();
$('#budget').addEventListener('change', renderTotals);
renderRoster();
updateTurn();
window.addEventListener('beforeunload', saveState);