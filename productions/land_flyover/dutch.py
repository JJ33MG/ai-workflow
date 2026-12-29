"""The film and the sheet in Dutch (`--lang nl` on be_order.py and nl_order.py; default is English, which this file never touches).

use('BE') or use('NL') puts the Dutch texts in the place of the English ones in be_flanders.py or nl_pdok.py, for this
process only: the moments, the credits, the check of each figure, the sheet's rows, its title and its disclaimer. Flanders
gets Flemish terms (gewestplan, RUP, kadasterplan, bodemattest), the Netherlands Dutch ones (bestemmingsplan, kadastrale
kaart, NAP, waterschap): every official term as its own register names it.

Nothing here reads a figure that the English text does not have: figure_issues() rebuilds the English texts from the same
facts.json and compares every number, moment by moment and row by row. english_left() finds English that stayed behind.
qa.py runs both on every Dutch order. Pure, no network."""
import re
import subprocess
import time
from collections import Counter

import be_flanders as be
import nl_pdok as nl
import sheet_english as en

MONTHS = ('januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december')
MONTHS_EN = ('jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec')
count = lambda n, w: f"{n} {w if n == 1 else w + 'en'}"
DATE = None             # the day the data was asked (the order script sets it from the kept shapes); None = today
EN = {'BE': {}, 'NL': {}}       # the English functions that use() replaced
SWAP = ('moments', 'credits_v2', 'fact_check', 'sheet_rows', 'sheet_meta')
GONE = 'Niet beschikbaar op de dag dat deze fiche gemaakt is.'
FREE = 'Gratis open data licentie Vlaanderen'


# =================================================================== numbers and names
def num(x, d=0):
    """1186.3 -> '1.186', 2.734 with d=2 -> '2,73'."""
    return f'{x:,.{d}f}'.replace(',', '\0').replace('.', ',').replace('\0', '.')


def area(m2):
    return f'{num(m2 / 10000, 2)} ha' if m2 >= 10000 else f'{num(round(m2))} m²'


def area_long(m2):
    n = round(m2)
    ha, a, ca = n // 10000, n % 10000 // 100, n % 100
    return f"{num(n)} m² ({f'{ha} ha ' if ha else ''}{a} a {ca:02d} ca)"


def dist(m):
    if m >= 1000:
        return f'{num(m / 1000, 1)} km'
    return f'{round(m)} m' if m < 10 else f'{round(m / 5) * 5} m'


pct = be.pct


def day(t=None):
    """'26 december 2026' from a time stamp, an ISO date or nothing (today)."""
    if isinstance(t, str):
        m = re.match(r'(\d{4})-(\d\d)-(\d\d)', t)
        return f'{int(m[3])} {MONTHS[int(m[2]) - 1]} {m[1]}' if m else t
    s = time.localtime(t)
    return f'{s.tm_mday} {MONTHS[s.tm_mon - 1]} {s.tm_year}'


def cap(t):
    return t[:1].upper() + t[1:]


def streets(names):
    """'Gavelink en de Zijpgrachtstraat': only names that end in a common noun of the de-class get 'de'."""
    return ' en '.join(('de ' if re.search(r'(?:straat|weg|laan|dijk|kade|steeg|gracht|dreef|baan)$', n, re.I) and ' ' not in n else '') + n for n in names)


PROVINCE = {'Antwerp': 'Antwerpen', 'Flemish Brabant': 'Vlaams-Brabant', 'West Flanders': 'West-Vlaanderen', 'East Flanders': 'Oost-Vlaanderen', 'Limburg': 'Limburg'}


def province(p):
    return PROVINCE.get(p, p)


def school_kind(s):
    t = be.school_kind(s)
    return {'Middle school': 'Middenschool', 'High school': 'Secundaire school', 'Secondary school': 'Secundaire school', 'Primary school': 'Basisschool', 'Nursery school': 'Kleuterschool'}.get(t, 'School')


def _listed(items, fmt, none):
    if items is None:
        return GONE
    return '; '.join(fmt(i) for i in items[:3]) + (f' (+{len(items) - 3} andere)' if len(items) > 3 else '') if items else none


# =================================================================== Flanders
NOT_SCORE = 'Dit is niet de officiële P-score of G-score.'
BE_HEAD = {     # the big line of a card where the plan's own name is too long for it; the sentence always has the full name
    'landschappelijk waardevolle agrarische gebieden': 'Agrarisch gebied',
    'woongebieden met landelijk karakter': 'Landelijk woongebied',
    'woongebieden met cultureel, historische en/of esthetische waarde': 'Woongebied',
    'woongebieden met culturele, historische en/of esthetische waarde': 'Woongebied',
    'gebieden voor gemeenschapsvoorzieningen en openbaar nut': 'Openbaar nut',
    'natuurgebieden met wetenschappelijke waarde of natuurreservaten': 'Natuurreservaat',
}
BE_PLAIN = {
    'woongebieden': 'Bestemd voor wonen.',
    'woongebieden met landelijk karakter': 'Bestemd voor wonen en voor landbouw.',
    'woonparken': 'Bestemd voor wonen op grote, groene percelen.',
    'woonuitbreidingsgebieden': 'Bedoeld voor wonen later. Nu nog geen bouwgrond.',
    'agrarische gebieden': 'Bestemd voor landbouw, niet voor wonen.',
    'landschappelijk waardevolle agrarische gebieden': 'Bestemd voor landbouw, en het landschap is beschermd.',
    'natuurgebieden': 'Bestemd als natuur. Geen bouwgrond.',
    'natuurgebieden met wetenschappelijke waarde of natuurreservaten': 'Bestemd als natuurreservaat. Geen bouwgrond.',
    'bosgebieden': 'Bestemd als bos. Geen bouwgrond.',
    'parkgebieden': 'Bestemd als park. Geen bouwgrond.',
    'industriegebieden': 'Bestemd voor industrie.',
}
LABEL = {'01': 'wonen', '02': 'openbaar nut', '03': 'tuin', '04': 'recreatie', '07': 'natuur', '08': 'bos', '09': 'agrarisch', '10': 'bedrijven'}
NATURE = {'VEN': 'Vlaams Ecologisch Netwerk (VEN)', 'Habitat': 'Habitatrichtlijngebied (Natura 2000)', 'Bird': 'Vogelrichtlijngebied (Natura 2000)', 'Grassland': 'Historisch permanent grasland'}
HERITAGE_BE = {'ps_bes_monument': 'beschermd monument', 'ps_bes_land': 'beschermd landschap', 'ps_bes_sd_gezicht': 'beschermd stads- of dorpsgezicht', 'ps_bes_arch_site': 'beschermde archeologische site',
               'ps_bes_ovgzone': 'overgangszone van beschermd erfgoed', 'ps_vast_be': 'vastgesteld bouwkundig erfgoed', 'ps_vast_le': 'vastgesteld landschappelijk erfgoed', 'am_erfgls': 'erfgoedlandschap', 'ps_unesco_kern': 'UNESCO-werelderfgoed'}


def _key(nl_name):
    return re.sub(r'\s+', ' ', str(nl_name or '').strip().lower())


def be_head(name):
    return BE_HEAD.get(_key(name)) or cap(be.zone_singular(name))


def be_water(cat):
    c = str(cat or '').lower()
    return next((t for w, t in (('eerste', 'waterloop van 1ste categorie'), ('tweede', 'waterloop van 2de categorie'), ('derde', 'waterloop van 3de categorie'), ('bevaarbaar', 'bevaarbare waterloop')) if w in c), 'waterloop')


def label(z, code):
    return f"{pct(z['share'])} {LABEL.get(code, 'andere zone')}"


