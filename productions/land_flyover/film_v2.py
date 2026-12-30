"""Film look v2 (25 Dec): the edit of a PlotFlight video, as pure rules (no heavy imports; qa.py uses this too).

The first films were one endless orbit with six glass cards stacked in a corner. v2 is cut like a property film a
person edits by hand:

  * 5 shots with short dissolves, one slow continuous move each (shots()): A the wide opening, B the boundary seen
    almost from above, C the relief, D the other side, E the closing pull-back. Far away with a long lens. Over
    built-up ground every shot looks at least 55° down and stays 300 m up (a low slanted pass over roofs is what made
    the old stills look like a game map); only open land gets an oblique shot.
  * one fact at a time (moments()): a kicker, the figure, one plain sentence and a small source line, and where the
    fact has a place it is shown on the land (frontage edge, gentle ground, flood area, low and high point, the way to
    town). Every moment stays long enough to read (schedule(): 0.3 s a word, never under 2.5 s, fades not counted).
  * nothing invented: every figure comes from facts.json, and fact_check() derives each one again for qa.py. A fact
    that is not in the data gets no moment, or says plainly that it is missing.

build() returns the overlay.json the scene draws; film_issues() is the list of broken rules (empty = fine).
"""
import math
import re

import us_frontage
from legal_desc import NOTE

T_TOTAL = 46.0
PER_WORD = 0.3          # seconds of full-opacity time per word
MIN_READ = 2.5
FADE = 0.3              # a moment's fade in and fade out (not counted as reading time)
GAP = 0.15              # nothing on screen between two moments of one shot
CUT_GAP = 0.5           # nothing on screen around a cut (the dissolve sits inside it)
DISSOLVE = 0.4
OPEN = 0.6              # picture fades in before the title
CREDITS = 2.4           # the sources, after the summary
END_FADE = 0.6
FORMATS = {'land': (1920, 1080), 'port': (1080, 1920), 'sq': (1080, 1080)}
FOV = {'land': 24.0, 'sq': 30.0, 'port': 40.0}          # vertical lens angle; the old film used 38 / 50 / 58
STEEP_MIN = 55.0        # degrees down over built-up ground
HEIGHT_MIN = 300.0      # metres above the ground over built-up ground
BUILT_UP_MIN = 5        # buildings within 200 m of the outline
SHOT_OF = {'title': 'A', 'size': 'B', 'frontage': 'B', 'gentle': 'C', 'elevation': 'C',
           'flood': 'D', 'septic': 'D', 'school': 'D', 'value': 'D', 'summary': 'E'}
DROP_ORDER = ['elevation', 'school', 'septic']   # left out first when the film is too full (never the six card facts of a land order before these)
FT = 3.28084
# Type sizes in film pixels (25 Dec): the source line and the credits were 16-17 px on 16:9, which is 7 px on a phone
# held sideways. Rule (type_issues): on a phone (844 px on its long side, 390 on its short one) fine print is at
# least 9 px, a label on the land at least 11 px.
TYPE = {'land': {'src': 22, 'credit': 21, 'label': 27},
        'port': {'src': 26, 'credit': 26, 'label': 32},
        'sq': {'src': 25, 'credit': 25, 'label': 31}}
RAISED = None           # a film with raised buildings (--buildings): the credit that names the heights (relief3d.CREDIT)
LANG = None             # the film's language when it is not English (dutch.use() sets 'nl'); overlay.json then says so
CREDIT_WORDS = {'en': ('exaggerated', 'Building heights:'), 'nl': ('vergroot', 'Gebouwhoogtes:')}     # what film_issues() looks for in the credits
RAISED_PITCH = (58, 57) # its slanted shots: flat enough for the walls to show, steep enough for the roofs to stay a photo
RAISED_BACK = 1.3       # and its close slanted shots stand this much further off than the photo needs: nearer, the plain walls look like a model
TURN = {}               # {shot: degrees clockwise}: film a shot from another side (a region or an order sets it)
MOUNTAIN = 0.2          # relief of at least this share of the lot's radius: a mountain side, never filmed from behind its crest
SPOT = 0.0              # how much the ground far from a small lot between houses is darkened (0 = not at all; Flanders sets it)
SPOT_RADIUS_M = 60.0    # a lot smaller than this gets the spot
PHONE_W = {'land': 844, 'port': 390, 'sq': 390}
PHONE_MIN = {'src': 9.0, 'credit': 9.0, 'label': 11.0}


# ---------------------------------------------------------------- small formatters (the same rounding as the sheet)
def money(v):
    return f'${v:,.0f}'


