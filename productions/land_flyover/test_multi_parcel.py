"""A tract of several cadastral parcels (29 Dec: Mill Creek Ridge, 27.92 + 110.78 = 138.70 acres) is one outline."""
import unittest
import geopandas as gpd
from shapely.geometry import box
import fetch


def row(pid, geom, legal):
    return gpd.GeoDataFrame({'PROP_ID': [pid], 'LEGAL_AREA': [legal], 'PARCEL_YEAR': ['2026']}, geometry=[geom], crs=4326)


class Multi(unittest.TestCase):
    def test_touching_parcels_become_one(self):
        d = fetch.join_parcels([row('1', box(0, 0, 1, 1), '27.92'), row('2', box(1, 0, 2, 1), '110.78')])
        self.assertEqual(len(d), 1)
        self.assertEqual(d.geometry.iloc[0].geom_type, 'Polygon')
        self.assertAlmostEqual(d.geometry.iloc[0].area, 2, places=5)
        self.assertAlmostEqual(float(d.LEGAL_AREA.iloc[0]), 138.70)
        self.assertEqual(d.PROP_ID.iloc[0], '1+2')

    def test_a_hairline_spike_in_the_map_is_not_drawn(self):
        spike = box(0, 0, .01, .01).union(box(-.005, .005, 0, .005002))
        d = fetch.join_parcels([row('1', spike, '1'), row('2', box(.01, 0, .02, .01), '1')])
        self.assertAlmostEqual(d.geometry.iloc[0].bounds[0], 0, places=5)

    def test_parcels_apart_are_refused(self):
        with self.assertRaises(SystemExit):
            fetch.join_parcels([row('1', box(0, 0, 1, 1), '1'), row('2', box(5, 0, 6, 1), '1')])


if __name__ == '__main__':
    unittest.main()
