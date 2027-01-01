#!/usr/bin/env python3
"""Rebuild every unit's wargear options in data.js, with each choice priced.

Usage:  python tools/build_wargear.py <path to tinyhammer-codex/data>

The codex repo holds a structured copy of the Drive datasheets (option lines, which
model they apply to, upgrade prices). It is only read, never written.

Price of a choice (the codex's rules):
  new gear - gear given up; "x2" lines double the new gear; Twin-Linked uses the
  weapon's TL cost (else 1.5x, rounded down); Twin is double; Quad is double the
  Twin-Linked cost; a numeric cost note ("5/ea") is a surcharge on top. Upgrades
  (shields, jump packs, standards) cost their datasheet price.
"""
import glob
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Priced rows on the Drive datasheet that the structured copy does not carry.
SUPPLEMENT = {
    'Veteran Astartes': [
        {'id': 'jump-pack', 'name': 'Jump Pack', 'cost': 6, 'per': 'model',
         'text': 'This unit gains Jump Pack and improves its Adv by 4"'},
        {'id': 'storm-shield', 'name': 'Storm Shield', 'cost': 5, 'per': 'model',
         'text': 'All enemy attacks against this model reduce their AP and Strength by 2 each'},
    ],
}


def load(path):
    with open(path, encoding='utf-8') as fh:
        return json.load(fh)


def read_array(src, name):
    i = src.index('=', src.index('const ' + name)) + 1
    while src[i] in ' \r\n':
        i += 1
    value, end = json.JSONDecoder().raw_decode(src[i:])
    return value, i, i + end


class Pricer:
    def __init__(self, codex):
        self.weapons = {}
        for f in (os.path.join(codex, 'core', 'weapons.json'),
                  os.path.join(codex, 'factions', 'astartes', 'weapons.json')):
            data = load(f)
            for w in data if isinstance(data, list) else data['weapons']:
                for name in [w['name'], *w.get('aliases', [])]:
                    self.weapons[name.lower()] = w
        md = open(os.path.join(codex, 'factions', 'astartes', 'rules', '10-astartes.md'),
                  encoding='utf-8').read()
        table = md[md.index('## Special Issue Equipment'):].split('\n## ')[0]
        self.special = {n.strip(): int(c) for n, c in
                        re.findall(r'^\|\s*([A-Z][^|]+?)\s*\|\s*(\d+)\s*\|', table, re.M)}
        assert self.special, 'Special Issue Equipment table not found'

    def find(self, name):
        key = name.lower()
        return self.weapons.get(key) or self.weapons.get(key.rstrip('s'))

    def weapon(self, name):
        """Points for one weapon, or None if it has no listed price."""
        w = self.find(name)
        if w:
            return w.get('cost')
        for prefix, kind in (('Twin-Linked ', 'tl'), ('TL ', 'tl'), ('Twin ', 'twin'), ('Quad ', 'quad')):
            if name.startswith(prefix):
                w = self.find(name[len(prefix):])
                if not w or w.get('cost') is None:
                    return None
                if kind == 'twin':
                    return w['cost'] * 2
                tl = w.get('tlCost') or math.floor(w['cost'] * 1.5)
                return tl * 2 if kind == 'quad' else tl
        return None


def item(part):
    """'2 Lightning Claws' -> (2, 'Lightning Claws'); 'a Jump Pack' -> (1, 'Jump Pack')."""
    part = part.strip().strip('.').strip()
    m = re.match(r'(?:up to )?(\d+)\s*(.+)$', part)
    count, name = (int(m.group(1)), m.group(2)) if m else (1, part)
    name = re.sub(r'^(?:a|an|their|its|it.s)\s+', '', name.strip())
    if name == 'Jump Packs':
        name = 'Jump Pack'
    if name.endswith('Missiles') or name.endswith('Claws'):
        name = name[:-1]
    return count, name


def list_ref(part):
    m = re.search(r'(Twin-Linked )?(?:options?|matched pair)(?: each)? from (?:either )?(?:the )?(.+?) list', part)
    if not m:
        return None
    names = re.split(r',? or (?:the )?', m.group(2))
    return (m.group(1) or ''), [n.strip() for n in names], 'matched pair' in part


