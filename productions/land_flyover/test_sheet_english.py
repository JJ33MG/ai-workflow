"""The Dutch and Flemish sheets are in English: a Dutch word only stands between brackets, as the official term behind
its English name (26 Dec: the samples said "Op te vragen", "niet opgenomen" and "aan te vragen bij OVAM"). The same goes for every text of the films.
usage: python3 test_sheet_english.py"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import be_flanders as be                     # noqa: E402
import nl_pdok as nl                         # noqa: E402
import sheet_english as en                   # noqa: E402
import test_be_flanders as tb                # noqa: E402
import test_nl_pdok as tn                    # noqa: E402

META = ('title', 'sub', 'hero_caption', 'map_caption', 'disclaimer')


def dutch(mod, f):
    m = mod.sheet_meta(f, 250.0)
    out = []
    for r in list(mod.sheet_rows(f)) + [(k, m[k], '') for k in META]:
        for x in r:
            w = en.dutch_left(x, en.names_of(f))
            if w:
                out.append((r[0], w, x))
    return out


def test_the_check_itself():
    for bad in ('Op te vragen: title', 'Stations: niet opgenomen.', 'aan te vragen bij OVAM', 'sectie B nr 59B', '58% overstroombaar vanuit waterloop', 'dubbelbestemming: Waarde - Archeologie',
                'landschappelijk waardevolle agrarische gebieden (Agricultural area)', 'gemeente Zwalm', 'Rijn type B - beschermd langs hoofdwatersysteem', 'Knoflook (garlic)', 'free overstromingsrapport',
                'Water · waterloop', 'Water · sloot', 'Size · oppervlakte', 'Elevation · hoogte (NAP)', 'The house · bouwjaar', 'Use · gewas', 'Heritage · erfgoed', 'Dikes · waterkering', 'Still to request · aan te vragen',
                'Voorkooprecht · right of pre-emption', 'Theme: Vlaams Ecologisch Netwerk.', 'Bestemmingsplan: Agrarisch', '76% landschappelijk waardevol agrarisch gebied, 23% natuurgebied', 'Stedenbouwkundig uittreksel (gemeente)',
                'EPC and asbestattest (seller)', 'Vlaamse Hydrografische Atlas (GRB)', 'Kadastrale kaart (BRK), Kadaster', 'Basisregistratie Gewaspercelen (RVO)', 'Rijksdienst voor het Cultureel Erfgoed, PDOK', 'Gratis open data licentie'):
        assert en.dutch_left(bad), bad
    for ok in ('To request: soil certificate (bodemattest) from OVAM', 'Right of pre-emption (voorkooprecht): Flemish Ecological Network (Vlaams Ecologisch Netwerk)', 'garlic (Knoflook)',
               'Kadaster, Omgevingsloket, Digitaal Vlaanderen, Departement Omgeving', 'The open data in this sheet are an index; water board: door to door'):
        assert not en.dutch_left(ok), (ok, en.dutch_left(ok))
    assert en.dutch_left('on Gemeentestraat van Zwalm') and not en.dutch_left('on Gemeentestraat van Zwalm', ['Gemeentestraat van Zwalm'])


def test_example_lots():
    for home in (False, True):
        assert not dutch(be, tb.facts(home)), dutch(be, tb.facts(home))
        assert not dutch(nl, tn.facts(home)), dutch(nl, tn.facts(home))


def test_every_filled_row_of_a_flemish_lot():
    f = tb.facts(True)
    f['zoning'] = {'status': 'ok', 'gewestplan': [{'code': '0102', 'nl': 'woongebieden met landelijk karakter', 'share': 0.6, 'plan': 'origineel gewestplan Gent'}, {'code': '9', 'nl': 'een onbekende bestemming', 'share': 0.4, 'plan': None}],
                   'overlays': ['gebied met culturele waarde'], 'rup': [{'name': 'RUP Afbakening van het gebied', 'zone': 'zone voor wonen', 'share': 0.5, 'level': 'gem RUP'}]}
    f['flood'] = {'status': 'sampled', 'points': 20, 'rog': 0.1, 'designated': 0.2, 'wor': 0.3, 'nog': {
        'Overstroombaar vanuit waterloop': 0.1, 'Overstroombaar vanuit zee': 0.1, 'Overstroombaar door iets nieuws': 0.1,
        'Combinatie overstroombaar vanuit waterloop - overstroombaar door afspoelend exces-hemelwater': 0.1}}
    f['water'] = {'name': None, 'category': 'Niet geklasseerd', 'distance_m': 3.0}
    f['nature'] = [{'kind': 'Habitat', 'name': 'Bossen van de Vlaamse Ardennen', 'share': 0.2}, {'kind': 'Grassland', 'name': None, 'share': 0.1, 'note': 'vergunningsplicht'}, {'kind': 'Grassland', 'name': None, 'share': 0.1, 'note': 'iets anders'}]
    f['heritage'] = [{'type': 'Beschermd monument', 'name': 'Hoeve met losse bestanddelen', 'share': 0.3}, {'type': 'ps_vast_le', 'name': 'Een landschap', 'share': 0.3}]
    f['preemption'] = ['Vlaams Ecologisch Netwerk', 'Vlaamse Wooncode bijzonder gebied']
    f['subdivision'] = [{'what': 'verkavelen van gronden', 'number': '2020001', 'state': 'vergund', 'date': '2020-01-01'}]
    f['soil_files'] = {'status': 'ok', 'files': [{'dossier': '123', 'type': 'Beschrijvend bodemonderzoek', 'date': '2010-01-01'}]}
    f['housing_registers'] = {'status': 'ok', 'hits': ['Ongeschikt verklaarde woning']}
    f['near']['kern'] = {'type': 'kleine kernen', 'distance_m': 0.0}
    assert not dutch(be, f), dutch(be, f)
    bare = dict(f, zoning={'status': 'failed'}, flood={'status': 'failed'}, water=None, nature=None, heritage=None, preemption=None, subdivision=None, soil_files={'status': 'failed'}, buildings=None, frontage_m=0, near={}, housing_registers=None)
    assert not dutch(be, bare), dutch(be, bare)


def test_every_filled_row_of_a_dutch_lot():
    f = tn.facts(True)
    f['heritage'] = [{'type': 'Rijksmonument', 'name': 'Boerderij met schuur', 'share': 0}, {'type': 'Protected townscape (beschermd gezicht)', 'name': 'Dorp', 'share': 1.0}]
    f['wkpb'] = [{'group': 'Monumenten en archeologie', 'basis': 'x', 'date': '2010-01-01'}]
    f['safety'] = dict(f['safety'], ror_type='Maas type A - onbeschermd langs hoofdwatersysteem; iets heel anders')
    f['soil'] = {'code': 'Mn25A', 'name': 'Kalkrijke poldervaaggronden; lichte klei'}
    f['crop'] = {'crop': 'Een nieuw gewas', 'category': 'Bouwland', 'year': 2025, 'share': 0.5}
    f['buildings']['items'][1]['use'] = 'overige gebruiksfunctie'
    f['foundation'] = 'Iets onbekends voor dit gebied'
    f['zoning']['double'] = ['Waarde - Iets nieuws', 'Waterstaat - Waterkering']
    f['zoning']['zones'][0].update(group='voorlopige bestemming', nl='Voorlopige bestemming')
    assert not dutch(nl, f), dutch(nl, f)
    bare = dict(f, zoning={'status': 'none'}, safety={'status': 'failed'}, water=None, water_board=None, nature=None, heritage=None, wkpb=None, soil=None, crop=None, buildings=None, frontage_m=0, foundation=None)
    assert not dutch(nl, bare), dutch(nl, bare)


def film_texts(mod, f, public=False):
    ms = mod.moments(f, public)
    ov = {'loc': {'k': ms[0]['k'], 't': ms[0]['v'], 's': ms[0]['s']}, 'cards': ms[1:-1], 'end': ms[-1]['v'], 'credit': mod.credits_v2(f, 1.3, public), 'public_sample': public}
    return ov, [(t, en.dutch_left(t, en.names_of(f))) for t in be.overlay_texts(ov) if en.dutch_left(t, en.names_of(f))]


def odd_facts():
    """Every moment and every branch of it that can print a register's own word."""
    for home in (False, True):
        b = tb.facts(home)
        yield be, b
        for kind in ('VEN', 'Habitat', 'Bird', 'Grassland', 'Iets'):
            yield be, dict(b, nature=[{'kind': kind, 'name': 'x', 'share': 0.3}], preemption=['Vlaams Ecologisch Netwerk'], preemption_share=0.23)
        yield be, dict(b, preemption=['Vlaamse Wooncode bijzonder gebied'], water={'name': 'Molenbeek', 'category': 'Niet geklasseerd', 'distance_m': 20.0}, flood={'status': 'failed'})
        for z in list(be.ZONES_EN) + ['een onbekende bestemming']:
            one = {'code': '0100', 'nl': z, 'share': 1.0, 'plan': None}
            yield be, dict(b, zoning={'status': 'ok', 'gewestplan': [one], 'overlays': [], 'rup': []})
            yield be, dict(b, zoning={'status': 'ok', 'gewestplan': [dict(one, share=0.6), {'code': '9', 'nl': 'iets voor later', 'share': 0.4, 'plan': None}], 'overlays': [], 'rup': [{'name': 'x'}]})
        n = tn.facts(home)
        yield nl, n
        for g in list(nl.ZONE_GROUPS) + ['voorlopige bestemming']:
            one = {'code': nl.zone_code(g), 'group': g, 'nl': g.capitalize(), 'share': 1.0}
            yield nl, dict(n, zoning=dict(n['zoning'], zones=[one]))
            yield nl, dict(n, zoning=dict(n['zoning'], zones=[dict(one, share=0.6), {'code': '00', 'group': 'iets', 'nl': 'Iets voor later', 'share': 0.4}]))
        for z in ('Beschermingszone A', 'Beschermingszone', 'Kernzone waterkering'):
            yield nl, dict(n, safety=dict(n['safety'], zone=z, zone_share=0.5))
        yield nl, dict(n, safety=dict(n['safety'], zone=None, dike={'name': None, 'category': 'overig', 'distance_m': 40.0}))
        yield nl, dict(n, safety={'status': 'failed'}, nature=[{'name': 'Voorbeeldmeer', 'share': 0.2}])
        for h in (('Rijksmonument', 'Boerderij met schuur'), ('Protected townscape (beschermd gezicht)', 'Dorp'), ('UNESCO World Heritage', 'Droogmakerij de Beemster (Beemster Polder)'), ('Rijksmonument', None)):
            yield nl, dict(n, heritage=[{'type': h[0], 'name': h[1], 'share': 1.0}])
        for c in (('Knoflook', 'Bouwland'), ('Een nieuw gewas', 'Natuurterrein'), ('Iets', 'Overige')):
            yield nl, dict(n, crop={'crop': c[0], 'category': c[1], 'year': 2025, 'share': 0.7})