def ft(m):
    return f'{round(m * FT / 10) * 10:,.0f}'


def acres_txt(a):
    return f'{a:.2f}' if a < 1 else f'{a:.1f}'


def sqft(acres):
    return f'{round(acres * 43560 / 10) * 10:,.0f} sq ft'


def inches(rng):
    return f'{rng[0]}' if rng[0] == rng[1] else f'{rng[0]}–{rng[1]}'


def road_name(n):
    if not n:
        return None
    for a, b in ((' Trl', ' Trail'), (' Rd', ' Road'), (' Ln', ' Lane'), (' Dr', ' Drive'), (' Hwy', ' Highway')):
        if n.endswith(a):
            n = n[: -len(a)] + b
    return n


def miles(d):
    """9 miles, 1.4 miles, 1 mile."""
    v = f'{d:.1f}' if d < 3 else f'{int(d + 0.5)}'           # 6.5 is 7, not Python's banker's 6
    v = v[:-2] if v.endswith('.0') else v
    return f"{v} mile{'' if v == '1' else 's'}"


def is_home(f):
    lu = str(f.get('land_use') or '').strip().upper()
    return (f.get('imp_value') or 0) > 0 and f['gis_acres'] <= 2 and (not lu or lu[0] in 'AB')


def built_up(f):
    """Are there houses around? Then no shot may be low or slanted. From the open building footprints when we have
    them, otherwise from what the tax roll says (a home, a lot in a city, a small lot)."""
    n = (f.get('near') or {}).get('buildings_200m')
    if n is not None:
        return n >= BUILT_UP_MIN or is_home(f)
    return bool(is_home(f) or f.get('city') or f['gis_acres'] <= 3)


def vertical_exaggeration(f, radius_m):
    """1.0 = the real relief, which is what a photo shows. Only nearly flat open land (under 2.5 m of rise per 100 m
    across) gets 1.3, so a slight roll still reads; the credits then say so. Built-up ground never: it would only
    stretch the houses' ground."""
    rise = f['elev_m'][1] - f['elev_m'][0]
    if built_up(f) or rise >= 0.025 * 2 * radius_m:
        return 1.0
    return 1.3


def words(m):
    """Words a viewer reads in a moment: kicker, figure, sentence and the labels drawn on the land (the small source
    line is fine print)."""
    txt = [str(m.get(k) or '') for k in ('k', 'v', 's')] + list(m.get('labels') or [])
    return sum(1 for w in ' '.join(txt).split() if re.search(r'[A-Za-z0-9]', w))


def phone_px(fmt, px):
    """How tall a text of `px` film pixels is on a phone that shows the film as wide as its screen."""
    return px * PHONE_W[fmt] / FORMATS[fmt][0]


def type_issues(types=None):
    """Fine print that would be too small to read on a phone."""
    types = types or TYPE
    return [f'{fmt}: the {k} text is {phone_px(fmt, types[fmt][k]):.1f} px on a phone (at least {PHONE_MIN[k]:.0f})'
            for fmt in FORMATS for k in PHONE_MIN if phone_px(fmt, (types.get(fmt) or {}).get(k, 0)) < PHONE_MIN[k]]


def need(m):
    return max(MIN_READ, PER_WORD * words(m))


def in_or_near(town):
    return (' in ' if town.get('inside') else ' near ') + town['name'] if town and not town.get('spot') else ''


def _close(town):
    return town.get('inside', False) is None and town['straight_mi'] < 3 and town.get('central', True) and not town.get('spot')


def town_label(town):
    """The way to town. The measured point is the town's centre: for a lot in the town, or so close that the data does not
    say, the label names it, else the film says "in Immokalee" and "1.2 miles to Immokalee". `central` False = the point
    is no center (fetch.nearest_things): for a lot in the town no way is drawn. `spot` = a named place measured instead of
    the point ("… City Hall"), also when it is not confirmed that the lot lies in the town: then neither in nor near."""
    if town.get('inside') and not town.get('central', True):
        return None
    d = town.get('drive_mi')
    name = ('Center of ' if town.get('inside') or _close(town) else '') + (town.get('spot') or town['name'])
    return f"{name}, {miles(d)} by road" if d else f"{name}, {miles(town['straight_mi'])} in a straight line"


def town_row(town):
    """The same for the sheet."""
    d = town.get('drive_mi'); by = f"≈ {miles(d)} by road" if d else f"{miles(town['straight_mi'])} in a straight line"
    if town.get('inside'):
        return f"In {town['name']}" + (f', {by} to its center' if town.get('central', True) else '')
    return f"{'Center of ' if _close(town) else ''}{town.get('spot') or town['name']} {by}"


