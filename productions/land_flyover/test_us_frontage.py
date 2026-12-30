#!/usr/bin/env python3
"""python3 test_us_frontage.py  (no network). Road frontage of a US order (us_frontage.py): what a customer pays for
must be true. 26 Dec: the first 25 m of both side lines were counted (Blanco said 820 ft, along the road it is about 730;
Llano said 110 ft where the lane only touches the lot over some 15 ft)."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from shapely.geometry import LineString, Point, Polygon, box
import us_frontage as uf

LOT = box(0, 0, 100, 200)                                   # 100 m wide on the south side, 200 m deep
SOUTH = (LineString([(-300, -9), (400, -9)]), 'Mill Road', 'residential')


def length(g):
    return sum(LineString(l).length for l in g['lines'])


def test_side_lines_never_count():
    g = uf.frontage(LOT, [SOUTH])
    assert abs(g['frontage_m'] - 100) < 0.5 and g['access_roads'] == ['Mill Road'] and not g['frontage_end'], g
    assert abs(length(g) - g['frontage_m']) < 0.5           # what is drawn in amber is what is counted


def test_curved_road():
    arc = [(300 * math.sin(a / 50), 300 - 300 * math.cos(a / 50)) for a in range(-15, 16)]
    lot = Polygon(arc + [(120, 250), (-120, 250)])
    road = LineString([(309 * math.sin(a / 50), 300 - 309 * math.cos(a / 50)) for a in range(-40, 41)])
    want = LineString(arc).length
    assert abs(uf.frontage(lot, [(road, 'Bend Road', 'residential')])['frontage_m'] - want) < 0.02 * want


def test_corner_lot_counts_both_roads():
    west = (LineString([(-9, -9), (-9, 400)]), 'Oak Street', 'residential')
    g = uf.frontage(LOT, [SOUTH, west])
    assert abs(g['frontage_m'] - 300) < 1 and g['access_roads'] == ['Oak Street', 'Mill Road'], g


def test_a_neighbour_in_between_blocks():
    house = box(20, -5, 60, 0)                              # somebody else's strip between the lot and the road
    assert abs(uf.frontage(LOT, [SOUTH], [house])['frontage_m'] - 60) < 2
    assert uf.frontage(LOT, [SOUTH], [box(-50, -5, 150, 0)])['frontage_m'] == 0


def test_the_roads_own_parcel_does_not_block():
    row = box(-400, -18, 500, 0)                            # the right of way, mapped as a parcel of its own
    assert abs(uf.frontage(LOT, [SOUTH], [row])['frontage_m'] - 100) < 0.5
    field = box(-100, -400, 300, 0)                         # a field with the road drawn through it is no right of way
    assert uf.frontage(LOT, [SOUTH], [field])['frontage_m'] == 0


def test_road_that_ends_on_the_lot():
    """Llano: a lane 15 m wide between two neighbours stops at the lot. Only the edge the lane ends on counts."""
    lane = (LineString([(50, 400), (50, 210)]), 'Bird Lane', 'residential')
    nb = [box(-20, 200, 42.5, 260), box(57.5, 200, 140, 260)]
    g = uf.frontage(LOT, [lane], nb)
    assert abs(g['frontage_m'] - 15) < 1.5 and g['frontage_end'] == ['Bird Lane'] and g['access_roads'] == ['Bird Lane'], g
    f = dict(g)
    assert uf.shown(f) and uf.where(f) == 'at the end of Bird Lane' and uf.where(f, public=True, home=True) == 'at the end of the street'


def test_road_that_ends_beside_the_lot_line():
    """The lane ends before a neighbour; our side line runs on in the lane's direction. It is not frontage."""
    lane = (LineString([(-12, 400), (-12, 215)]), 'Bird Lane', 'residential')
    assert uf.frontage(LOT, [lane], [box(-60, 0, 0, 200)])['frontage_m'] == 0
    assert uf.frontage(LOT, [lane])['frontage_m'] < 12      # nothing known in between: at most the corner


def test_turning_circle_counts_its_arc():
    """Bastrop: the lot wraps a quarter of the turning circle at the end of the road."""
    r = 18.0
    arc = [(r * math.cos(math.radians(a)), r * math.sin(math.radians(a))) for a in range(-60, 31, 3)]
    lot = Polygon(arc + [(150, 87), (150, -251), (75, -130)])
    nb = [Polygon([(9, -300), (9, -15.6), (75, -130), (75, -300)])]     # the next lot, along the road itself
    road = (LineString([(0, -300), (0, 0)]), 'Timber Court', 'residential')
    g = uf.frontage(lot, [road], nb)
    want = LineString(arc).length
    assert abs(g['frontage_m'] - want) < 0.12 * want and g['access_roads'] == ['Timber Court'], (g['frontage_m'], want)


def test_side_street_opposite_does_not_make_side_lines_frontage():
    stem = (LineString([(0, -9), (0, -300)]), 'Side Street', 'residential')          # ends on Mill Road in front of our corner
    g = uf.frontage(LOT, [SOUTH, stem])
    assert abs(g['frontage_m'] - 100) < 0.5 and g['access_roads'] == ['Mill Road'], g


def test_split_road_is_one_road():
    a, b = (LineString([(-300, -9), (40, -9)]), 'Mill Road', 'residential'), (LineString([(40, -9), (400, -9)]), 'Mill Road', 'residential')
    assert abs(uf.frontage(LOT, [a, b])['frontage_m'] - 100) < 0.5


