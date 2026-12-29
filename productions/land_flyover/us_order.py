#!/usr/bin/env python3
"""PlotFlight in Florida and Montana: one parcel from the state's open parcel data and the US national open data (us_open.py).

  python3 us_order.py --state MT --parcel 06121126401010000 --out out/mt_bridger_foothills/          # scene + dossier + sheet
  python3 us_order.py --state MT --lat 45.9790 --lon -111.0615 --out out/mt_x/                       # the parcel under a point
  python3 us_order.py --state MT --parcel 06121126401010000 --out out/mt_bridger_foothills/ --film   # the full order

The driver is nc_order.py's own (scene, dossier, sheet, film); only the state module is another one. A further state is one
entry in us_open.STATES plus its branch in record().
"""
import argparse, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import nc_order
import us_open

USED = ('PHOTOS', 'ACRE', 'BE_NAMES', 'be', 'download_plan', 'photo_label', 'fetch_photo', 'lidar_projects', 'gather', 'public_facts', 'moments', 'credits', 'fact_check', 'pick_total', 'show_for',
        'V2_SHOTS', 'V2_DROP', 'sheet_meta', 'sheet_rows', 'base_rows')         # what nc_order.py asks its state module for


def use_state(state=None):
    nc_order.nc, nc_order.DRIVER = us_open, os.path.abspath(__file__)
    if state:
        nc_order.STATE = us_open.CURRENT = state


def missing_hooks():
    use_state()
    return [f'us_open.{n}' for n in USED if not hasattr(us_open, n)] + nc_order.missing_hooks()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--state', choices=list(us_open.STATES)); ap.add_argument('--parcel'); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--out', required=True)
    ap.add_argument('--public-sample', action='store_true', help='no road name and no value in the video (a home we publish)')
    ap.add_argument('--film', action='store_true'); ap.add_argument('--rebuild', action='store_true'); ap.add_argument('--refresh-facts', action='store_true'); ap.add_argument('--no-sheet', action='store_true')
    ap.add_argument('--scene-only', action='store_true', help='build and keep the scene and stop: enough for a still (hero_photo.py, free_still.py), no dossier')
    ap.add_argument('--view', default='--r 7 --pitch 36 --az 80 --fill 0.06', help='hero_photo.py camera for the picture on the sheet')
    ap.add_argument('--qa', metavar='ORDER_DIR', help='run qa.py on a finished order (used by --film)')
    a = ap.parse_args()
    use_state(a.state)
    if a.qa:
        return nc_order.qa(os.path.abspath(a.qa))
    if not a.state or not (a.parcel or (a.lat is not None and a.lon is not None)):
        ap.error('give --state with --parcel, or --state with --lat and --lon')
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    P = us_open.parcel_by_id(a.state, a.parcel) if a.parcel else us_open.parcel_at(a.state, a.lon, a.lat)
    sc = nc_order.build_scene(P, out, 'naip', a.rebuild)
    if a.scene_only:
        return print('scene:', nc_order.paths(out)[3])
    f, _ = nc_order.dossier(P, out, sc, a.public_sample, a.refresh_facts)
    if a.film:
        return nc_order.film(out, a.public_sample)
    if not a.no_sheet:
        print('sheet:', nc_order.sheet(f, out, sc, a.view.split()))
    print('scene:', nc_order.paths(out)[3])


if __name__ == '__main__':
    main()