def be_moments(f, public_sample=False):
    home = be.is_home(f)
    town = f['municipality']
    cad = 'GRB-kadasterplan, Digitaal Vlaanderen'
    lidar = 'DHM Vlaanderen II, hoogtemeting met laser, 1 m' if f.get('dem') == '1m' else 'DHM Vlaanderen I, hoogtemodel van 5 m'
    a = area(f['area_m2'])
    b = f.get('buildings') or {}
    out = [{'id': 'title', 'k': f"{town} · {province(f['province'])}", 'v': (f'Woning op {a}' if home else f'{a} grond') + f' in {town}', 's': '', 'src': None}]

    if home:
        fp = round(b.get('footprint_m2') or 0)
        who = 'De gebouwen staan' if b.get('annex') else 'De woning staat'
        out.append({'id': 'size', 'k': 'Oppervlakte', 'v': a, 's': f'{who} op {num(fp)} m² daarvan.' if fp else 'Met een woning erop.', 'src': cad})
    else:
        s = f"{num(round(f['area_m2']))} m² volgens het kadasterplan." if f['area_m2'] >= 10000 else 'Gemeten op het kadasterplan.'
        n = (b.get('main') or 0) + (b.get('annex') or 0)
        s += ' Er staat geen gebouw op.' if not n else f" Er staa{'t' if n == 1 else 'n'} {n} gebouw{'' if n == 1 else 'en'} op."
        out.append({'id': 'size', 'k': 'Oppervlakte', 'v': a, 's': s, 'src': cad})

    fr = f.get('frontage_m') or 0
    kf = 'Breedte aan de straat' if home else 'Breedte aan de weg'
    roads = 'GRB-wegenkaart, Digitaal Vlaanderen'
    if fr >= 5:
        names = [n for n in (f.get('access_roads') or []) if n]
        s = ('De kant van het perceel langs de straat.' if home else 'De kanten van het perceel langs een openbare weg.') if public_sample or not names else 'Langs ' + streets(names) + '.'
        out.append({'id': 'frontage', 'k': kf, 'v': f'≈ {dist(fr)}', 's': s, 'src': roads, 'labels': [dist(fr)]})
    else:
        out.append({'id': 'frontage', 'k': kf, 'v': 'Niet gevonden', 's': 'Geen openbare weg raakt de grens. Kijk het recht van doorgang na.', 'src': roads})

    sl = f['slope']
    share = sl['acres_lt15'] / max(f['outline_acres'], 1e-6)
    e = f['elev_m']
    rise = e[1] - e[0]
    ev = f'{e[0]:.0f} m' if round(e[0]) == round(e[1]) else f'{e[0]:.0f}–{e[1]:.0f} m'
    steep = 'Hellend perceel' if sl['median_pct'] >= 8 else 'Licht hellend'
    if rise < 6:
        out.append({'id': 'gentle', 'k': 'Terrein', 'v': 'Vlak terrein' if share >= 0.9 else steep,
                    's': f"{ev} boven zeeniveau (TAW), " + ('bijna vlak.' if share >= 0.9 else f"met een helling van doorgaans {sl['median_pct']:.0f}%."), 'src': lidar})
    else:
        if share >= 0.9:
            out.append({'id': 'gentle', 'k': 'Terrein', 'v': 'Grotendeels vlak', 's': f'{pct(min(share, 1))} van het perceel helt minder dan 15%.', 'src': lidar})
        elif home:
            out.append({'id': 'gentle', 'k': 'Terrein', 'v': steep, 's': f"De helling is doorgaans {sl['median_pct']:.0f}%.", 'src': lidar})
        else:
            out.append({'id': 'gentle', 'k': 'Licht hellende grond', 'v': f"≈ {area(sl['acres_lt15'] * be.ACRE)}", 's': 'Helt minder dan 15%. De rest is steiler.', 'src': lidar})
        out.append({'id': 'elevation', 'k': 'Hoogte', 'v': ev, 's': f'Een hoogteverschil van {rise:.0f} m op het perceel.', 'src': lidar, 'labels': ['Laagste punt', 'Hoogste punt']})

    share = _flood_share(f.get('flood'))
    vmm = 'Overstromingskaarten van de VMM (NOG, ROG), op punten afgelezen'
    if share is None:
        out.append({'id': 'flood', 'k': 'Overstromingskaart', 'v': 'Niet beschikbaar', 's': NOT_SCORE, 'src': 'Overstromingskaarten van de VMM'})
    elif share >= 0.005:
        out.append({'id': 'flood', 'k': 'Overstromingskaart', 'v': f'{pct(share)} overstroombaar', 's': 'In het blauw: grond die van nature kan overstromen. ' + NOT_SCORE, 'src': vmm})
    else:
        out.append({'id': 'flood', 'k': 'Overstromingskaart', 'v': 'Niet op de kaart', 's': 'Niet als van nature overstroombaar en niet als overstroomd sinds 1988. ' + NOT_SCORE, 'src': vmm})

    w = f.get('water') or {}
    if w.get('name') and w.get('distance_m', 9e9) <= 500:
        d = w['distance_m']
        cls = cap(be_water(w.get('category')))
        m = {'id': 'water', 'k': 'Water', 'v': w['name'], 's': f'{cls}, op ' + ('de grens.' if d <= 5 else f'{dist(d)} van de grens.'), 'src': 'Vlaamse Hydrografische Atlas (GRB)'}
        m['labels'] = [w['name']] if d <= 40 else [f"{w['name']}, {dist(d)}"]
        if home and public_sample:
            m['v'] = 'Op de grens' if d <= 5 else f'Op {dist(d)}'
            m['s'] = f'{cls}.'
            m['labels'] = ['Waterloop'] if d <= 40 else [f'Waterloop, {dist(d)}']
        out.append(m)

    zm = be.zoning_main(f.get('zoning'))
    if zm:
        g = sorted(f['zoning']['gewestplan'], key=lambda x: -x['share'])
        m = {'id': 'zoning', 'k': 'Bestemming', 'v': be_head(zm['nl']), 'src': 'Gewestplan, Departement Omgeving'}
        if zm['mixed']:
            m['s'] = f"Gewestplan: {pct(zm['share'])} {be.zone_singular(zm['nl'])}, {pct(g[1]['share'])} {be.zone_singular(g[1]['nl'])}."
            m['labels'] = [label(z, be.zone_family(z)) for z in g[:2]]
        else:
            m['s'] = f"Gewestplan: {be.zone_singular(zm['nl'])}. {BE_PLAIN.get(_key(zm['nl']), '')}".strip()
        if f['zoning'].get('rup'):
            m['s'] += ' Er geldt ook een nieuwer plan (RUP).'
        out.append(m)

    if f.get('nature'):
        n = sorted(f['nature'], key=lambda x: -x['share'])[0]
        eu = n['kind'] in ('Habitat', 'Bird')
        out.append({'id': 'nature', 'k': 'Beschermde natuur', 'v': f"{pct(n['share'])} in Natura 2000" if eu else f"{pct(n['share'])} van het perceel",
                    's': {'VEN': 'Ligt in het Vlaams Ecologisch Netwerk (VEN): daar gaat natuur voor.', 'Habitat': 'Europees habitatrichtlijngebied.', 'Bird': 'Europees vogelrichtlijngebied.',
                          'Grassland': 'Historisch permanent grasland: u mag het niet vrij scheuren.'}.get(n['kind'], 'Er gelden regels voor het gebruik.'), 'src': 'Natuurkaarten, ANB (via Mercator)'})
    pre = f.get('preemption') or []
    if pre:
        part = 0 < (f.get('preemption_share') or 0) < 0.95
        out.append({'id': 'preempt', 'k': 'Voorkooprecht', 'v': ('Het Vlaamse Gewest' if re.search(r'ecologisch|natuur', pre[0], re.I) else 'Een overheid') + ' mag eerst kopen',
                    's': (f"Op {pct(f['preemption_share'])} van het perceel, tegen" if part else 'Tegen') + ' dezelfde prijs en voorwaarden.', 'src': 'Register van de voorkooprechten (RVV), Digitaal Vlaanderen'})

    sch = (f.get('near') or {}).get('schools') or []
    if home and sch:
        out.append({'id': 'school', 'k': 'Dichtste school', 'v': f'Op {dist(sch[0][1])}', 's': f'{school_kind(sch[0]) if public_sample else sch[0][0]}, in vogelvlucht.', 'src': 'POI-dienst, Onderwijs Vlaanderen',
                    'labels': [f'School, {dist(sch[0][1])}']})

    papers = ['Overstromingsrapport', 'Bodemattest', 'Stedenbouwkundig uittreksel'] + (['EPC en asbestattest'] if home else [])
    out.append({'id': 'request', 'k': 'Nog aan te vragen', 'v': 'Niet in open data', 's': '\n'.join(papers),
                'src': 'In deze volgorde bij: waterinfo.vlaanderen.be, OVAM, de gemeente' + (', de verkoper.' if home else '.'), 'src_plain': True})
    line = f'Een woning op {a} in {town}' if home else f'{a} in {town}' + (f', met {dist(fr)} aan de weg' if fr >= 5 else '')
    out.append({'id': 'summary', 'k': '', 'v': line + '.', 's': '', 'src': None})
    return out