# ---------------------------------------------------------------- the moments
def moments(f, public_sample=False):
    """The film's texts in order: one fact each, in the words a careful estate agent would use."""
    from public_sample import school_kind          # here: public_sample.py imports is_home() from this file
    home = is_home(f)
    near = f.get('near') or {}
    town = near.get('town')
    cad = f"{f['county']} County Appraisal District" + (f", {f['parcel_year']}" if f.get('parcel_year') else '')
    lidar = 'USGS 1 m lidar' if f['dem'] == '1m' else 'USGS 10 m elevation model (no lidar here)'
    roads = 'Open road data (Overture Maps, OpenStreetMap)'
    ac = acres_txt(f['gis_acres'])
    out = []

    where = in_or_near(town)
    if home and f.get('city'):
        where = f" in {str(f['city']).title()}"
    what = f'Home on {ac} acres' if home else f'{ac} acres of land'
    title = {'id': 'title', 'k': f"{f['county']} County, Texas", 'v': what + where, 's': '', 'src': None}
    if town and town_label(town) and not (home and f.get('city')):       # the way to town is drawn on the land, with its distance
        title['labels'] = [town_label(town)]
    out.append(title)

    la = f.get('legal_acres') or None
    if home:
        s = sqft(f['gis_acres']) + (f", home built in {f['year_built']}" if f.get('year_built') else ', with a home on the tax roll')
        out.append({'id': 'size', 'k': 'Lot size', 'v': f'{ac} acres', 's': s, 'src': cad})
    else:
        # the tax roll has no building, but a footprint on the lot or a left-out note (often a mobile home, taxed apart) may show one
        doubt = f.get('buildings_on_lot') or NOTE in str(f.get('legal_desc') or '')
        vac = ', no buildings on the tax roll' if f.get('imp_value') == 0 and not doubt else ''
        if la and abs(la - f['gis_acres']) / la > 0.03:
            s = f'{la:.2f} acres on the deed, {ac} by the mapped outline'
        elif la:
            s = f'{la:.2f} acres on the deed' + vac
        else:
            s = "measured on the county's parcel map" + ('; no building on the tax roll' if vac else '')
        out.append({'id': 'size', 'k': 'Size', 'v': f'{ac} acres', 's': s, 'src': cad})

    fr = f.get('frontage_m') or 0
    kf = 'Street frontage' if home else 'Road frontage'
    if us_frontage.shown(f):
        fft = us_frontage.feet(fr)
        out.append({'id': 'frontage', 'k': kf, 'v': f'≈ {fft} ft', 's': us_frontage.where(f, public_sample, home), 'src': roads, 'labels': [f'{fft} ft']})
    else:
        out.append({'id': 'frontage', 'k': kf, 'v': 'None found', 's': us_frontage.none_found(f), 'src': roads})

    sl = f['slope']
    share = sl['acres_lt15'] / max(f['outline_acres'], 0.01)
    if share >= 0.9:
        out.append({'id': 'gentle', 'k': 'Terrain', 'v': 'Mostly level', 's': f'{share * 100:.0f}% of the lot slopes less than 15%', 'src': lidar})
    elif home:
        out.append({'id': 'gentle', 'k': 'Lot terrain', 'v': 'Sloping lot' if sl['median_pct'] >= 8 else 'Gently sloping',
                    's': f"a typical slope of {sl['median_pct']:.0f}%", 'src': lidar})
    else:
        out.append({'id': 'gentle', 'k': 'Gentle ground', 'v': f"≈ {sl['acres_lt15']:.1f} acres", 's': 'slope less than 15%; the rest is steeper', 'src': lidar})

    e = f['elev_ft']
    rise = round((f['elev_m'][1] - f['elev_m'][0]) * FT / 10) * 10
    if e[0] == e[1] or rise < 20:
        out.append({'id': 'elevation', 'k': 'Elevation', 'v': f'{e[0]} ft' if e[0] == e[1] else f'{e[0]}–{e[1]} ft', 's': 'above sea level; nearly flat across the lot', 'src': lidar})
    else:
        out.append({'id': 'elevation', 'k': 'Elevation', 'v': f'{e[0]}–{e[1]} ft',
                    # both ends are rounded: 350–380 ft beside "a rise of 20 ft" would read as a mistake
                    's': f'a rise of {rise:,.0f} ft across the lot' if int(e[1].replace(',', '')) - int(e[0].replace(',', '')) == rise else 'above sea level, from the lowest to the highest point', 'src': lidar,
                    'labels': ['Low point', 'High point']})

    fl = f.get('flood') or {}
    fema = 'FEMA National Flood Hazard Layer'
    if fl.get('status') == 'unmapped':
        out.append({'id': 'flood', 'k': 'Flood map', 'v': 'Not mapped by FEMA', 's': 'That is not the same as no flood risk.', 'src': fema})
    elif fl.get('status') == 'mapped':
        sf = fl.get('sfha_share', 0)
        if sf >= 0.005:
            zones = sorted(fl.get('zones', {}).items(), key=lambda x: -x[1])
            az = [z for z, _ in zones if z.startswith(('A', 'V'))]
            out.append({'id': 'flood', 'k': 'Flood zone', 'v': f"{sf * 100:.0f}% in flood zone {az[0] if az else 'A'}",
                        's': "FEMA's high-risk area. Ask about flood insurance.", 'src': fema})
        else:
            part = '' if fl.get('covered_share', 1) > 0.95 else f" (the map covers {fl['covered_share'] * 100:.0f}% of the lot)"
            out.append({'id': 'flood', 'k': 'Flood zone', 'v': 'Outside the flood zone', 's': "Zone X on FEMA's map" + part, 'src': fema})
    else:
        out.append({'id': 'flood', 'k': 'Flood zone', 'v': 'Not available', 's': 'Look it up at msc.fema.gov.', 'src': fema})

    so = f.get('soil') or {}
    sch = near.get('schools') or []
    if home:
        if sch:
            name = school_kind(sch[0]) if public_sample else sch[0][0]          # a home we publish: what it is, never its name
            out.append({'id': 'school', 'k': 'Nearest school', 'v': f'{miles(sch[0][1])} away', 's': f'{name}, in a straight line', 'src': 'Open places data (Overture Maps)'})
    elif so.get('status') == 'ok' and so.get('septic'):
        br = so.get('bedrock_in')
        out.append({'id': 'septic', 'k': 'Soil for septic', 'v': so['septic'],
                    's': 'for a standard septic field; ' + (f'bedrock at {inches(br)} inches' if br else 'a site test decides'), 'src': 'USDA NRCS soil survey'})

    mv = f.get('market_value')
    if not public_sample:
        if mv:
            te = f.get('tax_est')
            tax = (f"Estimated tax {money(te[0])}{'–' + money(te[1]).lstrip('$') if te[1] != te[0] else ''} a year, before exemptions" if te else 'No tax estimate available')
            out.append({'id': 'value', 'k': f"County appraisal {f.get('parcel_year') or ''}".strip(), 'v': money(mv), 's': tax,
                        'src': cad.split(',')[0] + (' · Texas Comptroller 2025 rates' if te else '')})
        else:
            out.append({'id': 'value', 'k': 'County appraisal', 'v': 'Not published', 's': 'The appraisal district lists no value.', 'src': cad})

    if home:
        line = f'A home on {ac} acres' + where + (f", built in {f['year_built']}" if f.get('year_built') else '')
    else:
        line = f'{ac} acres' + (where or (f" in {f['county']} County" if (town or {}).get('spot') else '')) + (f', with {us_frontage.feet(fr)} ft of road frontage' if fr >= us_frontage.SHOW_M else '')
    out.append({'id': 'summary', 'k': '', 'v': line + '.', 's': '', 'src': None})
    return out