class MissingList(Exception):
    """An option line names a weapon list the datasheet does not define."""


def norm_list(name):
    return ' '.join(w.rstrip('s') for w in name.lower().split())


def parse_choices(text, lists):
    """The choices a line offers: each is a list of (count, item name)."""
    lists = {**lists, **{norm_list(k): v for k, v in lists.items()}}
    swap = re.search(r'\bexchanges?\b', text)
    if swap:
        rest = text[swap.end():]
        m = re.search(r'\b(?:with|for)\b:?', rest)
        tail = rest[m.end():]
    else:
        m = re.search(r'\bma[yt] (?:instead )?(?:choose to )?take\b:?|\bupgraded to:', text)
        if not m:
            return []
        tail = text[m.end():]
    tail = tail.split(', to instead')[0].strip()
    menu = bool(re.search(r'of the following|either:|any of the following', tail))
    tail = re.sub(r'^.*?(?:of the following[^:]*:|either:)', '', tail).strip()

    if menu:
        parts = [p for p in re.split(r'[;,]', tail) if p.strip()]
    else:
        parts = [tail]
    choices = []
    for part in parts:
        part = re.sub(r'^\s*or\s+', '', part.strip())
        ref = list_ref(part)
        if ref:
            prefix, names, pair = ref
            for name in names:
                if name == 'Special Issue Equipment':
                    choices.append('SPECIAL')
                    continue
                key_name = name if name in lists else norm_list(name)
                if key_name not in lists:
                    raise MissingList(name)
                count = 2 if pair or 'Sponsons' in name else 1
                choices += [[(count, prefix + p) for p in entry.split(' & ')] for entry in lists[key_name]]
        elif re.search(r' and | & |, ', part):
            choices.append([item(p) for p in re.split(r' and | & |, ', part)])
        else:
            choices.append([item(part)])
    return choices


def given_up(text, equipment):
    """The gear a swap line takes away, as (count, name)."""
    m = re.search(r'\bexchanges?\b(.*?)\b(?:with|for)\b', text)
    if not m:
        return []
    seg = m.group(1)
    found = [(int(c), n.strip()) for c, n in
             re.findall(r'(\d+)\s+((?:Twin-Linked )?[A-Z][A-Za-z\-]*(?: [A-Z][A-Za-z\-]*)*)', seg)]
    if not found:
        return []
    if re.search(r'\bor\b', seg) and 'and/or' not in seg:  # one of several: the first the model carries
        have = {n.lower() for n, _ in equipment}
        for c, n in found:
            if n.lower() in have:
                return [(c, n)]
        return found[:1]
    return found


def label_of(bundle):
    return ' + '.join(f'{c}× {n}' if c > 1 else n for c, n in bundle)