def _flood_share(fl):
    return be.flood_summary(fl)['share']


def be_credits(f, ve=1.0, public_sample=False):
    yr = '20' + f['imagery']['layer'][6:8] if f.get('imagery', {}).get('layer') else ''
    c1 = [f'Digitaal Vlaanderen (orthofoto {yr}, DHM Vlaanderen II, GRB)'.replace(' ,', ','), 'FOD Financiën (kadasterplan)', 'VMM', 'Departement Omgeving', 'ANB', FREE]
    c2 = ['De grens is het kadasterplan, geen opmeting', 'De overstromingskaart is niet de P- of G-score']
    if ve > 1.001:
        c2.append(f'Hoogteverschillen {num(ve, 1)}× vergroot')
    return ['Bronnen: ' + ' · '.join(c1), ' · '.join(c2), 'Film van PlotFlight']


def be_flood_sheet(fl):
    if not fl or fl.get('status') != 'sampled':
        return f'{GONE} De officiële P-score en G-score staan in het gratis overstromingsrapport op {be.WATERINFO}.'
    nog = {k: v for k, v in (fl.get('nog') or {}).items() if be.nog_prone(k)}
    share = _flood_share(fl)

    def cls(k):
        l = k.lower()
        src = [w for w in ('waterloop', 'hemelwater', 'zee', 'grondwater') if re.search(r'\b(?:\w+ )?' + w, l)]
        return 'vanuit ' + ' en '.join({'waterloop': 'een waterloop', 'hemelwater': 'afstromend hemelwater', 'zee': 'de zee'}.get(w, w) for w in src) if src else l
    parts = ['van nature overstroombaar (NOG): ' + (', '.join(f'{pct(v)} {cls(k)}' for k, v in nog.items()) if nog else 'nee'),
             f"overstroomd sinds 1988 (ROG): {pct(fl['rog']) if fl.get('rog') else 'nee'}",
             f"afgebakend overstromingsgebied of oeverzone: {pct(fl['designated']) if fl.get('designated') else 'nee'}"]
    if fl.get('wor'):
        parts.append(f"watergevoelig openruimtegebied (bouwverbod): {pct(fl['wor'])}")
    t = ' · '.join(parts)
    head = f'{pct(share)} van het perceel ligt op minstens één van de kaarten. ' if share >= 0.005 else ''
    return head + cap(t) + f". Afgelezen op {fl.get('points', '?')} punten. Dit zijn achtergrondkaarten, niet de P-score of G-score."


def be_sheet_rows(f):
    home = be.is_home(f)
    k = be.parse_capakey(f['capakey'])
    DV = 'Digitaal Vlaanderen'
    adr = (f.get('address') or {}).get('text')
    fd = f.get('fiscal_date')
    rows = [('Ligging', f"{adr if adr else f['municipality']}, {province(f['province'])} · {num(f['lat'], 5)}° NB, {num(f['lon'], 5)}° OL", f'CaPaKey en GRB-adressen ({DV})'),
            ('Perceel', f"CaPaKey {f['capakey']} · {be.fix_text(f.get('department') or '').strip('/').replace('/', ' / ')} · sectie {k['section']}, nummer {k['number']}",
             f"GRB, administratief perceel ({DV}); kadasterplan van FOD Financiën, toestand {day(fd) if fd else 'zie GRB'}"),
            ('Oppervlakte', f"{area_long(f['area_m2'])} volgens de omtrek op het kadasterplan. De oppervlakte in de akte kan anders zijn.", 'Berekend uit de perceelgrens in het GRB')]
    b = f.get('buildings')
    bt = GONE if b is None else (f"{count(b['main'], 'hoofdgebouw')}, {count(b['annex'], 'bijgebouw')}, {num(round(b['footprint_m2']))} m² bebouwd ({pct(b['footprint_m2'] / f['area_m2'])} van het perceel)."
                                 if b['main'] or b['annex'] else 'Geen gebouw op het perceel in het GRB.')
    src_b = f'GRB, gebouw aan de grond ({DV})'
    if home:
        hr = f.get('housing_registers')
        bt += ' Registers over woningkwaliteit: niet beschikbaar.' if hr is None else (' In een register over woningkwaliteit (' + '; '.join(hr['hits']) + ').' if hr.get('hits')
                                                                                      else ' Niet op de inventaris van ongeschikte en onbewoonbare woningen (VIVOO) en niet in het register van herstelvorderingen.')
        src_b += ' · POI-dienst, Wonen in Vlaanderen'
    rows.append(('Gebouwen', bt, src_b))
    e, s = f['elev_m'], f['slope']
    A = lambda x: area(x * be.ACRE)
    rows.append(('Hoogte en helling', f"{num(e[0], 1)}–{num(e[1], 1)} m boven zeeniveau (TAW) · mediane helling {s['median_pct']:.0f}% · minder dan 15%: {A(s['acres_lt15'])} · 15–30%: {A(s['acres_15_30'])} · 30% en meer: {A(s['acres_ge30'])}",
                 ('DHM Vlaanderen II, terreinmodel uit laserhoogtemeting, 1 m' if f.get('dem') == '1m' else 'DHM Vlaanderen I, 5 m (hier geen lasermeting van 1 m)') + f' ({DV})'))
    fr = f.get('frontage_m') or 0
    rows.append(('Breedte aan de weg', (f'≈ {dist(fr)} langs ' + (streets(f['access_roads']) if f.get('access_roads') else 'een openbare weg zonder naam')) if fr >= 5
                 else 'Geen openbare weg gevonden langs de grens. Kijk de toegang en de erfdienstbaarheden na.', f'GRB-wegsegmenten ({DV}) en perceelgrens'))
    z = f.get('zoning') or {}
    if z.get('status') == 'ok' and z.get('gewestplan'):
        zt = '; '.join(f"{pct(g['share'])} {be.zone_singular(g['nl'])}" for g in z['gewestplan'][:3])
        if z.get('overlays'):
            zt += ' · overdruk (' + ', '.join(z['overlays'][:2]) + ')'
        zt += f". {cap(z['gewestplan'][0].get('plan') or 'gewestplan')}."
        zt += (' Er geldt ook een nieuwer ruimtelijk uitvoeringsplan (RUP). Waar dat een zone vastlegt, gaat het voor op het gewestplan (' + '; '.join(f"{r['name']}: {r['zone']}" for r in z['rup'][:2]) + ').') if z.get('rup') \
            else ' Geen nieuwer ruimtelijk uitvoeringsplan (RUP) op het perceel in de DSI-kaartlagen.'
    elif z.get('status') == 'ok':
        zt = 'Geen zone van het gewestplan gevonden op het perceel in de DSI-kaartlaag. Vraag het na bij de gemeente.'
    else:
        zt = GONE + ' Vraag het na bij de gemeente.'
    rows.append(('Bestemming (gewestplan)', zt, 'Gewestplan en RUP in de DSI, Departement Omgeving (Mercator)'))
    rows.append(('Overstromingskaarten (VMM)', be_flood_sheet(f.get('flood')), 'VMM-kaarten (NOG, ROG, overstromingsgebieden en oeverzones), geo.api.vlaanderen.be/VMM; WOR: DSI'))
    rows.append(('P-score en G-score', f'Geen open webdienst, dus niet op deze fiche. Lees beide (klasse A–D) in het gratis overstromingsrapport op {be.WATERINFO}. Een verkoper moet ze in elke advertentie vermelden.',
                 'Informatieplicht overstromingen, VMM / CIW'))
    w = f.get('water')
    rows.append(('Water in de buurt', 'Niet beschikbaar.' if w is None else (f"{w['name'] or 'Waterloop zonder naam'} ({be_water(w.get('category'))}), " + ('langs de grens' if w['distance_m'] <= 5 else f"op {dist(w['distance_m'])} van het perceel")) if w
                 else 'Geen waterloop uit de Vlaamse Hydrografische Atlas (VHA) binnen 600 m.', f'GRB, VHA-waterloopsegmenten ({DV})'))

    def nat(n):
        note = {'verbod': 'op de kaart: verbod om het te wijzigen', 'vergunningsplicht': 'op de kaart: wijzigen alleen met vergunning'}.get(n.get('note'), f"status: {n.get('note')}") if n.get('note') else ''
        return f"{NATURE.get(n['kind'], n['kind'])}: {pct(n['share'])}" + (f" ({n['name']})" if n.get('name') else f' ({note})' if note else '')
    rows.append(('Natuur', _listed(f.get('nature'), nat, 'Niet in VEN of IVON, Natura 2000 of beschermd permanent grasland.'), 'VEN, habitat- en vogelrichtlijngebieden, historisch permanent grasland (HPG), ANB/INBO via Mercator'))
    rows.append(('Erfgoed', _listed(f.get('heritage'), lambda h: f"{cap(HERITAGE_BE.get(h['type'], h['type']))}, {pct(h['share'])} van het perceel ({h['name']})",
                                    'Geen beschermd of vastgesteld erfgoed op het perceel (monument, landschap, stads- of dorpsgezicht, archeologie).'), 'Onroerend Erfgoed via Mercator'))
    pre, sub = f.get('preemption'), f.get('subdivision')
    rows.append(('Voorkooprecht', 'Niet beschikbaar.' if pre is None else ('Ja: ' + '; '.join(pre) + '.' if pre else 'Geen Vlaams voorkooprecht (RVV-themas; gemeentelijke rechten staan niet in deze kaartlaag).'.replace('themas', "thema's")),
                 f'Kaartlagen van de voorkooprechten (RVV), {DV}'))
    rows.append(('Verkaveling', 'Niet beschikbaar.' if sub is None else ('; '.join(f"{v['number']}, {day(v['date'])} ({v['what']}, {v['state']})" for v in sub[:2]) + '.' if sub
                 else 'Geen verkavelingsdossier sinds 2018 in het Omgevingsloket. Oudere dossiers liggen bij de gemeente.'), 'Verkavelingen uit het Omgevingsloket via Mercator'))
    sf = f.get('soil_files') or {}
    soil = ('OVAM-dossier op het perceel: ' + '; '.join(f"{x['dossier']}{', ' + day(x['date']) if x.get('date') else ''} ({x['type']})" for x in sf['files'][:2]) + '. ') if sf.get('files') else \
        ('Geen OVAM-dossier van een bodemonderzoek getekend op het perceel. ' if sf.get('status') == 'ok' else 'Kaartlaag met OVAM-dossiers niet beschikbaar. ')
    rows.append(('Bodemattest', soil + 'Dat is niet het bodemattest zelf, dat bij elke overdracht nodig is: vraag het aan bij OVAM (betalend, per perceel).', 'OVAM, bodemonderzoeken en saneringen, via Mercator'))
    near = f.get('near') or {}
    np_ = [f'{n}, {dist(d)}' for n, d, t in (near.get('schools') or [])[:2]]
    if near.get('kern') and near['kern']['distance_m'] <= 300:
        np_.append(('in' if near['kern']['distance_m'] <= 1 else f"op {dist(near['kern']['distance_m'])} van") + f" een woonkern op de kernenkaart ({near['kern']['type']})")
    if f.get('agri_region'):
        np_.append(f"landbouwstreek: {f['agri_region']}")
    rows.append(('Scholen en omgeving', (' · '.join(np_) + ' (in vogelvlucht). ' if np_ else 'Geen school gevonden binnen 5 km in de POI-dienst. ') + 'Stations en bushaltes staan niet op deze fiche.',
                 f'POI-dienst (Onderwijs Vlaanderen), kernen 2022, landbouwstreken, {DV} / Mercator'))
    todo = ['kadastraal inkomen en naam op de eigendomstitel: FOD Financiën (kadastraal uittreksel)', f"vergunningen, overtredingen en het bindende stedenbouwkundig uittreksel: gemeente {f['municipality']}", 'bodemkaart: DOV', 'erfdienstbaarheden en hypotheken: notaris']
    if home:
        todo.insert(2, 'EPC en asbestattest: verkoper')
    rows.append(('Niet in open data', 'Aan te vragen: ' + '; '.join(todo) + '.', 'Genoemd, zodat niemand iets moet veronderstellen'))
    return rows