def credits(f, ve=1.0, public_sample=False):
    c1 = ['USGS 3DEP ' + ('lidar' if f['dem'] == '1m' else 'elevation'), f"TxGIO {(f.get('imagery') or {}).get('label', 'orthoimagery')}",
          f"{f['county']} County Appraisal District", 'FEMA NFHL', 'USDA NRCS Soil Survey', 'Texas Comptroller 2025 rates',
          'Overture Maps / © OpenStreetMap contributors']
    c2 = ["The boundary is the appraisal district's mapped outline, not a survey", 'Tax is an estimate before exemptions']
    if public_sample:
        c1 = [c for c in c1 if not c.startswith('Texas Comptroller')]
        c2 = c2[:1]
    if ve > 1.001:
        c2.append(f'Terrain height exaggerated {ve:.1f}×')
    return ['Sources: ' + ' · '.join(c1), ' · '.join(c2), 'Film by PlotFlight']


# ---------------------------------------------------------------- timing
def fixed(lst):
    """Seconds of a film that are not reading time: opening, fades, gaps, cuts, credits, closing fade."""
    cuts = len({SHOT_OF[m['id']] for m in lst}) - 1
    return OPEN + CREDITS + END_FADE + sum(2 * FADE + GAP for _ in lst) + cuts * (CUT_GAP - GAP)


