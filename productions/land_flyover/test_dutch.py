"""The Dutch film and sheet (--lang nl): the same facts and figures as the English one, no English word left, English untouched."""
import copy
import json
import os
import re
import unittest
import be_flanders as be
import be_order
import dutch
import film_v2
import nl_order
import nl_pdok as nl
import relief3d
import test_be_flanders as tb
import test_nl_pdok as tn
from free_still import LINE, MARK

HERE = os.path.dirname(os.path.abspath(__file__))
SCENE = {'radius_m': 190.0, 'tex_m': 0.15, 'outer_m': 6400.0}
KEPT = ('moments', 'credits', 'built_up', 'is_home', 'fact_check', 'pick_total', 'extra_show', 'SPOT', 'SHOT_OF', 'DROP_ORDER', 'TURN', 'RAISED', 'LANG')


def film(region, home, public=False, raised=False):
    """One film's overlay, in the language that is on."""
    f = (tb if region == 'BE' else tn).facts(home)
    (be_order.use_flemish_film if region == 'BE' else nl_order.use_dutch_film)(film_v2)
    film_v2.RAISED = (relief3d.CREDIT_NL if film_v2.LANG else relief3d.CREDIT)[region.lower()] if raised else None
    return f, film_v2.build(f, SCENE, {}, public)


class Dutch(unittest.TestCase):
    def setUp(self):
        self.kept = {k: copy.deepcopy(getattr(film_v2, k)) for k in KEPT if hasattr(film_v2, k)}

    def tearDown(self):
        dutch.back()
        for k, v in self.kept.items():
            setattr(film_v2, k, v)

    def all(self):
        return [(r, h, p) for r in ('BE', 'NL') for h in (False, True) for p in (False, True)]

    def test_every_film_passes_its_own_rules_and_says_it_is_dutch(self):
        for r, h, p in self.all():
            dutch.use(r)
            f, ov = film(r, h, p, raised=h)
            self.assertEqual(ov['lang'], 'nl')
            self.assertEqual(film_v2.film_issues(ov, f), [], (r, h, p))
            dutch.back()

    def test_a_wrong_figure_or_an_english_word_fails(self):
        dutch.use('BE')
        f, ov = film('BE', False)
        bad = copy.deepcopy(ov)
        c = next(c for c in bad['cards'] if c['id'] == 'size')
        c['v'] = re.sub(r'\d', lambda m: str((int(m[0]) + 1) % 10), c['v'], count=1)
        self.assertTrue(any('figures differ' in x for x in film_v2.film_issues(bad, f)))
        bad = copy.deepcopy(ov)
        bad['cards'][0]['s'] = 'No building on it.'
        self.assertTrue(any('English in the Dutch film' in x for x in film_v2.film_issues(bad, f)))

    def test_numbers_are_read_in_their_own_notation(self):
        self.assertEqual(dutch.figures('27,342 m² · 2.73 ha', 'en'), dutch.figures('27.342 m² · 2,73 ha', 'nl'))
        self.assertNotEqual(dutch.figures('2.73 ha', 'en'), dutch.figures('2,37 ha', 'nl'))
        self.assertEqual(dutch.english_left('1.186 m² en 2,73 ha'), [])
        self.assertTrue(dutch.english_left('2.73 ha grond'))

    def test_flood_never_reads_as_the_official_score_or_as_safe(self):
        for h in (False, True):
            dutch.use('BE')
            f, ov = film('BE', h)
            t = next(c for c in ov['cards'] if c['id'] == 'flood')['s']
            self.assertIn(dutch.NOT_SCORE, t)
            meta = be.sheet_meta(f, 840)
            self.assertIn('informatieplicht van de verkoper niet', meta['disclaimer'])
            self.assertTrue(any(k == 'P-score en G-score' and 'niet op deze fiche' in v for k, v, _ in be.sheet_rows(f)))
            dutch.back()

    def test_a_public_home_names_only_its_municipality(self):
        for r, m in (('BE', be), ('NL', nl)):
            dutch.use(r)
            f, ov = film(r, True, True)
            self.assertEqual(m.sample_leaks(ov, f), [])
            a = f['address']
            self.assertNotIn(a['street'], ' '.join(be.overlay_texts(ov)))
            dutch.back()

    def test_the_sheet_has_the_same_rows_and_figures(self):
        for r, m, t in (('BE', be, tb), ('NL', nl, tn)):
            for h in (False, True):
                f = t.facts(h)
                old = m.sheet_rows(f)
                dutch.use(r)
                rows = m.sheet_rows(f)
                self.assertEqual(len(rows), len(old))
                for (a, b, c), (x, y, z) in zip(rows, old):
                    self.assertEqual(dutch._differ(a, f'{y} | {z}', f'{b} | {c}'), [])
                    self.assertEqual(dutch.english_left(f'{a} | {b} | {c}', dutch.names_of(f)), [], a)
                dutch.back()

    def test_each_country_keeps_its_own_words(self):
        dutch.use('BE'); fl = json.dumps([be.sheet_rows(tb.facts(True)), be.sheet_meta(tb.facts(True), 840)], ensure_ascii=False)
        dutch.back()
        dutch.use('NL'); du = json.dumps([nl.sheet_rows(tn.facts(True)), nl.sheet_meta(tn.facts(True), 840)], ensure_ascii=False)
        self.assertIn('gewestplan', fl.lower()); self.assertNotIn('bestemmingsplan', fl.lower())
        self.assertIn('bestemmingsplan', du.lower()); self.assertNotIn('gewestplan', du.lower())
        self.assertNotIn('bodemattest', du.lower())

    def test_english_comes_back_unchanged(self):
        for r, m, t in (('BE', be, tb), ('NL', nl, tn)):
            f = t.facts(True)
            was = json.dumps([m.moments(f, False), m.sheet_rows(f), m.credits_v2(f, 1.0)], default=str)
            dutch.use(r)
            self.assertNotEqual(json.dumps([m.moments(f, False), m.sheet_rows(f), m.credits_v2(f, 1.0)], default=str), was)
            dutch.back()
            self.assertEqual(json.dumps([m.moments(f, False), m.sheet_rows(f), m.credits_v2(f, 1.0)], default=str), was)
            self.assertIsNone(film_v2.LANG)
            _, ov = film(r, True)
            self.assertNotIn('lang', ov)

    def test_the_golden_outline_is_only_for_dutch_films(self):
        src = open(os.path.join(HERE, 'be_order.py')).read() + open(os.path.join(HERE, 'nl_order.py')).read()
        self.assertEqual(len(re.findall(r"if lang == 'nl':\n\s+make_order\.SCENE_QS \+= (?:be_order\.)?LINE_NL", src)), 2)
        self.assertEqual(src.count("&olg=1"), 1)

    def test_the_watermark_has_a_dutch_text(self):
        self.assertIn('voorbeeld', ' '.join(MARK['nl'])); self.assertNotIn('voorbeeld', ' '.join(MARK['en']))
        self.assertEqual(LINE['en'], ()); self.assertIn('--line-gold', LINE['nl'])


if __name__ == '__main__':
    unittest.main()