def test_every_text_of_a_film_is_english():
    for mod, f in odd_facts():
        for public in (False, True):
            ov, left = film_texts(mod, f, public)
            assert not left, left
            assert not mod.fact_check(ov, f), mod.fact_check(ov, f)
            assert not any(' · ' in m['k'] for m in ov['cards']), 'one language in a kicker'


def test_the_film_check_fails_on_dutch():
    for mod, f, bad in ((be, tb.facts(), 'Water · waterloop'), (be, tb.facts(), 'Still to request · aan te vragen'), (nl, tn.facts(), 'Bestemmingsplan: Agrarisch.'), (nl, tn.facts(), 'Registered crop: Knoflook (garlic).')):
        ov, _ = film_texts(mod, f)
        for key in ('k', 's', 'src'):
            wrong = json.loads(json.dumps(ov)); wrong['cards'][-1][key] += ' ' + bad
            assert any(x.startswith('Dutch') for x in mod.fact_check(wrong, f)), (bad, key)
        wrong = json.loads(json.dumps(ov)); wrong['credit'][0] += ' ' + bad
        assert any(x.startswith('Dutch') for x in mod.fact_check(wrong, f)), bad


def test_the_words_of_the_sample_films():
    f = dict(tb.facts(), preemption=['Vlaams Ecologisch Netwerk'], preemption_share=0.23)
    by = {m['id']: m for m in be.moments(f)}
    p = by['preempt']
    assert p['k'] == 'Right of first refusal (voorkooprecht)' and p['v'] + ': ' + p['s'] == 'The Flemish Region may buy first: On 23% of the lot, at the same price and conditions.'
    assert by['zoning']['s'] == 'Zoning plan (gewestplan): 62% agricultural area, 38% nature area.'
    for w in ('Flood report (overstromingsrapport)', 'Soil certificate (bodemattest)', 'Planning extract (stedenbouwkundig uittreksel)'):
        assert w in by['request']['s'], w
    g = {m['id']: m for m in nl.moments(dict(tn.facts(), crop={'crop': 'Knoflook', 'category': 'Bouwland', 'year': 2025, 'share': 0.7}, heritage=[{'type': 'UNESCO World Heritage', 'name': 'Droogmakerij De Beemster', 'share': 1.0}]))}
    assert g['crop']['s'] == 'Registered crop in 2025: garlic.' and g['heritage']['s'] == 'The Beemster Polder (Droogmakerij De Beemster).'
    assert g['zoning']['s'] == 'In the zoning plan (bestemmingsplan): for farming, not housing.'