def pick_total(ms):
    """Length of the film in seconds. Texas: always 46. Another region may replace this (Flanders has more to tell
    and lets the film grow with its moments, be_flanders.pick_total)."""
    return T_TOTAL


def extra_show(m, f, sc, geo):
    """What a moment draws on the land when the region has its own drawing for it (None: the rules of build())."""
    return None


def schedule(ms, total=T_TOTAL):
    """Gives every moment its window. Returns (moments with t0, full0, full1, t1; credits window).
    Reading time = full1 - full0 >= need(m). A film that is too full loses moments in DROP_ORDER, never reading time."""
    ms = [dict(m) for m in ms]

    for drop in DROP_ORDER + [None]:
        if fixed(ms) + sum(need(m) for m in ms) <= total:
            break
        if drop is None:
            raise ValueError('the film does not fit in %.0f s even without the optional moments' % total)
        ms = [m for m in ms if m['id'] != drop]
    slack = total - fixed(ms) - sum(need(m) for m in ms)
    tot_need = sum(need(m) for m in ms)
    t = OPEN
    for i, m in enumerate(ms):
        hold = need(m) + slack * need(m) / tot_need
        m['t0'] = round(t, 3); m['full0'] = round(t + FADE, 3); m['full1'] = round(t + FADE + hold, 3); m['t1'] = round(t + 2 * FADE + hold, 3)
        m['shot'] = SHOT_OF[m['id']]
        nxt = ms[i + 1] if i + 1 < len(ms) else None
        t = m['t1'] + (CUT_GAP if nxt and SHOT_OF[nxt['id']] != m['shot'] else GAP)
    cred = {'t0': round(ms[-1]['t1'] + GAP, 3), 't1': round(total - END_FADE, 3)}
    return ms, cred


def cuts(ms, total=T_TOTAL):
    """[(shot, c0, c1)]: a shot runs from the middle of the gap before its first moment to the middle of the gap
    after its last one."""
    order = []
    for m in ms:
        if not order or order[-1][0] != m['shot']:
            order.append([m['shot'], m['t0'], m['t1']])
        else:
            order[-1][2] = m['t1']
    out = []
    for i, (s, a, b) in enumerate(order):
        c0 = 0.0 if i == 0 else round((order[i - 1][2] + a) / 2, 3)
        c1 = total if i == len(order) - 1 else round((b + order[i + 1][1]) / 2, 3)
        out.append((s, c0, c1))
    return out


# ---------------------------------------------------------------- camera
def half_angle(fmt):
    """Half of the narrower lens angle of a format, in radians."""
    w, h = FORMATS[fmt]
    v = math.radians(FOV[fmt] / 2)
    return min(v, math.atan(math.tan(v) * w / h))


def far_reach(r, pitch, fmt):
    """How far beyond the aim point the top of the frame sees the ground (flat ground), in metres."""
    v = FOV[fmt] / 2
    top = math.radians(pitch - v)
    if top <= math.radians(3):
        return float('inf')
    return r * math.sin(math.radians(pitch)) / math.tan(top) - r * math.cos(math.radians(pitch))


def corner_reach(r, pitch, fmt, shift=0.12):
    """The same for the upper corner of the frame on the side the picture is shifted away from (the lot stands right of
    the text, so the left corner looks further out): distance on the ground from the aim point, in metres."""
    w, h = FORMATS[fmt]
    p, v = math.radians(pitch), math.tan(math.radians(FOV[fmt] / 2))
    down = math.sin(p) - v * math.cos(p)
    if down <= 0.05:
        return float('inf')
    t = r * math.sin(p) / down
    side = v * w / h * (1 + (2 * shift if fmt == 'land' else 0))
    return math.hypot(t * (math.cos(p) + v * math.sin(p)) - r * math.cos(p), t * side)


def bearing(xy):
    """Compass bearing of a local (east, north) point from the parcel centre."""
    return math.degrees(math.atan2(xy[0], xy[1])) % 360


def scene_az(compass):
    """The compass side the camera stands on (0 = north, 90 = east) in the angle scene_v2.html uses: from the south and
    the other way round (0 = south, 90 = east, 180 = north). The only place where the two meet (26 Dec: they did not, and
    "north up" was south up in every film)."""
    return round(180 - compass, 2)


