"""The property sheet and the film are in English. The Dutch and Flemish registers answer in Dutch: here their answers get an English
name, with the official term between brackets. What we do not know is not guessed: then the English says what kind of
thing it is and the register's own words stand between brackets. Pure, no network.

dutch_left() finds Dutch outside brackets (test_sheet_english.py runs it over every row); make_sheet.py refuses
the few phrases that slipped through on 26 Dec (PHRASES)."""
import re

PHRASES = re.compile(r'\b(?:op te vragen|aan te vragen|niet opgenomen|niet beschikbaar|onbekend)\b', re.I)

# agencies, services and data sets keep their own name
AGENCIES = ('Digitaal Vlaanderen', 'DHM Vlaanderen', 'Departement Omgeving', 'Onroerend Erfgoed', 'Onderwijs Vlaanderen', 'Wonen in Vlaanderen', 'Omgevingsloket', 'Kadaster', 'Rijkswaterstaat',
            'Het Waterschapshuis', 'Beeldmateriaal Nederland', 'Noord-Holland', 'Zuid-Holland', 'Noord-Brabant')
_DUTCH = re.compile(r"""(?<![\w./-])(?:
      het|een|van|voor|bij|aan|niet|geen|naar|uit|vanuit|langs|zijn|wordt|deze|dit|volgens|vragen|tegen|tussen|iets
    | sectie|nr|nummer|gemeente|provincie|perceel\w*|kadast\w*|zone\s+voor|eigen\w*|gebouw\w*|weg(?:segment|vak)\w*|pand|verblijfsobject|bestuurlijke
    | \w*bestemming\w*|gewestplan|bestemmingsplan|omgevingsplan|bouwvlak|maatvoering|vastgesteld|geconsolideerd|onherroepelijk|vergund|origineel
    | \w*overstrom\w*|\w*overstroom\w*|oeverzone\w*|waterloop\w*|geklasseerd|categorie|peilgebied|legger|\w*kering(?:en)?|zonering\w*|watergevoelig|openruimte\w*|waterdeel|waterbeheer\w*
    | erfdienstbaar\w*|voorkoop\w*|recht|verkaveling\w*|verkavelen|stedenbouw\w*|uittreksel|informatieplicht|\w*attest|bodem(?!loket)\w*|sanering\w*|dossier|energielabel|funderings\w*
    | \w*gebied(?:en)?|\w*gronden|landschap\w*|agrarisch\w*|woon\w*|wonen|tuin|natuur\w*|vogel\w*|beschermd\w*|onbeschermd\w*|beschermings\w*|erfgoed|\w*monument(?:en)|rijksmonument|cultuurhist\w*
    | oppervlakte|hoogte|bouwjaar|slo(?:ot|ten)|\w*kaart(?:en)?|plannen|gratis|licentie|historisch|basisregistratie|rijksdienst|iets|onbekende?
    | waarde|archeologie|klei|zand|veen|landbouw\w*|gewas\w*|gras(?!s)\w*|bouwland|knoflook|kernen|kleine|werelderfgoed|droogmakerij|netwerk|vlaams\w*|hergebruik|kwetsbaar
    )(?![\w-]|\.\w)""", re.I | re.X)


def _outside(text):
    """The text without what stands between brackets (also nested)."""
    t, n = str(text or ''), 1
    while n:
        t, n = re.subn(r'\([^()]*\)', ' ', t)
    return t


def dutch_left(text, names=()):
    """The Dutch words outside brackets, apart from agencies and the given proper names."""
    t = _outside(text)
    for n in sorted((x for x in list(names) + list(AGENCIES) if x), key=len, reverse=True):
        t = re.sub(r'(?<!\w)' + re.escape(n) + r'(?!\w)', ' ', t)
    return [m.group(0) for m in _DUTCH.finditer(t)]


def film_dutch(texts, f):
    """The texts of a film with Dutch outside brackets, as lines for fact_check() (qa.py fails on them)."""
    out = []
    for t in texts:
        w = dutch_left(t, names_of(f)) + [m.group(0) for m in PHRASES.finditer(t)]
        if w:
            out.append(f'Dutch in the film ({", ".join(w)}): "{t}"')
    return out


def names_of(f):
    """The proper names a sheet may print as they are: places, streets, schools, waters, dikes, the water board."""
    a = f.get('address') or {}
    out = [f.get('municipality'), f.get('province'), f.get('kad_gemeente'), f.get('agri_region'), a.get('text'), a.get('town'), f"{a.get('street')} {a.get('number')}", (f.get('water') or {}).get('name'),
           ((f.get('safety') or {}).get('dike') or {}).get('name'), (f.get('nature_near') or {}).get('name')] + list((f.get('water_board') or {}).values()) + list(f.get('access_roads') or [])
    dep = str(f.get('department') or '').strip('/').replace('/', ' / ')
    return [x for x in out + [dep] + [s[0] for s in (f.get('near') or {}).get('schools') or []] if x]


def with_term(english, dutch):
    """'garlic (Knoflook)'; the term alone between brackets when nothing is added by it."""
    return f'{english} ({dutch})' if dutch and str(dutch).lower() != str(english).lower() else english


def _by_word(text, table, other):
    """The English of the first table entry whose word is in the register's text, with that text between brackets."""
    l = str(text or '').lower()
    return with_term(next((e for w, e in table if w in l), other), text)


