"""Repair an imagery tile's CRS when its header contradicts itself.

The ETCOG 2024 6 in tiles name their CRS "NAD83(2011) / Texas North Central (ftUS)" but declare the unit as metre;
the coordinates are US survey feet. Rule: a projected CRS whose name says (ftUS) or (ft) while its unit is the metre is
replaced by the EPSG definition of that exact name. Anything else is returned unchanged.
"""
from functools import lru_cache
from rasterio.crs import CRS


@lru_cache(maxsize=None)
def _epsg_by_name(name):
    from pyproj.database import query_crs_info
    hits = [i.code for i in query_crs_info(auth_name='EPSG') if i.name == name]
    return int(hits[0]) if len(hits) == 1 else None


def true_crs(crs):
    try:
        if not crs or not crs.is_projected:
            return crs
        from pyproj import CRS as P
        name = P.from_wkt(crs.to_wkt()).name
        if ('(ftUS)' in name or '(ft)' in name) and abs(crs.linear_units_factor[1] - 1.0) < 1e-9:
            code = _epsg_by_name(name)
            if code:
                return CRS.from_epsg(code)
    except Exception:
        pass
    return crs