#        k = parcel radius as a share of the half frame is 1/k;   pitch open land;  pitch built-up
SHOTS = {'A': dict(k=(6.0, 4.8), open=(50, 47), built=(64, 61), turn=5),
         'B': dict(k=(1.75, 1.62), open=(70, 67), built=(74, 71), turn=10),
         'C': dict(k=(1.45, 1.32), open=(34, 38), built=(60, 58), turn=14, k_built=(1.9, 1.75)),
         'D': dict(k=(1.85, 1.7), open=(46, 43), built=(60, 57), turn=-12),
         'E': dict(k=(2.3, 4.2), open=(58, 64), built=(66, 70), turn=6)}


def shots(ms, fmt, radius_m, tex_m, outer_m, built, town_xy=None, low_xy=None, relief_m=0.0, total=T_TOTAL):
    """One continuous move per shot: start and end of distance r (m), pitch (degrees down) and az, the side the camera
    stands on in the scene's own angle (scene_az()). Here everything is thought in compass sides. On a mountain side shot
    D does not go round to the back (from behind the crest the lot hides and the shaded face fills the frame): it stands
    30-42 degrees beside shot C, a little steeper. Rules: far with a long lens; never closer than the photo is sharp; never so far or flat that
    the edge of the scene shows; built-up: STEEP_MIN and HEIGHT_MIN."""
    w, h = FORMATS[fmt]
    v = math.radians(FOV[fmt] / 2)
    sharp = 0.85 * tex_m * h / (2 * math.tan(v))            # one screen pixel never shows less than 0.85 photo pixel
    az_a = (bearing(town_xy) + 180 + 5) % 360 if town_xy else 205.0       # the town nearly straight ahead: its label then fits the 9:16 margins and never changes side
    az_c = bearing(low_xy) if (low_xy and relief_m >= 0.025 * 2 * radius_m and math.hypot(*low_xy) > 0.15 * radius_m) else (az_a + 120) % 360
    az0 = {'A': az_a, 'B': 175.0, 'C': az_c - 7, 'D': az_c + 160, 'E': 186.0}      # B and E: north is up, like a plan
    out = []
    for s, c0, c1 in cuts(ms, total):
        d = SHOTS[s]
        ks = d.get('k_built', d['k']) if built else d['k']
        ps = list(d['built'] if built else d['open'])
        raised = bool(RAISED and built and s in 'ACD')
        if raised:
            ps = list(RAISED_PITCH)
        ends = []
        for k, p in zip(ks, ps):
            p = max(p, FOV[fmt] / 2 + 14)                   # the top of the frame still looks 14° down: no horizon
            if built:
                p = max(p, STEEP_MIN)
            r = max(radius_m * k / math.tan(half_angle(fmt)), sharp * (RAISED_BACK if raised else 1))
            if built:
                r = max(r, HEIGHT_MIN / math.sin(math.radians(p)))
            while (far_reach(r, p, fmt) > 0.8 * outer_m or corner_reach(r, p, fmt) > 0.95 * outer_m) and r > sharp:
                r *= 0.95
            ends.append({'r': round(r, 1), 'pitch': round(p, 2)})
        ends[0]['az'] = round(az0[s] % 360, 2); ends[1]['az'] = round(az0[s] % 360 + d['turn'], 2)
        out.append({'id': s, 'c0': c0, 'c1': c1, 'm0': round(max(0.0, c0 - DISSOLVE / 2), 3), 'm1': round(min(total, c1 + DISSOLVE / 2), 3),
                    'a': ends[0], 'b': ends[1], 'fov': FOV[fmt]})
    by = {s['id']: s for s in out}
    if relief_m >= MOUNTAIN * radius_m and 'C' in by and 'D' in by:
        by['D']['a']['az'], by['D']['b']['az'] = by['C']['a']['az'] - 30, by['C']['a']['az'] - 42
        for e in (by['D']['a'], by['D']['b']):
            e['pitch'] = round(e['pitch'] + 6, 2)          # keeps most of the shaded valley behind the crest out of the frame
    for s in out:
        for e in (s['a'], s['b']):
            e['az'] = scene_az(e['az'] + TURN.get(s['id'], 0))
    return out