# ------------------------------------------------------------------ Flanders
def nog_class(label):
    """A class of the map 'van nature overstroombare gebieden' (its Dutch name stands once in the row)."""
    l = str(label or '').lower()
    src = [e for w, e in (('waterloop', 'from a watercourse'), ('hemelwater', 'from rainwater running off the land'), ('zee', 'from the sea'), ('grondwater', 'from groundwater')) if w in l]
    return ' and '.join(src) if src else f'another class ({label})'


def preempt_theme(t):
    return _by_word(t, (('ecologisch netwerk', 'Flemish Ecological Network'),), 'theme')


def heritage_type(t):
    return _by_word(t, (('monument', 'protected monument'), ('gezicht', 'protected townscape'), ('arch', 'archaeological site'), ('ovgzone', 'buffer zone of protected heritage'), ('overgangszone', 'buffer zone of protected heritage'),
                        ('bes_land', 'protected landscape'), ('beschermd cultuurhistorisch landschap', 'protected landscape'), ('beschermd landschap', 'protected landscape'), ('unesco', 'UNESCO World Heritage'),
                        ('landschap', 'listed landscape'), ('vast', 'listed heritage')), 'heritage site')


# ------------------------------------------------------------------ the Netherlands
def ror_type(t):
    """'Rijn type B - beschermd langs hoofdwatersysteem; ...' (the national risk-area register)."""
    out = []
    for x in str(t or '').split(';'):
        x = x.strip()
        m = re.match(r'(Rijn|Maas|Schelde|Eems)\b.*?\btype (\w)\s*-\s*(onbeschermd|beschermd)\b.*\blangs (hoofd|regionaal)', x, re.I)
        if m:
            basin = {'rijn': 'Rhine', 'maas': 'Meuse', 'schelde': 'Scheldt', 'eems': 'Ems'}[m[1].lower()]
            out.append(f"{basin} basin, {'un' if m[3].lower().startswith('on') else ''}protected land along the {'main' if m[4].lower() == 'hoofd' else 'regional'} water system (type {m[2].upper()})")
        elif x:
            out.append(f'type ({x})')
    return '; '.join(out)


def double_zone(n):
    return _by_word(n, (('archeologie', 'archaeology'), ('cultuurhist', 'cultural history'), ('waterkering', 'dike protection'), ('landschap', 'landscape'), ('ecologie', 'ecology'), ('natuur', 'nature'),
                        ('leiding', 'pipeline or cable'), ('waterberging', 'water storage')), 'zone')


PLAN_STATUS = {'vastgesteld': 'adopted', 'geconsolideerd': 'consolidated', 'onherroepelijk': 'final'}


def plan_text(p):
    p = p or {}
    st = str(p.get('status') or '').lower()
    return f"Zoning plan (bestemmingsplan {p.get('name') or p.get('id')}), {PLAN_STATUS.get(st, f'status ({st})')} {p.get('date')}"


SOILS = (('lichte klei', 'light clay'), ('zware klei', 'heavy clay'), ('klei', 'clay'), ('zand', 'sand'), ('veen', 'peat'))


def soil_name(name, code):
    """The texture after the ';' of the soil map's name in English when it is one we know, then the class."""
    tex = str(name or '').split(';', 1)[1].lower() if ';' in str(name or '') else ''
    e = next((e for w, e in SOILS if re.search(rf'\b{w}\b', tex)), None)
    return (f'{e}, ' if e else '') + f'class {code} ({name})'


BUILDING_USE = {'woonfunctie': 'dwelling', 'kantoorfunctie': 'office', 'winkelfunctie': 'shop', 'industriefunctie': 'industrial building', 'logiesfunctie': 'guest accommodation', 'bijeenkomstfunctie': 'meeting place',
                'onderwijsfunctie': 'school', 'gezondheidszorgfunctie': 'health care', 'sportfunctie': 'sports building', 'celfunctie': 'detention'}


CROP_LAND = {'grasland': 'Grassland', 'bouwland': 'Arable land', 'natuurterrein': 'Nature land', 'landschapselement': 'Landscape feature'}


def crop_land(c):
    return CROP_LAND.get(str(c or '').strip().lower(), 'Registered crop parcel')


def dike_zone(z):
    """'Beschermingszone A' -> 'protection zone A (beschermingszone)'."""
    m = re.match(r'beschermingszone\b\s*([A-Z]?)\s*$', str(z or ''), re.I)
    if m:
        return f'protection zone {m[1].upper()} (beschermingszone)' if m[1] else 'the protection zone (beschermingszone)'
    return f'a protection zone ({z})'


def heritage_name(n):
    return 'The Beemster Polder (Droogmakerij De Beemster)' if str(n).lower().startswith('droogmakerij de beemster') else f'Its name in the register ({n})'


def building_use(u):
    e = [BUILDING_USE.get(x.strip().lower()) for x in str(u).split(',')]
    return ' and '.join(e) if all(e) else f'building ({u})'


def registered_kind(k):
    return with_term({'vastgesteld': 'established', 'voorlopig': 'provisional', 'administratief': 'administrative'}.get(str(k or '').lower(), 'registered area'), str(k or 'kadastrale grootte').lower())


def foundation(t):
    m = re.match(r'kwetsbaar gebied\s*-\s*(\d+)\s*-\s*(\d+)\s*%', str(t or ''), re.I)
    return f'vulnerable area, {m[1]}–{m[2]}%' if m else f'class ({t})'


def heritage_type_nl(t):
    return 'National monument (rijksmonument)' if t == 'Rijksmonument' else t