def test_outline_drawn_to_the_middle_of_the_road():
    for y in (0, 4, 8):                                     # Texas surveys often run to the centre of a county road
        g = uf.frontage(LOT, [(LineString([(-300, y), (400, y)]), 'County Road 1', 'unclassified')])
        assert abs(g['frontage_m'] - 100) < 0.5, (y, g)
    assert uf.frontage(LOT, [(LineString([(-300, 60), (400, 60)]), 'County Road 1', 'unclassified')])['frontage_m'] == 0


def test_wide_highway_is_not_missed():
    assert abs(uf.frontage(LOT, [(LineString([(-300, -40), (400, -40)]), 'US Highway 90', 'primary')])['frontage_m'] - 100) < 0.5
    assert uf.frontage(LOT, [(LineString([(-300, -40), (400, -40)]), 'Mill Road', 'residential')])['frontage_m'] == 0


def test_what_is_no_public_road():
    line = LineString([(-300, -5), (400, -5)])
    for name, cls in ((None, 'service'), ('Farm Track', 'track'), ('Interstate 10', 'motorway'), (None, 'unknown'), ('Trail', 'path')):
        assert uf.frontage(LOT, [(line, name, cls)])['frontage_m'] == 0, (name, cls)
    assert uf.frontage(LOT, [(line, None, 'service')])['service_road'] is True
    assert uf.frontage(LOT, [(line, 'Enchanted View', 'service')])['frontage_m'] > 99       # a named private lane is a road
    assert uf.frontage(LOT, [(line, None, 'residential')])['access_road'] is None


def test_feet():
    assert uf.feet(4.3) == '15' and uf.feet(17.2) == '55' and uf.feet(222) == '730' and uf.feet(433) == '1,420'


def test_words():
    along = {'frontage_m': 200.0, 'access_roads': ['Timber Ct', 'Woodlands Dr'], 'frontage_end': []}
    assert uf.where(along).startswith('along Timber') and ' and Woodlands Drive' in uf.where(along)
    assert uf.where({'frontage_m': 50.0, 'access_roads': [], 'frontage_end': []}) == 'along an unnamed road'
    assert uf.where({'frontage_m': 50.0, 'access_roads': ['A Rd']}) == 'along A Road'       # facts.json of an older order
    both = {'frontage_m': 80.0, 'access_roads': ['A Rd', 'B Ln'], 'frontage_end': ['B Ln']}
    assert uf.where(both) == 'along A Road and at the end of B Lane'
    assert not uf.shown({'frontage_m': 4.0, 'frontage_end': []}) and uf.shown({'frontage_m': 4.0, 'frontage_end': ['B Ln']})


def test_film_card_and_sheet_say_the_same():
    import film_v2, make_order as mo
    from test_film_v2 import LANDF, SC
    f = dict(LANDF, frontage_m=4.3, access_road='Bird Lane', access_roads=['Bird Lane'], frontage_end=['Bird Lane'])
    ov = film_v2.build(f, SC, {'frontage': [[[0, 0], [4, 1]]]})
    m = [c for c in ov['cards'] if c['id'] == 'frontage'][0]
    assert m['v'] == '≈ 15 ft' and m['s'] == 'at the end of Bird Lane' and m['show']['label'] == '15 ft'
    assert 'frontage' not in ov['end']                      # 15 ft is an entrance, not a selling point
    assert not film_v2.film_issues(ov, f)
    assert '≈ 15 ft (4 m) at the end of Bird Lane' in {k: v for k, v, _ in mo.sheet_rows(f)}['Road frontage']
    assert [c for c in mo.make_cards(f) if c['k'] == 'Road frontage'][0]['s'] == 'at the end of Bird Lane'
    g = dict(f, frontage_m=0.0, access_road=None, access_roads=[], frontage_end=[], service_road=True)
    s = [x for x in film_v2.moments(g) if x['id'] == 'frontage'][0]
    assert s['v'] == 'None found' and s['s'] == 'Only a driveway or private lane is mapped here. Check legal access.'


def test_more_roads_than_names_are_counted():
    from shapely.geometry import LineString, box
    f = uf.frontage(box(0, 0, 200, 100), [(LineString([(-50, -10), (250, -10)]), 'A Road', 'residential'), (LineString([(210, -50), (210, 150)]), 'B Road', 'residential'), (LineString([(-10, -50), (-10, 150)]), 'C Road', 'residential')])
    assert f['access_roads'][0] == 'A Road' and len(f['access_roads']) == 2 and f['road_count'] == 3
    assert uf.where(f) == 'along 3 roads, the longest stretch on A Road'
    assert uf.where(dict(f, road_count=2)).count(' and ') == 1
    g = uf.frontage(box(0, 0, 200, 100), [(LineString([(-50, -10), (250, -10)]), None, 'residential'), (LineString([(210, -50), (210, 150)]), 'B Road', 'residential')])
    assert g['road_count'] == 2 and uf.where(g) == 'along 2 roads, one of them B Road'      # a road without a name is a road too


if __name__ == '__main__':
    n = 0
    for k, fn in list(globals().items()):
        if k.startswith('test_'):
            fn(); n += 1; print('ok', k)
    print(n, 'tests passed')