def build_unit(sheet, pricer, problems):
    name = sheet['name']
    models = [m['name'] for m in sheet['models']]
    upgrades = sheet.get('upgrades', []) + SUPPLEMENT.get(name, [])
    lists = sheet.get('lists', {})
    used_upgrades = set()
    swaps = armour_variants(sheet)
    out, seen = [], set()
    ratio_group = None
    unit_swap = None  # key of the whole-unit "lightning claws -> fist + bolter" toggle

    def equipment_of(profiles):
        rows = []
        for p in profiles:
            base = next((m.get('variantOf') for m in sheet['models'] if m['name'] == p), None)
            for i in sheet['equipment'].get(p) or sheet['equipment'].get(base, []):
                rows.append((i['name'], i['count']))
        return rows

    def upgrade_for(uname, profiles):
        rows = [u for u in upgrades if u['name'] == uname]
        for u in rows:
            if set(u.get('appliesTo') or models) & set(profiles):
                return u
        return None

    for raw in sheet['options']:
        text = raw['text']
        note = raw.get('costNote', '')
        profiles = raw.get('appliesTo') or models
        # A line tagged for both a model and its armour variants is an armour line
        # (the structured copy tags the Veteran Sergeant's Terminator lines this way).
        armoured = [p for p in profiles if p in swaps]
        if armoured and 'upgraded' not in text:
            profiles = [p for p in profiles if p not in swaps.values()]
        subject = None
        if re.search(r'\bThe Sergeant\b', text):
            subject = 'Sergeant'
        elif 'Servitor' in text:
            subject = 'Servitor'
        elif 'Tarantula Sentry Turret' in text and 'exchange' in text:
            subject = 'Tarantula'
        elif m := re.match(r'Every (\w+ Neophyte)', text):
            subject = m.group(1)
        elif 'Venerable Dreadnought may' in text:
            subject = 'Venerable'
        if subject:
            profiles = [p for p in models if subject in p]
            assert profiles, f'{name}: no "{subject}" model for: {text}'

        if re.search(r'may include up to|may be upgraded to 1 of the following: \w+ (?:%s)'
                     % name.replace('Astartes ', ''), text) or 'upgraded to: 1 Venerable' in text:
            continue  # squad size and armour variants are handled by the model controls
        dedupe = (text, note, tuple(profiles))
        if dedupe in seen:
            continue
        seen.add(dedupe)
        key = f'o{len(out)}'
        opt = {'key': key, 'text': text, 'kind': 'pick'}
        if set(profiles) != set(models):
            opt['for'] = profiles

        if text.rstrip().endswith('to one of the following:'):
            m = re.search(r'For every (\d+) models.*?(\d+) ', text)
            ratio_group = {'ratio': [int(m.group(1)), int(m.group(2))], 'group': key}
            opt['kind'] = 'note'
            out.append(opt)
            continue
        if 'Dedicated Transport' in text:
            opt['kind'] = 'transport'
            opt['choices'] = [{'label': item(p)[1]} for p in text.split(':')[-1].split(';')]
            out.append(opt)
            ratio_group = None
            continue

        # how many times it can be taken
        if ratio_group and text.startswith('This model'):
            opt.update(ratio_group)
        else:
            ratio_group = None
        if m := re.match(r'For every (\d+) models in the unit, (?:up to )?(\d+)', text):
            opt['ratio'] = [int(m.group(1)), int(m.group(2))]
        elif m := re.match(r'Up to (\d+)', text):
            opt['cap'] = int(m.group(1))
        elif text.startswith('A single model'):
            opt['cap'] = 1
        if re.search(r'entire unit|Jump Packs', text):
            opt['each'] = True

        equipment = equipment_of(profiles)
        try:
            choices = parse_choices(text, lists)
        except MissingList as missing:
            problems.append(f'{name}: the datasheet has no "{missing}" list ({text[:60]})')
            opt['kind'] = 'note'
            opt['missing'] = str(missing)
            out.append(opt)
            continue
        give = given_up(text, equipment)
        if 'any of their' in text:
            counts = dict(equipment)
            opt['n'] = max(counts.get(n, 1) for _, n in give) if give else 1
        if m := re.search(r'up to (\d+) (?:of the following|options?|Hunter-Killer)', text):
            opt['n'] = int(m.group(1))
        if 'any of the following' in text:
            opt['n'] = len(choices)
            opt['distinct'] = True
        if 'Special Issue Equipment' in text:
            opt['distinct'] = True

        # "1 Assault Cannon and/or 1 Missile Launcher": one line per item given up
        gives = [[g] for g in give] if 'and/or' in text else [give]
        for gi, give in enumerate(gives):
            o = dict(opt)
            if gi:
                o['key'] = f'o{len(out)}'
            if len(gives) > 1:
                o['slot'] = give[0][1]
                o.pop('n', None)
            given = sum(c * (pricer.weapon(n) or 0) for c, n in give)
            surcharge = None
            if m := re.fullmatch(r'\s*\+?(\d+)\s*(?:/\s*ea)?\s*', note):
                surcharge = int(m.group(1))
            if note == 'x2':
                o['x2'] = True
            priced = []
            for bundle in choices:
                if bundle == 'SPECIAL':
                    terminator = all(p.split()[0] in ('Cataphractii', 'Indomitus', 'Tartaros') for p in profiles)
                    priced += [{'label': n, 'pts': c} for n, c in pricer.special.items()
                               if not (terminator and n == 'Combat Shield')]
                    continue
                ups = [upgrade_for(n, profiles) for _, n in bundle]
                if all(ups):
                    used_upgrades.update(id(u) for u in ups)
                    pts = sum(u['cost'] for u in ups) + (surcharge or 0)
                else:
                    costs = [pricer.weapon(n) for _, n in bundle]
                    if all(c is not None for c in costs):
                        new = sum(c * cost for (c, _), cost in zip(bundle, costs))
                        pts = new * (2 if note == 'x2' else 1) - given + (surcharge or 0)
                    else:
                        pts = surcharge
                if pts is None:
                    problems.append(f'{name}: no price for "{label_of(bundle)}" ({text[:60]})')
                priced.append({'label': label_of(bundle), 'pts': pts})
            assert priced, f'{name}: nothing to choose in: {text}'
            o['choices'] = priced
            if text.startswith('The entire unit may exchange their 2 Lightning Claws'):
                unit_swap = o['key']
                o['each'] = True
            elif unit_swap:
                if re.search(r'Power Fist|Storm Bolter|Heavy Weapons|Cyclone', text):
                    o['requires'] = unit_swap
            out.append(o)

    # the single-claw lines no longer apply once the whole unit has handed its claws in
    if unit_swap:
        for o in out:
            if o['text'].startswith('Any model may exchange 1 Lightning Claw'):
                o['unless'] = unit_swap

    # upgrades no option line names get their own row
    rest = [u for u in upgrades if id(u) not in used_upgrades]
    grouped = {}
    for u in rest:
        group = re.sub(r' Level \d+$', '', u['name'])
        grouped.setdefault((group, tuple(u.get('appliesTo') or models)), []).append(u)
    for (group, profiles), rows in grouped.items():
        o = {'key': f'o{len(out)}', 'kind': 'pick',
             'text': f"{group}: {rows[0]['text']}" if len(rows) == 1 else f'{group} (choose one level)',
             'choices': [{'label': u['name'], 'pts': u['cost']} for u in rows]}
        if set(profiles) != set(models):
            o['for'] = list(profiles)
        if rows[0]['per'] == 'unit':
            o['cap'] = 1
        out.append(o)
    return out