# ---------------------------------------------------------------- the overlay the scene draws
def build(f, sc, geo=None, public_sample=False):
    """overlay.json for scene_v2.html. sc = scene.json (radius_m, tex_m, outer_m, low_xy, high_xy, mask); geo = what
    is shown on the land: {'frontage': [[[x, y], ...], ...], 'flood_mask': bool} in local metres."""
    geo = geo or {}
    raw = moments(f, public_sample)
    total = float(pick_total(raw))
    ms, cred = schedule(raw, total)
    rp = sc['radius_m']
    town = (f.get('near') or {}).get('town')
    cx, cy = sc.get('center_utm', [0, 0])
    town_xy = [town['xy'][0] - cx, town['xy'][1] - cy] if town and town.get('xy') and ms[0].get('labels') else None
    built = built_up(f)
    ve = vertical_exaggeration(f, rp)
    relief = f['elev_m'][1] - f['elev_m'][0]
    for m in ms:
        own = extra_show(m, f, sc, geo)
        if own:
            m['show'] = own
        elif m['id'] == 'title':
            if town_xy:
                m['show'] = {'kind': 'town', 'xy': [round(town_xy[0], 1), round(town_xy[1], 1)], 'label': m['labels'][0]}
        elif m['id'] == 'frontage' and geo.get('frontage') and m.get('labels'):
            m['show'] = {'kind': 'frontage', 'lines': geo['frontage'], 'label': m['labels'][0]}
        elif m['id'] == 'elevation' and m.get('labels') and sc.get('low_xy') and sc.get('high_xy'):
            m['show'] = {'kind': 'elev', 'low': sc['low_xy'], 'high': sc['high_xy'], 'labels': m['labels']}
        elif m['id'] == 'gentle' and sc.get('mask') and m['v'].startswith('≈'):
            m['show'] = {'kind': 'tint', 'channel': 'gentle'}
        elif m['id'] == 'flood' and geo.get('flood_mask') and ' in flood zone ' in m['v']:
            m['show'] = {'kind': 'tint', 'channel': 'flood'}
        elif m['id'] == 'size':
            m['show'] = {'kind': 'fill'}
        if 'show' not in m:
            m.pop('labels', None)           # a label that is not drawn is not a text of the film
    ms, cred = schedule(ms, total)          # again: an undrawn label takes no reading time
    film = {'v': 2, 'total': total, 've': ve, 'built_up': built, 'credits': cred, 'dissolve': DISSOLVE, 'fade': FADE, 'type': TYPE,
            'spot': SPOT if (built and rp < SPOT_RADIUS_M) else 0.0,
            'shots': {fmt: shots(ms, fmt, rp, sc.get('tex_m') or 0.3, sc['outer_m'], built, town_xy, sc.get('low_xy'), relief, total) for fmt in FORMATS}}
    title = ms[0]
    ov = {'loc': {'k': title['k'], 't': title['v'], 's': title['s']}, 'pin': '', 'cards': ms[1:-1], 'end': ms[-1]['v'],
          'credit': credits(f, ve, public_sample), 'film': film,
          'title': {k: title[k] for k in ('t0', 'full0', 'full1', 't1', 'shot', 'show', 'labels') if k in title},
          'summary': {k: ms[-1][k] for k in ('t0', 'full0', 'full1', 't1', 'shot')}}
    if RAISED:
        ov['film']['raised'] = True
        ov['credit'][1] += ' · ' + RAISED
    if public_sample:
        ov['public_sample'] = True
    if LANG:
        ov['lang'] = LANG
    return ov


def all_moments(ov):
    t, s = ov['title'], ov['summary']
    return ([dict(t, id='title', k=ov['loc']['k'], v=ov['loc']['t'], s=ov['loc']['s'])] + list(ov['cards'])
            + [dict(s, id='summary', k='', v=ov['end'], s='')])


# ---------------------------------------------------------------- checks (qa.py)
def fact_check(ov, f):
    """Derives each moment's figure again from facts.json; returns what does not match."""
    bad = []
    by = {m['id']: m for m in all_moments(ov)}

    def want(mid, text, where='v'):
        m = by.get(mid)
        if m and text not in str(m.get(where) or ''):
            bad.append(f'{mid}: "{m.get(where)}" does not carry "{text}" from facts.json')

    ac = acres_txt(f['gis_acres'])
    want('title', ac); want('size', ac); want('summary', ac); want('title', f['county'], 'k')
    fr = f.get('frontage_m') or 0
    want('frontage', f'≈ {us_frontage.feet(fr)} ft' if us_frontage.shown(f) else 'None found')
    town = (f.get('near') or {}).get('town')
    if by['title'].get('labels'):
        lab = by['title']['labels'][0]
        if not town or town['name'] not in lab or miles(town.get('drive_mi') or town['straight_mi']) not in lab:
            bad.append(f'title: the town label "{lab}" does not match facts.json')
    if 'gentle' in by and by['gentle']['v'].startswith('≈'):
        want('gentle', f"{f['slope']['acres_lt15']:.1f}")
    if 'elevation' in by:
        want('elevation', f['elev_ft'][0]); want('elevation', f['elev_ft'][1])
    fl = f.get('flood') or {}
    if 'flood' in by and fl.get('status') == 'mapped' and fl.get('sfha_share', 0) >= 0.005:
        want('flood', f"{fl['sfha_share'] * 100:.0f}%")
    if 'flood' in by and fl.get('status') == 'mapped' and fl.get('sfha_share', 0) < 0.005 and '%' in by['flood']['v']:
        bad.append('flood: a share is shown but the lot is outside the flood zone')
    if 'septic' in by:
        want('septic', str((f.get('soil') or {}).get('septic')))
    if 'school' in by:
        from public_sample import school_kind
        s0 = f['near']['schools'][0]
        want('school', school_kind(s0) if ov.get('public_sample') else s0[0], 's'); want('school', miles(s0[1]))
    if 'value' in by and f.get('market_value'):
        want('value', money(f['market_value']))
    for m in all_moments(ov):
        if m['id'] not in ('title', 'summary') and not m.get('src'):
            bad.append(f"{m['id']}: no source line")
    return bad