def test_the_official_terms_stay_between_brackets():
    b = ' '.join(r[1] for r in be.sheet_rows(tb.facts(True)))
    for w in ('(gewestplan', 'bodemattest)', '(overstromingsrapport)', '(stedenbouwkundig uittreksel)', 'kadastraal inkomen'):
        assert w in b + ' '.join(r[0] for r in be.sheet_rows(tb.facts(True))), w
    f = dict(tb.facts(), preemption=['Vlaams Ecologisch Netwerk'])
    assert '(voorkooprecht)' in dict((a, x) for a, x, _ in be.sheet_rows(f))['Pre-emption']
    n = ' '.join(r[1] for r in nl.sheet_rows(tn.facts(True)))
    for w in ('dubbelbestemming)', '(omgevingsplan)', '(bouwvlak)', '(energielabel)', '(legger)'):
        assert w in n, w


def test_translations_say_the_same():
    assert en.nog_class('Overstroombaar vanuit waterloop') == 'from a watercourse'
    assert en.nog_class('Combinatie overstroombaar vanuit waterloop - overstroombaar door afspoelend exces-hemelwater') == 'from a watercourse and from rainwater running off the land'
    assert en.nog_class('Iets nieuws') == 'another class (Iets nieuws)'
    assert en.ror_type('Rijn type B - beschermd langs hoofdwatersysteem') == 'Rhine basin, protected land along the main water system (type B)'
    assert en.ror_type('Maas type A - onbeschermd langs hoofdwatersysteem') == 'Meuse basin, unprotected land along the main water system (type A)'
    assert en.double_zone('Waarde - Archeologie - 4') == 'archaeology (Waarde - Archeologie - 4)' and en.double_zone('Iets') == 'zone (Iets)'
    assert en.soil_name('Kalkrijke poldervaaggronden; lichte klei', 'Mn25A') == 'light clay, class Mn25A (Kalkrijke poldervaaggronden; lichte klei)'
    assert en.soil_name('Bebouwing', 'BEBOUW') == 'class BEBOUW (Bebouwing)'