def be_sheet_meta(f, map_span_m):
    a_ = f.get('address') or {}
    home = be.is_home(f)
    where = f"{a_.get('street')} {a_.get('number')}, {f['municipality']}" if home and a_.get('text') else f"{f['municipality']}, {province(f['province'])}"
    return {'lang': 'nl', 'title': (f"Woning op {area(f['area_m2'])}" if home else area(f['area_m2'])) + ' · ' + where,
            'sub': f'Feitenfiche uit Vlaamse open data van {day(DATE)}', 'page': 'A4', 'hero_caption': 'Het perceel zoals in de film (omtrek: kadasterplan)',
            'map_caption': f"Luchtfoto: {photo(f)}, noorden boven, ~{map_span_m:.0f} m breed",
            'disclaimer': 'De grens is de omtrek op het kadasterplan (GRB), geen opmeting door een landmeter. De overstromingskaarten zijn open achtergrondkaarten, niet de P-score of G-score. '
                          'Deze fiche vervult de informatieplicht van de verkoper niet. De bestemming is afgelezen van de digitale plannen; alleen het stedenbouwkundig uittreksel van de gemeente is bindend. '
                          'Geen schatting van de waarde en geen juridisch advies. Bronnen: Digitaal Vlaanderen (orthofoto, DHM Vlaanderen, GRB, CaPaKey, POI, RVV) · FOD Financiën (kadasterplan) · VMM · Departement Omgeving · '
                          f'Onroerend Erfgoed · ANB/INBO · OVAM, onder de Vlaamse licenties voor gratis hergebruik ({FREE}, modellicentie gratis hergebruik).'}


def photo(f):
    """The photo's name in Dutch from the English label that facts.json keeps."""
    t = (f.get('imagery') or {}).get('label') or ''
    for a, b in (('Flanders orthophoto winter', 'orthofoto Vlaanderen, winter'), ('PDOK aerial photo', 'PDOK')):
        t = t.replace(a, b)
    return t


# =================================================================== the Netherlands
NOT_RATING = 'Dit zegt niets over het overstromingsrisico.'
NL_PLAIN = {
    'agrarisch': 'voor landbouw, niet voor wonen', 'agrarisch met waarden': 'voor landbouw, met beschermde waarde van landschap of natuur', 'wonen': 'voor wonen', 'woongebied': 'voor wonen',
    'tuin': 'tuin bij een woning, geen hoofdgebouw', 'natuur': 'natuur, geen bouwgrond', 'bos': 'bos, geen bouwgrond', 'groen': 'groen', 'recreatie': 'voor recreatie', 'sport': 'voor sport',
    'bedrijf': 'voor bedrijven', 'bedrijventerrein': 'bedrijventerrein', 'maatschappelijk': 'voor maatschappelijke voorzieningen', 'verkeer': 'weg of verkeersgebied', 'water': 'water',
}
HERITAGE_NL = {'UNESCO World Heritage': 'UNESCO-werelderfgoed', 'Protected townscape (beschermd gezicht)': 'Beschermd stads- of dorpsgezicht', 'Protected heritage site': 'Beschermd erfgoed'}


def nap(e):
    """'−4,1 tot −3,8 m NAP'."""
    return num_minus(nl.nap_range(e)).replace(' to ', ' tot ')


def num_minus(t):
    return re.sub(r'(\d)\.(\d)', r'\1,\2', t)


def nap_head(e):
    h = nl.nap_headline(e)
    v = num_minus(h['v']).replace(' to ', ' tot ')
    for a, b in ((' m below sea level', ' m onder NAP'), (' m above sea level', ' m boven NAP'), (' m, around sea level', ' m NAP')):
        v = v.replace(a, b)
    return {'v': v, 'below': h['below']}


def nl_build(z):
    b = (z or {}).get('build') or {}
    g = lambda x: num(x, 0 if float(x).is_integer() else 1)
    return ', '.join(t for t in (f"bouwhoogte tot {g(b['bouwhoogte_m'])} m" if b.get('bouwhoogte_m') else '', f"goothoogte tot {g(b['goothoogte_m'])} m" if b.get('goothoogte_m') else '',
                                 f"ten hoogste {g(b['bebouwing_pct'])}% bebouwd" if b.get('bebouwing_pct') else '') if t)


