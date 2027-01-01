// Army Forge wargear checks. Run: node tools/test_wargear.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
// Load the data plus only the pure points/limit functions from app.js.
const pure = app.slice(app.indexOf('function unitDefaultCounts'), app.indexOf('function buildCatalog'));
const ctx = { roster: [] };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8').replace(/^const /gm, 'var ') + pure, ctx);
const { UNITS, WEAPONS } = ctx;

const unit = name => UNITS.find(u => u.name === name);
const entry = (name, change = {}) => {
  const u = unit(name);
  const e = { unit: u, counts: ctx.unitDefaultCounts(u), picks: {} };
  Object.entries(change).forEach(([model, n]) => { e.counts[u.models.findIndex(m => m.name === model)] = n; });
  return e;
};
const option = (e, start, choice) => e.unit.wargear.find(o =>
  o.text.startsWith(start) && (!choice || (o.choices || []).some(c => c.label === choice)) && ctx.optAvailable(e, o));
const take = (e, o, label, times = 1) => {
  const i = o.choices.findIndex(c => c.label === label);
  assert(i >= 0, `${label} is not offered by: ${o.text}`);
  e.picks[o.key] = [...(e.picks[o.key] || []), ...Array(times).fill(i)];
};
const added = (e, fn) => { const before = ctx.entryPoints(e); fn(); return ctx.entryPoints(e) - before; };

let passed = 0;
const test = (name, fn) => { fn(); passed++; };

test('a swap costs the new gear minus the gear given up', () => {
  const e = entry('Tactical Astartes');
  const heavy = option(e, 'This model exchanges', 'Plasma Cannon');
  assert.strictEqual(added(e, () => take(e, heavy, 'Plasma Cannon')), 10 - 3);
  assert.strictEqual(added(e, () => take(e, option(e, 'This model exchanges', 'Multi-Melta'), 'Multi-Melta')) > 0, true);
});

test('x2 doubles the new gear', () => {
  const e = entry('Astartes Praetor');
  const o = e.unit.wargear.find(x => x.x2 && x.choices.some(c => c.label === 'Power Fist') && ctx.optAvailable(e, x));
  assert.strictEqual(added(e, () => take(e, o, 'Power Fist')), 2 * 7 - 3);
});

test('2-per-5 is shared across the three specialist lines', () => {
  const e = entry('Tactical Astartes');           // 5 models
  const heavy = option(e, 'This model exchanges', 'Plasma Cannon');
  const special = option(e, 'This model exchanges', 'Meltagun');
  assert.strictEqual(ctx.optMax(e, heavy), 2);
  take(e, heavy, 'Lascannon', 2);
  assert.strictEqual(ctx.optMax(e, special), 0);
});

test('"any model" options go up to one per model and are priced each', () => {
  const e = entry('Tactical Astartes', { 'Tactical Astartes': 9 });
  const o = option(e, 'Any model in the unit may exchange their 1 Boltgun with 1 of');
  assert.strictEqual(ctx.optMax(e, o), 10);
  assert.strictEqual(added(e, () => take(e, o, 'Chainsword', 10)), 10 * (2 - 3));
});

test('picks are dropped when the unit shrinks', () => {
  const e = entry('Tactical Astartes', { 'Tactical Astartes': 9 });
  const o = option(e, 'Any model in the unit may exchange their 1 Boltgun with 1 of');
  take(e, o, 'Chainsword', 10);
  e.counts[0] = 4;
  ctx.prunePicks(e);
  assert.strictEqual(e.picks[o.key].length, 5);
});

test('armour variants get their own options and prices', () => {
  const e = entry('Astartes Praetor', { 'Astartes Praetor': 0, 'Indomitus Praetor': 1 });
  assert.strictEqual(ctx.entryPoints(e), 110);
  assert(!option(e, 'This model may choose to exchange their 1 Bolt Pistol'), 'power-armour line must be hidden');
  assert.strictEqual(added(e, () => take(e, option(e, 'This model may exchange either', 'Storm Shield'), 'Storm Shield')), 12);
});

test('the Veteran Sergeant offers Terminator lines only in Terminator armour', () => {
  const e = entry('Veteran Sergeant');
  assert(!option(e, 'This model may exchange their 1 Power Fist'));
  assert(option(e, 'This model may choose to exchange their 1 Chainsword'));
});

test('upgrades and standards use their datasheet price', () => {
  const v = entry('Veteran Sergeant');
  assert.strictEqual(added(v, () => take(v, option(v, 'This model may choose to exchange', 'Standard of War'), 'Standard of War')), 30);
  const t = entry('Tactical Astartes');
  assert.strictEqual(added(t, () => take(t, option(t, 'If this unit does not take any Heavy', 'Siege Shield'), 'Siege Shield', 5)), 25);
  const a = entry('Veteran Astartes');
  assert.strictEqual(added(a, () => take(a, option(a, 'If this unit does not take any option', 'Jump Pack'), 'Jump Pack')), 6 * 3);
});

test('whole-unit claw swap unlocks the fist and bolter lines', () => {
  const e = entry('Cataphractii Terminators');
  assert(!option(e, 'Any model may exchange their 1 Storm Bolter'));
  take(e, option(e, 'The entire unit may exchange'), 'Power Fist + Storm Bolter');
  assert(option(e, 'Any model may exchange their 1 Storm Bolter'));
  assert(!option(e, 'Any model may exchange 1 Lightning Claw'));
});

test('no dropdown lists an instruction as if it were gear', () => {
  UNITS.forEach(u => u.wargear.forEach(o => (o.choices || []).forEach(c => {
    assert(!/option from|following|;|\blist\b/i.test(c.label), `${u.name}: junk choice "${c.label}"`);
  })));
});

test('every choice that is a listed weapon has a price', () => {
  const names = new Set(WEAPONS.map(w => w.name));
  UNITS.forEach(u => u.wargear.forEach(o => (o.choices || []).forEach(c => {
    if (o.kind === 'pick' && names.has(c.label)) assert(c.pts !== null, `${u.name}: ${c.label} unpriced`);
  })));
});

test('Indomitus Chaplain costs 68', () => {
  assert.strictEqual(unit('Astartes Chaplain').models.find(m => m.name === 'Indomitus Chaplain').pts, 68);
});

console.log(`${passed} tests passed`);
