#!/usr/bin/env python3
"""Tests for crs_fix.true_crs: an imagery tile whose CRS is mis-declared still lands on the parcel.

  python3 test_crs_fix.py        (plain asserts; also collected by pytest)

25 Dec: the ETCOG 2024 6 in tiles (East Texas) carry the CRS name "NAD83(2011) / Texas North Central (ftUS)" but declare
the unit as metre. Their coordinates are US survey feet, so every tile was warped far outside the scene and the first
order there (a home in Gregg County) rendered black.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rasterio.crs import CRS
from pyproj import Transformer
from crs_fix import true_crs

BAD = ('PROJCS["NAD83(2011) / Texas North Central (ftUS)",GEOGCS["NAD83(2011)",DATUM["NAD83_National_Spatial_Reference_System_2011",'
       'SPHEROID["GRS 1980",6378137,298.257222101]],PRIMEM["Greenwich",0],UNIT["degree",0.0174532925199433]],'
       'PROJECTION["Lambert_Conformal_Conic_2SP"],PARAMETER["latitude_of_origin",31.6666666666667],PARAMETER["central_meridian",-98.5],'
       'PARAMETER["standard_parallel_1",33.9666666666667],PARAMETER["standard_parallel_2",32.1333333333333],'
       'PARAMETER["false_easting",600000],PARAMETER["false_northing",2000000.0001016],UNIT["metre",1],AXIS["Easting",EAST],AXIS["Northing",NORTH]]')


def test_ftus_name_with_metre_unit_becomes_the_real_foot_crs():
    c = true_crs(CRS.from_wkt(BAD))
    assert abs(c.linear_units_factor[1] - 0.3048006096) < 1e-6
    lon, lat = Transformer.from_crs(c, 4326, always_xy=True).transform(3098795.5, 6912721.0)
    assert abs(lon - -94.8298) < 0.001 and abs(lat - 32.5773) < 0.001      # Longview, Gregg County


def test_correct_crs_is_left_alone():
    for epsg in (26914, 6584, 4326, 2277):
        c = CRS.from_epsg(epsg)
        assert true_crs(c) == c


def test_unknown_name_is_left_alone():
    c = CRS.from_wkt(BAD.replace('Texas North Central (ftUS)', 'Nowhere Grid (ftUS)'))
    assert true_crs(c) == c


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f(); print('ok', n)