def dike_kind(c):
    return {'primair': 'primaire dijk', 'regionaal': 'regionale dijk'}.get(str(c or '').lower(), 'dijk')


def nl_safety(f):
    s = f.get('safety') or {}
    if s.get('status') != 'ok':
        return {'v': 'Niet beschikbaar', 's': f'Waterdiepte bij een overstroming: {nl.LIWO}. {NOT_RATING}', 'sheet': f'{GONE} Kaarten met waterdiepte: {nl.LIWO}. {NOT_RATING}'}
    d, wb = s.get('dike'), (f.get('water_board') or {}).get('name') or 'het waterschap'
    zone = str(s.get('zone') or '').replace('Beschermingszone', 'beschermingszone')
    if s.get('zone'):
        on = f"{pct(s['zone_share'])} van het perceel" if 0 < (s.get('zone_share') or 0) < 0.95 else 'Het perceel'
        v, sub = 'In de beschermingszone van een dijk', f"{on} ligt in {zone} van een {dike_kind(d and d.get('category'))}. Voor bouwen of graven is een vergunning van {wb} nodig."
    elif d and d.get('distance_m') is not None and d['distance_m'] <= 150:
        v, sub = f"Op {dist(d['distance_m'])} van een {'primaire ' if d.get('category') == 'primair' else ''}dijk", f"Een {dike_kind(d.get('category'))} ({d.get('name') or 'zonder naam in het register'}), beheerd door {wb}."
    elif f.get('elev_m') and round(f['elev_m'][1], 1) < 0:
        v, sub = 'Droog door dijken en gemalen', 'Een polder: het waterschap regelt het waterpeil.'
    else:
        v, sub = 'Water beheerd door het waterschap', f'{wb} zorgt hier voor de dijken en het waterpeil.'
    parts = [f"Dichtstbijzijnde dijk in het register van de waterschappen: {d.get('name') or 'zonder naam'} ({str(d.get('category') or 'categorie onbekend').lower()}), op {dist(d['distance_m'])}" if d
             else 'Geen dijk uit het register van de waterschappen binnen 3 km']
    parts.append(f"beschermingszone op {pct(s['zone_share'])} van het perceel ({s['zone']})" if s.get('zone') else 'geen beschermingszone van een dijk op het perceel')
    parts.append('EU-overstromingsrisicogebied (ROR): niet beschikbaar' if s.get('ror') is None else 'binnen het EU-overstromingsrisicogebied (ROR)' + (f": {s['ror_type']}" if s.get('ror_type') else '') if s.get('ror')
                 else 'buiten het EU-overstromingsrisicogebied (ROR) op de kaart')
    return {'v': v, 's': sub + ' ' + NOT_RATING, 'sheet': '; '.join(parts) + f'. Waterdiepte en kans per scenario: {nl.LIWO}, geen PDOK-dienst. {NOT_RATING}'}


def nl_moments(f, public_sample=False):
    home = nl.is_home(f)
    private = home and public_sample
    town = f['municipality']
    cad = 'Kadastrale kaart (BRK), Kadaster'
    a = area(f['area_m2'])
    b = f.get('buildings') or {}
    out = [{'id': 'title', 'k': f"{town} · {f['province']}", 'v': (f'Woning op {a}' if home else f'{a} grond') + f' in {town}', 's': '', 'src': None}]

    reg = f.get('kad_area_m2')
    if home:
        fp = round(b.get('footprint_m2') or 0)
        out.append({'id': 'size', 'k': 'Oppervlakte', 'v': a, 's': f'De gebouwen staan op {num(fp)} m² daarvan.' if fp else 'Met een woning erop.', 'src': cad})
        h = nl._house(f)
        if h:
            out.append({'id': 'built', 'k': 'De woning', 'v': f"Bouwjaar {h['year']}" if h.get('year') else 'Bouwjaar onbekend',
                        's': ' '.join(x for x in (f"{num(h['floor_m2'])} m² gebruiksoppervlakte." if h.get('floor_m2') else '', f"Ongeveer {h['height_m']:.0f} m hoog." if h.get('height_m') else '') if x) or 'Uit het gebouwenregister (BAG).',
                        'src': 'BAG (Kadaster)' + (', hoogte uit AHN' if h.get('height_m') else '')})
    else:
        s = f'{num(round(reg))} m² volgens het Kadaster.' if reg else f"{num(round(f['area_m2']))} m² op de kadastrale kaart."
        n = b.get('count') or 0
        s += ' Er staat geen gebouw op.' if not n else f" Er staa{'t' if n == 1 else 'n'} {n} gebouw{'' if n == 1 else 'en'} op."
        out.append({'id': 'size', 'k': 'Oppervlakte', 'v': a, 's': s, 'src': cad})

    fr = f.get('frontage_m') or 0
    kf = 'Breedte aan de straat' if home else 'Breedte aan de weg'
    roads = 'Nationaal Wegenbestand (NWB), Rijkswaterstaat'
    if fr >= 5:
        names = [n for n in (f.get('access_roads') or []) if n]
        s = ('De kant van het perceel langs de straat.' if home else 'De kanten van het perceel langs een openbare weg.') if public_sample or not names else 'Langs ' + streets(names) + '.'
        out.append({'id': 'frontage', 'k': kf, 'v': f'≈ {dist(fr)}', 's': s, 'src': roads, 'labels': [dist(fr)]})
    else:
        out.append({'id': 'frontage', 'k': kf, 'v': 'Niet gevonden', 's': 'Geen openbare weg raakt de grens. Controleer het recht van overpad.', 'src': roads})

    e = f['elev_m']
    rise = e[1] - e[0]
    ahn = 'Actueel Hoogtebestand Nederland (AHN)' + (', lasermeting 0,5 m' if f.get('dem') == '1m' else '')
    if rise >= 1.5:
        out.append({'id': 'gentle', 'k': 'Terrein', 'v': f'{num(rise, 1)} m hoogteverschil', 's': 'Tussen het laagste en het hoogste punt van het perceel.', 'src': ahn})
    h = nap_head(e)
    out.append({'id': 'elevation', 'k': 'Hoogte', 'v': h['v'], 's': f'{nap(e)}. NAP is ongeveer zeeniveau.' + ('' if rise >= 1.5 else ' Het perceel is vlak.'), 'src': ahn})

    w = f.get('water') or {}
    wb = (f.get('water_board') or {}).get('name')
    board = f' Waterschap: {wb}.' if wb else ''
    if (w.get('ditch_m') or 0) >= 10:
        out.append({'id': 'water', 'k': 'Water', 'v': f"≈ {dist(w['ditch_m'])} sloot", 's': 'Het deel van de grens dat langs een sloot loopt.' + board, 'src': 'Water in de BGT (PDOK)', 'labels': ['Sloot']})
    elif w.get('name') and (w.get('distance_m') or 9e9) <= 1000:
        out.append({'id': 'water', 'k': 'Water in de buurt', 'v': f"Op {dist(w['distance_m'])}" if private else w['name'], 's': ('Een rivier of kanaal.' if private else f"Op {dist(w['distance_m'])} van de grens.") + board,
                    'src': 'TOP10NL (Kadaster)', 'labels': [f"{'Water' if private else w['name']}, {dist(w['distance_m'])}"]})

    ss = nl_safety(f)
    out.append({'id': 'dike', 'k': 'Dijken', 'v': ss['v'], 's': ss['s'], 'src': 'Dijken en zones uit de registers van de waterschappen, PDOK'})

    zm = nl.zoning_main(f.get('zoning'))
    if zm:
        z = f['zoning']
        g = sorted(z['zones'], key=lambda x: -x['share'])
        m = {'id': 'zoning', 'k': 'Bestemming', 'v': zm['nl'], 'src': 'Ruimtelijke plannen, Kadaster'}
        if zm['mixed']:
            m['s'] = f"Bestemmingsplan: {pct(zm['share'])} {g[0]['nl']}, {pct(g[1]['share'])} {g[1]['nl']}."
            m['labels'] = [label(x, x['code']) for x in g[:2]]
        else:
            p = NL_PLAIN.get(zm['group'])
            m['s'] = 'In het bestemmingsplan' + (f': {p}.' if p else '.')
        bt = nl_build(z)
        if bt:
            m['s'] += ' ' + cap(bt) + '.'
        out.append(m)

    if f.get('nature'):
        n = sorted(f['nature'], key=lambda x: -x['share'])[0]
        out.append({'id': 'nature', 'k': 'Beschermde natuur', 'v': f"{pct(n['share'])} in Natura 2000", 's': 'Europees beschermd natuurgebied.' if private else f"{n['name']}: Europees beschermd natuurgebied.", 'src': 'Natura 2000 (RVO), PDOK'})
    elif f.get('nature_near') and f['nature_near']['distance_m'] <= 1000:
        n = f['nature_near']
        out.append({'id': 'nature', 'k': 'Natura 2000 in de buurt', 'v': f"Op {dist(n['distance_m'])}", 's': ('' if private else f"{n['name']}. ") + 'Europees beschermd natuurgebied. Telt mee bij een vergunning (stikstof).', 'src': 'Natura 2000 (RVO), PDOK'})
    if f.get('heritage'):
        hh = f['heritage'][0]
        out.append({'id': 'heritage', 'k': 'Erfgoed', 'v': HERITAGE_NL.get(hh['type'], hh['type']), 's': f"{hh['name']}." if hh.get('name') and not private else 'Geregistreerd bij de Rijksdienst voor het Cultureel Erfgoed.',
                    'src': 'Rijksdienst voor het Cultureel Erfgoed (RCE), PDOK'})

    c = f.get('crop')
    if not home and c and c.get('crop'):
        out.append({'id': 'crop', 'k': 'Gebruik', 'v': c.get('category') or 'Geregistreerd gewasperceel', 's': f"Geregistreerd gewas in {c['year']}: {cap(c['crop']).lower()}.", 'src': 'Basisregistratie Gewaspercelen (RVO)'})

    papers = ['Eigendom, hypotheek, erfdienstbaarheden (Kadaster)', f"Kaarten met waterdiepte ({nl.LIWO.split(' (')[0]})", 'Planwijzigingen sinds 2024 (Omgevingsloket)', 'Bodemrapporten (bodemloket.nl)']
    if home:
        papers.append(('Waarde voor de belasting' if private else 'WOZ-waarde') + ' en energielabel (eigenaar)')
    out.append({'id': 'request', 'k': 'Nog op te vragen', 'v': 'Niet in deze film', 's': '\n'.join(papers), 'src': 'Tussen haakjes staat waar u het opvraagt.', 'src_plain': True})
    line = f'Een woning op {a} in {town}' if home else (f"{a}, {h['v']}" if h['below'] else f'{a} in {town}' + (f', met {dist(fr)} aan de weg' if fr >= 5 else ''))
    out.append({'id': 'summary', 'k': '', 'v': line + '.', 's': '', 'src': None})
    return out