def film_issues(ov, f=None):
    """Every broken rule of the v2 edit, as text. Empty list = the film follows the rules."""
    bad = []
    film = ov.get('film') or {}
    total = film.get('total', T_TOTAL)
    ms = all_moments(ov)
    for m in ms:
        read = m['full1'] - m['full0']
        if read + 1e-6 < need(m):
            bad.append(f"{m['id']}: {read:.1f} s to read {words(m)} words (needs {need(m):.1f})")
        if m['t0'] < 0 or m['t1'] > total:
            bad.append(f"{m['id']}: outside the film")
    for a, b in zip(ms, ms[1:]):
        if b['t0'] < a['t1'] - 1e-6:
            bad.append(f"{a['id']} and {b['id']} are on screen together")
    cr = film.get('credits') or {}
    if cr and (cr['t0'] < ms[-1]['t1'] - 1e-6 or cr['t1'] - cr['t0'] < 2.0):
        bad.append('the sources overlap the summary or show under 2 s')
    for fmt, sh in (film.get('shots') or {}).items():
        if not 3 <= len(sh) <= 5:
            bad.append(f'{fmt}: {len(sh)} shots (3 to 5)')
        if sh and (sh[0]['c0'] != 0 or abs(sh[-1]['c1'] - total) > 1e-6 or any(abs(a['c1'] - b['c0']) > 1e-6 for a, b in zip(sh, sh[1:]))):
            bad.append(f'{fmt}: the shots do not cover the film without a hole')
        ids = {s['id']: s for s in sh}
        for m in ms:
            s = ids.get(m['shot'])
            if not s or m['t0'] < s['c0'] - 1e-6 or m['t1'] > s['c1'] + 1e-6:
                bad.append(f"{fmt}: {m['id']} runs across a cut")
        for s in sh:
            for e in (s['a'], s['b']):
                if e['pitch'] < FOV[fmt] / 2 + 14 - 1e-6:
                    bad.append(f"{fmt} shot {s['id']}: {e['pitch']}° down would show the horizon")
                if film.get('built_up'):
                    if e['pitch'] < STEEP_MIN:
                        bad.append(f"{fmt} shot {s['id']}: {e['pitch']}° down over built-up ground (at least {STEEP_MIN:.0f}°)")
                    if e['r'] * math.sin(math.radians(e['pitch'])) < HEIGHT_MIN - 1:
                        bad.append(f"{fmt} shot {s['id']}: camera {e['r'] * math.sin(math.radians(e['pitch'])):.0f} m above built-up ground (at least {HEIGHT_MIN:.0f})")
            if abs(s['b']['az'] - s['a']['az']) > 25:
                bad.append(f"{fmt} shot {s['id']}: turns {abs(s['b']['az'] - s['a']['az']):.0f}° (one calm move, at most 25°)")
    if film.get('type'):
        bad += type_issues(film['type'])
    credit = ' '.join(ov.get('credit') or [])
    higher, raised = CREDIT_WORDS[ov.get('lang') or 'en']
    if (film.get('ve', 1) > 1.001) != (higher in credit):
        bad.append('the credits and the vertical exaggeration disagree')
    if bool(film.get('raised')) != (raised in credit):
        bad.append('raised buildings and the credit for the building heights disagree')
    if f is not None:
        bad += fact_check(ov, f)
        if bool(film.get('built_up')) != built_up(f):
            bad.append('built_up in the film differs from the facts')
    return bad