def armour_variants(sheet):
    """Models that replace the base model (the others with variantOf are extra bodies)."""
    swaps = {}
    for o in sheet['options']:
        m = re.search(r'may be upgraded to(?: 1 of the following)?:(.*)$', o['text'])
        if not m:
            continue
        for part in m.group(1).split(','):
            vname = item(part)[1]
            model = next((x for x in sheet['models'] if x['name'] == vname), None)
            if model:
                swaps[vname] = model['variantOf']
    return swaps


def main():
    codex = sys.argv[1]
    pricer = Pricer(codex)
    sheets = {d['name']: d for d in map(load, glob.glob(
        os.path.join(codex, 'factions', 'astartes', 'units', '*.json')))}
    path = os.path.join(ROOT, 'data.js')
    src = open(path, encoding='utf-8', newline='').read()
    units, start, end = read_array(src, 'UNITS')
    assert {u['name'] for u in units} == set(sheets), 'unit names differ from the codex'
    problems = []
    for u in units:
        sheet = sheets[u['name']]
        swaps = armour_variants(sheet)
        for m in u['models']:
            m.pop('swapFor', None)
            if m['name'] in swaps:
                m['swapFor'] = swaps[m['name']]
        u['wargear'] = build_unit(sheet, pricer, problems)
        u['weaponLists'] = sheet.get('lists', {})
    text = json.dumps(units, ensure_ascii=False, indent=1)
    if '\r\n' in src:
        text = text.replace('\n', '\r\n')
    open(path, 'w', encoding='utf-8', newline='').write(src[:start] + text + src[end:])
    print(f'{len(units)} units, {sum(len(u["wargear"]) for u in units)} option rows')
    print(f'{len(problems)} choices without a listed price:')
    for p in problems:
        print('  ' + p)


if __name__ == '__main__':
    main()