def nl_credits(f, ve=1.0, public_sample=False):
    c1 = [f'PDOK (luchtfoto{nl._photo_year(f)}, AHN, BGT, NWB)', 'Kadaster (kadastrale kaart, BAG, ruimtelijke plannen)', 'de waterschappen', 'RVO', 'RCE', 'CC BY 4.0 / CC0']
    c2 = ['De grens is de kadastrale kaart, geen meting', 'De dijkgegevens zeggen niets over het overstromingsrisico']
    if ve > 1.001:
        c2.append(f'Hoogteverschillen {num(ve, 1)}× vergroot')
    return ['Bronnen: ' + ' · '.join(c1), ' · '.join(c2), 'Film van PlotFlight']


def nl_sheet_rows(f):
    home = nl.is_home(f)
    adr = (f.get('address') or {}).get('text')
    rows = [('Ligging', f"{adr if adr else f['municipality']}, {f['province']} · {num(f['lat'], 5)}° NB, {num(f['lon'], 5)}° OL", 'BAG-adressen en gemeentegrenzen (Kadaster, PDOK)'),
            ('Perceel', f"Kadastrale gemeente {f.get('kad_gemeente')}, code {f.get('kad_code')}, sectie {f['section']}, nummer {f['parcel_number']} · gemeente {f['municipality']}", 'Kadastrale kaart (BRK), Kadaster, PDOK')]
    reg = f.get('kad_area_m2')
    rows.append(('Oppervlakte', (f"{area_long(reg)} geregistreerd door het Kadaster ({str(f.get('kad_area_kind') or 'kadastrale grootte').lower()}); " if reg else '') + f"{num(round(f['area_m2']))} m² gemeten op de kaart. De kadastrale kaart is een overzicht, geen meting.",
                 'Kadastrale kaart (BRK): kadastrale grootte en perceelvlak'))
    b = f.get('buildings')
    if b is None:
        bt = GONE
    elif not b.get('count'):
        bt = 'Geen gebouw op het perceel in de BAG.'
    else:
        use = lambda u: ' en '.join({'woonfunctie': 'woning'}.get(x.strip().lower(), x.strip().lower()) for x in str(u).split(','))
        bt = '; '.join((use(x['use']) if x.get('use') else 'bijgebouw') + (f", bouwjaar {x['year']}" if x.get('year') else ', bouwjaar onbekend') + f", {num(round(x['footprint_m2']))} m² bebouwd"
                       + (f", {num(x['floor_m2'])} m² gebruiksoppervlakte" if x.get('floor_m2') else '') + (f", ≈ {x['height_m']:.0f} m hoog" if x.get('height_m') else '') for x in sorted(b['items'], key=lambda x: -(x.get('footprint_m2') or 0))[:3])
        bt = cap(bt) + f". Samen {count(b['count'], 'gebouw')}, {pct(b['footprint_m2'] / f['area_m2'])} van het perceel."
        if home and f.get('foundation'):
            m = re.match(r'kwetsbaar gebied\s*-\s*(\d+)\s*-\s*(\d+)\s*%', str(f['foundation']), re.I)
            bt += f" Funderingsrisico, indicatie voor dit postcodegebied: {f'kwetsbaar gebied, {m[1]}–{m[2]}%' if m else f['foundation']}."
    rows.append(('Gebouwen (BAG)', bt, 'BAG (pand, verblijfsobject), Kadaster; hoogte: AHN, oppervlak min maaiveld' + ('; RVO, kaart funderingsrisico' if home else '')))
    e, s = f['elev_m'], f['slope']
    rows.append(('Hoogte (NAP)', f"{nap(e)} (2e tot 98e percentiel van de gemeten grond op het perceel; sloten en gebouwen zijn niet gemeten): {nap_head(e)['v']}. Mediane helling {s['median_pct']:.0f}%.",
                 f"AHN, maaiveldmodel 0,5 m (Rijkswaterstaat / Het Waterschapshuis, PDOK){'' if f.get('dem') == '1m' else ', herbemonsterd'}"))
    fr = f.get('frontage_m') or 0
    rows.append(('Breedte aan de weg', (f'≈ {dist(fr)} langs ' + (streets(f['access_roads']) if f.get('access_roads') else 'een openbare weg zonder naam')) if fr >= 5
                 else 'Geen openbare weg gevonden langs de grens. Controleer de toegang en de erfdienstbaarheden.', 'Nationaal Wegenbestand (NWB, Rijkswaterstaat) en perceelgrens'))
    z = f.get('zoning') or {}
    if z.get('status') == 'ok' and z.get('zones'):
        zt = '; '.join(f"{pct(g['share'])} {g['nl']}" for g in z['zones'][:3])
        if z.get('double'):
            zt += ' · dubbelbestemming: ' + ', '.join(z['double'][:3])
        if nl_build(z):
            zt += ' · ' + nl_build(z)
        if z.get('bouwvlak_m2'):
            zt += f" · bouwvlak {num(round(z['bouwvlak_m2']))} m²"
        p = z.get('plan') or {}
        zt += f". Bestemmingsplan {p.get('name') or p.get('id')}, {str(p.get('status') or 'status onbekend').lower()} op {day(p.get('date'))}." if p.get('date') else f". Bestemmingsplan {p.get('name') or p.get('id')}, {str(p.get('status') or 'status onbekend').lower()}."
    elif z.get('status') == 'none':
        zt = 'Geen bestemming uit een bestemmingsplan gevonden op het perceel in de landelijke plannendienst.'
    else:
        zt = GONE + ' Vraag het na bij de gemeente.'
    zt += ' Sinds 1 januari 2024 deel van het omgevingsplan van de gemeente. Latere wijzigingen staan alleen in het Omgevingsloket (omgevingswet.overheid.nl), niet op PDOK.'
    rows.append(('Bestemming', zt, 'Ruimtelijke plannen (WMS), Kadaster, PDOK'))
    rows.append(('Dijken en overstroming', nl_safety(f)['sheet'], 'Waterkeringen en beschermingszones (Het Waterschapshuis), overstromingsrisicogebieden (Rijkswaterstaat), PDOK'))
    w, wb = f.get('water'), f.get('water_board') or {}
    wt = 'Niet beschikbaar.' if w is None else ((f"≈ {dist(w['ditch_m'])} van de grens loopt langs een sloot" if (w.get('ditch_m') or 0) >= 10 else 'Geen sloot op de grens in de BGT') + (f"; {w['name']} op {dist(w['distance_m'])}" if w.get('name') else '') + '.')
    wt += f" Waterschap: {wb.get('name') or 'niet beschikbaar'}" + (f", peilgebied {wb['peilgebied']}" if wb.get('peilgebied') else '') + '. Onderhoudsplicht: zie de legger van het waterschap.'
    rows.append(('Water', wt, 'Water in de BGT, TOP10NL, waterschapsgrenzen (PDOK)'))
    nat = f.get('nature')
    nt = GONE if nat is None else ('; '.join(f"{n['name']} ({pct(n['share'])} van het perceel)" for n in nat[:2]) + '.' if nat else 'Geen Natura 2000-gebied op het perceel.')
    if nat is not None and f.get('nature_near'):
        nt += f" Dichtstbijzijnde: {f['nature_near']['name']}, op {dist(f['nature_near']['distance_m'])}."
    rows.append(('Natuur', nt + ' Natuurnetwerk Nederland: vraag het na bij de provincie, niet op PDOK.', 'Natura 2000 (RVO, PDOK)'))
    wk = f.get('wkpb')
    ht = _listed(f.get('heritage'), lambda x: HERITAGE_NL.get(x['type'], x['type']) + (f" ({x['name']})" if x.get('name') else ''), 'Geen landelijk erfgoed op het perceel: rijksmonument, beschermd gezicht of UNESCO.')
    ht = ht.rstrip('.') + '. Publiekrechtelijke beperkingen (Wkpb): ' + ('niet beschikbaar.' if wk is None else ('; '.join(f"geregistreerd{' sinds ' + day(x['date']) if x.get('date') else ''} ({x['group']})" for x in wk[:3]) + '.' if wk else 'geen getekend op het perceel.'))
    rows.append(('Erfgoed en beperkingen', ht, 'Rijksdienst voor het Cultureel Erfgoed (RCE); beperkingenregister (Wkpb), Kadaster, PDOK'))
    c, so = f.get('crop'), f.get('soil')
    lt = f"Geregistreerd gewas {c['year']}: {c['crop'].lower()}, {pct(c['share'])} van het perceel. " if c and c.get('crop') else ('' if home else 'Geen geregistreerd gewasperceel. ')
    lt += f"Bodemkaart: {so['name']} ({so['code']})." if so and so.get('name') else 'Bodemkaart: hier niet gekarteerd (bebouwd) of niet beschikbaar.'
    rows.append(('Gebruik en bodem', lt + ' Rapporten over bodemverontreiniging: bodemloket.nl, niet op PDOK.', 'BRP-gewaspercelen (RVO); BRO-bodemkaart (PDOK)'))
    todo = ['eigendom, hypotheken en erfdienstbaarheden: Kadaster (betaald uittreksel) of notaris', f'waterdiepte: {nl.LIWO}', f"vergunningen en de bindende regels: gemeente {f['municipality']} / Omgevingsloket", 'bodemrapporten: bodemloket.nl']
    if home:
        todo += ['WOZ-waarde: wozwaardeloket.nl of de eigenaar', 'energielabel: ep-online.nl of de verkoper']
    rows.append(('Niet op PDOK', 'Op te vragen: ' + '; '.join(todo) + '.', 'Genoemd, zodat niemand iets hoeft aan te nemen'))
    return rows