def test_made_orders():
    for s in sorted(os.listdir(os.path.join(HERE, 'out'))) if os.path.isdir(os.path.join(HERE, 'out')) else []:
        p = os.path.join(HERE, 'out', s, 'facts.json')
        if os.path.exists(p):
            f = json.load(open(p))
            mod = {'BE': be, 'NL': nl}.get(f.get('country'))
            if mod:
                assert not dutch(mod, f), (s, dutch(mod, f))
                assert not film_texts(mod, f, 'home' in s)[1], (s, film_texts(mod, f, 'home' in s)[1])


def test_make_sheet_refuses_the_old_phrases():
    with tempfile.TemporaryDirectory() as d:
        sj = os.path.join(d, 's.json')
        json.dump({'title': 't', 'sub': 's', 'hero': '', 'map': '', 'slope': '', 'map_caption': '', 'disclaimer': '', 'rows': [['Not on PDOK', 'Op te vragen: title', 'x']]}, open(sj, 'w'))
        r = subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, os.path.join(d, 'o.pdf')], capture_output=True, text=True)
        assert r.returncode and 'Dutch' in r.stderr, r.stderr


def test_a_full_home_sheet_still_fits_on_one_page():
    """English plus the official term is longer: a sheet that is just too long gets the smaller type of the 17-row sheets."""
    from PIL import Image
    f = tn.facts(True)
    f['buildings']['items'] += [dict(f['buildings']['items'][1])]
    f['safety'] = dict(f['safety'], ror_type='Rijn type B - beschermd langs hoofdwatersysteem; Rijn type C - beschermd gebied langs regionaal watersysteem')
    f['heritage'] = [{'type': 'Protected townscape (beschermd gezicht)', 'name': 'Voorbeelddorp', 'share': 1.0}]
    f['zoning']['double'] = ['Waarde - Archeologie - 4', 'Waarde - Archeologie 6', 'Waterstaat - Waterkering']
    f['soil'] = {'code': 'Mn25A', 'name': 'Kalkrijke poldervaaggronden; lichte klei'}
    with tempfile.TemporaryDirectory() as d:
        im = os.path.join(d, 'i.png'); Image.new('RGB', (64, 36)).save(im)
        sj = os.path.join(d, 's.json')
        json.dump(dict(nl.sheet_meta(f, 250.0), hero=im, map=im, slope=im, rows=nl.sheet_rows(f)), open(sj, 'w'))
        r = subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, os.path.join(d, 'o.pdf')], capture_output=True, text=True)
        assert r.returncode == 0, r.stderr


if __name__ == '__main__':
    n = 0
    for k, fn in list(globals().items()):
        if k.startswith('test_') and callable(fn):
            fn(); n += 1; print('ok', k)
    print(n, 'tests passed')