def nl_sheet_meta(f, map_span_m, private_mark=False):
    a_ = f.get('address') or {}
    home = nl.is_home(f)
    where = f"{a_.get('street')} {a_.get('number')}, {a_.get('town') or f['municipality']}" if home and a_.get('text') else f"{f['municipality']}, {f['province']}"
    return {'lang': 'nl', 'title': (f"Woning op {area(f['area_m2'])}" if home else area(f['area_m2'])) + ' · ' + where,
            'sub': ('PRIVÉ · met adres en perceelnummer: niet voor publicatie · ' if private_mark else '') + f'Feitenfiche uit Nederlandse open data (PDOK) van {day(DATE)}',
            'page': 'A4', 'hero_caption': 'Het perceel zoals in de film (omtrek: kadastrale kaart)', 'map_caption': f'Luchtfoto: {photo(f)}, noorden boven, ~{map_span_m:.0f} m breed',
            'disclaimer': 'De grens is de kadastrale kaart van het Kadaster: een overzicht, geen meting. Alleen het Kadaster kan een grens uitzetten. De gegevens over dijken en overstroming komen uit registers en zeggen niets over '
                          'het overstromingsrisico. De bestemming is afgelezen van de digitale bestemmingsplannen; de gemeente en het Omgevingsloket zijn bindend. Geen schatting van de waarde en geen juridisch advies. '
                          'Bronnen via PDOK: luchtfoto (Het Waterschapshuis / Beeldmateriaal Nederland, CC BY 4.0) · AHN (CC0) · Kadaster: BRK, BAG, TOP10NL, ruimtelijke plannen, Wkpb · '
                          'BGT · Rijkswaterstaat: NWB, ROR · de waterschappen (CC BY-SA 4.0) · RVO · RCE (CC BY 4.0) · BRO.'}


# =================================================================== checks
ENGLISH = re.compile(r"""(?<![\w./-])(?:
      the|and|with|from|for|by|at|to|on|or|not|no|an|its|it|are|was|has|that|this|than|between|each|both|only|within|under|above|below|along|across|near|nearby|nearest|away|about|around|still|also|every|other|rest|there|which
    | lot|parcels?|plot|map|maps|roads?|streets?|sides?|houses?|homes?|built|buildings?|heights?|sources?|zoned?|zoning|farmland|farming|flood\w*|level(?:led)?|ground|sea|(?<!van\s)nature|areas?|boundary|survey|size|elevation|slopes?|sloping
    | schools|primary|secondary|years?|unnamed|ditch(?:es)?|dikes?|crops?|soils?|registered|available|heritage|permit|municipality|sheet|property|aerial|photo|orthophoto|north|south|east|west|up|office|brackets
    | protected|european|straight|line|outline|measured|natural|naturally|watercourse|category|river|canal|housing|garlic|arable|request|title|mortgages|easements|certificate|report|score[s]|official|cadastral|cadastre
    | first|refusal|buy|region|price|conditions|exaggerated|raised|newer|stay|flights|zone\sof|low\spoint|high\spoint|flanders|flemish|belgium|netherlands|antwerp|january|february|march|may|june|july|august|october|jan|feb|mar|jun|jul|aug|sep|oct|dec
    | acres?|hectares?|feet|miles?|kept|dry|pumps|managed|manages|water\slevel|sample|disclaimers?|slope|preview|publication
    )(?![\w-]|\.\w)""", re.I | re.X)
EN_NUMBER = re.compile(r'(?<![\w.,-])\d{1,3}(?:,\d{3})+(?![\d,])|(?<![\w.,-])\d+\.\d{1,2}(?![\d.])')         # 1,186 or 2.73: the English way
LICENCE = re.compile(r'CC BY(?:-SA)? 4\.0|CC0')


def names_of(f):
    """Names a text may carry as they are: the parcel's own, and what a register calls a plan, a dike or a protected area."""
    z = f.get('zoning') or {}
    out = en.names_of(f) + [x.get('name') for k in ('nature', 'heritage') for x in f.get(k) or []] + [r.get('name') for r in z.get('rup') or []] + [r.get('zone') for r in z.get('rup') or []]
    return [x for x in out + [(z.get('plan') or {}).get('name'), (f.get('nature_near') or {}).get('name')] if x]


def english_left(text, names=()):
    """English words and English number notation in a Dutch text, apart from proper names and licences."""
    t = LICENCE.sub(' ', str(text or ''))
    for n in sorted((x for x in names if x), key=len, reverse=True):
        t = re.sub(r'(?<!\w)' + re.escape(n) + r'(?!\w)', ' ', t)
    return [m.group(0) for m in ENGLISH.finditer(t)] + [m.group(0) for m in EN_NUMBER.finditer(t)]


def film_english(texts, f):
    return [f'English in the Dutch film ({", ".join(w)}): "{t}"' for t in texts for w in [english_left(t, names_of(f))] if w]


def _iso(t):
    """Every date in words, in either language, as three plain numbers."""
    def one(m):
        w = m[2].lower()
        i = next(i for i in range(12) if w[:3] == MONTHS_EN[i] or w == MONTHS[i])
        return f'{m[3]} {i + 1:02d} {int(m[1]):02d}'
    words = '|'.join(MONTHS) + '|' + '|'.join(m + r'[a-z]*' for m in MONTHS_EN)
    t = re.sub(rf'\b(\d{{1,2}}) ({words}) (\d{{4}})\b', one, t, flags=re.I)
    return re.sub(r'\b(\d{4})-(\d\d)-(\d\d)\b', r'\1 \2 \3', t)


def figures(text, lang):
    """Every number in a text as a count of values: '27,342 m²' in English and '27.342 m²' in Dutch are the same."""
    t = _iso(LICENCE.sub(' ', str(text or '')))
    th, dec = (',', '.') if lang == 'en' else ('.', ',')
    out = Counter()
    for m in re.finditer(rf'\d{{1,3}}(?:{re.escape(th)}\d{{3}})+(?:{re.escape(dec)}\d+)?(?!\d)|\d+(?:{re.escape(dec)}\d+)?', t):
        out[float(m.group(0).replace(th, '').replace(dec, '.'))] += 1
    return out


def _differ(what, a, b):
    x, y = figures(a, 'en'), figures(b, 'nl')
    return [f'{what}: figures differ from the English text: {sorted((x - y).elements())} against {sorted((y - x).elements())}'] if x != y else []


def _film_moments(ov):
    return [dict(ov.get('title') or {}, id='title', k=ov['loc']['k'], v=ov['loc']['t'], s=ov['loc']['s'])] + list(ov['cards']) + [dict(ov.get('summary') or {}, id='summary', k='', v=ov['end'], s='')]


def figure_issues(ov, f, region):
    """The Dutch film against the English texts of the same facts.json: every number, moment by moment."""
    was = {m['id']: m for m in EN[region]['moments'](f, bool(ov.get('public_sample')))}
    bad = []
    for m in _film_moments(ov):
        o = was.get(m['id'])
        if o is None:
            bad.append(f"{m['id']}: this moment does not exist in the English film"); continue
        t = lambda x, ks: ' | '.join(str(x.get(k) or '') for k in ks)
        bad += _differ(m['id'], t(o, 'kvs'), t(m, 'kvs')) + _differ(m['id'] + ' (source)', o.get('src'), m.get('src'))
        if m.get('labels'):
            bad += _differ(m['id'] + ' (labels)', ' | '.join(o.get('labels') or []), ' | '.join(m['labels']))
    ve = (ov.get('film') or {}).get('ve') or 1.0
    en_c, nl_c = EN[region]['credits_v2'](f, ve), list(ov.get('credit') or [])
    return bad + _differ('credits', ' | '.join(en_c), ' | '.join(nl_c).split(' · Gebouwhoogtes:')[0])


def _check(region, mod):
    def fact_check(ov, f):
        """The English texts are checked against facts.json by their own rules; the Dutch ones against the English ones."""
        ps = bool(ov.get('public_sample'))
        en_ms = EN[region]['moments'](f, ps)
        keep = {m['id'] for m in _film_moments(ov)}
        en_ov = {'loc': {'k': en_ms[0]['k'], 't': en_ms[0]['v'], 's': en_ms[0]['s']}, 'cards': [m for m in en_ms[1:-1] if m['id'] in keep], 'end': en_ms[-1]['v'], 'public_sample': ps}
        bad = [f'English text of the same facts: {x}' for x in EN[region]['fact_check'](en_ov, f)] + figure_issues(ov, f, region)
        by = {m['id']: m for m in _film_moments(ov)}
        own = {m['id']: m for m in mod.moments(f, ps)}
        for i, m in by.items():
            if any((m.get(k) or '') != (own.get(i, {}).get(k) or '') for k in ('k', 'v', 's', 'src')):
                bad.append(f'{i}: the text is not what facts.json gives')
            if i not in ('title', 'summary') and not m.get('src'):
                bad.append(f'{i}: no source line')
            if region == 'NL' and re.search(r'onder (?:NAP|zeeniveau)', f"{m.get('v')} {m.get('s')}") and round(f['elev_m'][1], 1) >= 0:
                bad.append(f'{i}: says below NAP, but the lot is not')
        for i, must in (('flood', NOT_SCORE), ('dike', NOT_RATING), ('request', 'Bodemattest' if region == 'BE' else 'Kadaster'), ('request', 'Overstromingsrapport' if region == 'BE' else 'LIWO')):
            if i in by and (i != 'flood' or region == 'BE') and must not in by[i]['s']:
                bad.append(f'{i}: "{must}" is missing')
        for i in ('flood', 'dike'):
            if i in by and re.search(r'\bveilig\b|geen (?:overstromings)?risico', f"{by[i]['v']} {by[i]['s']}".lower()):
                bad.append(f'{i}: the maps never say safe')
        texts = be.overlay_texts(ov)
        return bad + [f'not metric: "{t}"' for t in texts if be.IMPERIAL.search(t)] + film_english(texts, f)
    return fact_check


def sheet_issues(pdf, f, region, private_mark=False):
    """What is wrong with a finished Dutch sheet: a row that is not printed as facts.json gives it, English in the PDF,
    a figure that the English sheet of the same facts does not have (or the other way round), more than one page."""
    mod = {'BE': be, 'NL': nl}[region]
    raw = subprocess.run(['pdftotext', '-raw', pdf, '-'], capture_output=True, text=True).stdout
    flat = lambda t: re.sub(r'\s+', '', t)
    page = flat(raw)
    bad = []
    rows, old = mod.sheet_rows(f), EN[region]['sheet_rows'](f)
    if len(rows) != len(old):
        bad.append(f'sheet: {len(rows)} rows, the English one has {len(old)}')
    for (a, b, c), (x, y, z) in zip(rows, old):
        bad += _differ(f'sheet row {a}', f'{y} | {z}', f'{b} | {c}')
        for part in (b, c):
            if flat(part) not in page:
                bad.append(f'sheet row {a}: not on the page as written: "{part[:60]}"')
    meta = mod.sheet_meta(f, 0)
    for k in ('title', 'disclaimer', 'hero_caption'):
        if flat(meta[k]) not in page:
            bad.append(f'sheet: the {k} is not on the page as written')
    text = re.sub(r'\s+', ' ', raw)
    w = english_left(text, names_of(f))
    if w:
        bad.append(f'English on the Dutch sheet: {", ".join(sorted(set(w)))}')
    return bad


# =================================================================== the switch
def use(region):
    """From here on this process writes Dutch for the given country."""
    import film_v2
    mod, new = {'BE': (be, (be_moments, be_credits, None, be_sheet_rows, be_sheet_meta)), 'NL': (nl, (nl_moments, nl_credits, None, nl_sheet_rows, nl_sheet_meta))}[region]
    if not EN[region]:
        EN[region].update({n: getattr(mod, n) for n in SWAP})
    for n, fn in zip(SWAP, new):
        setattr(mod, n, fn or _check(region, mod))
    film_v2.LANG = 'nl'


def back():
    """English again (for tests)."""
    import film_v2
    for region, mod in (('BE', be), ('NL', nl)):
        for n, fn in EN[region].items():
            setattr(mod, n, fn)
    film_v2.LANG = None
