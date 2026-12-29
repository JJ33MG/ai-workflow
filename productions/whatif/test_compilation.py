"""Tests for the pure parts of compilation.py. Run: cd productions/whatif && python3 -m unittest test_compilation -v"""
import os, sys, unittest
from datetime import date
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from compilation import (answer_of, fit_minutes, is_posted, live_episodes, build_note, chapters, clock, episode_no, format_srt, lead_question, parse_srt,
                         pick_episodes, question_of, segment_starts, shift_cues, source_names, sources_of, week_label, week_of)


class Week(unittest.TestCase):
    LIB = [  # postedAt in UTC; Prague is UTC+1 in December
        {"business": "whatif", "title": "What If 3: moon (1:01)", "savedAt": "2026-12-09T02:00:00Z", "postedAt": "2026-12-14T11:45:00Z"},
        {"business": "whatif", "title": "What If 2: drop (0:58)", "savedAt": "2026-12-08T02:00:00Z", "postedAt": "2026-12-13T22:59:00Z"},   # 23:59 Sunday Prague
        {"business": "whatif", "title": "What If 5: spin (1:05)", "savedAt": "2026-12-09T23:00:00Z", "postedAt": "2026-12-13T23:01:00Z"},  # 00:01 Monday Prague
        {"business": "whatif", "title": "What If 18: star (1:05)", "savedAt": "2026-12-12T02:00:00Z", "postedAt": "2026-12-20T22:30:00Z"}, # 23:30 Sunday Prague
        {"business": "whatif", "title": "What If 21: sun (1:00)", "savedAt": "2026-12-13T02:00:00Z", "postedAt": "2026-12-20T23:30:00Z"},  # Monday 00:30 Prague
        {"business": "whatif", "title": "What If 22: lightning (1:06)", "savedAt": "2026-12-14T02:34:12Z"},                               # made, NOT on YouTube
        {"business": "whatif", "title": "What If 23: light (1:10)", "savedAt": "2026-12-14T02:37:00Z"},                                   # made, NOT on YouTube
        {"business": "whatif", "title": "What If compilation 14-20 Dec 2026: 14 questions (15:00)", "savedAt": "2026-12-21T10:00:00Z", "postedAt": "2026-12-21T12:00:00Z"},
        {"business": "routify", "title": "What If 30: not ours", "savedAt": "2026-12-15T10:00:00Z", "postedAt": "2026-12-15T10:00:00Z"},
        {"business": "whatif", "title": "What If 11: trench (0:59)", "savedAt": "2026-12-10T02:00:00Z", "postedUrl": "https://youtu.be/x"},  # posted, date unknown
    ]

    def test_week_bounds(self):
        self.assertEqual(week_of(date(2026, 12, 17)), (date(2026, 12, 14), date(2026, 12, 20)))
        self.assertEqual(week_of(date(2026, 12, 14)), (date(2026, 12, 14), date(2026, 12, 20)))
        self.assertEqual(week_of(date(2026, 12, 20)), (date(2026, 12, 14), date(2026, 12, 20)))

    def test_default_is_posted_in_prague_week(self):
        got = [episode_no(e["title"]) for e in pick_episodes(self.LIB, date(2026, 12, 14), date(2026, 12, 20))]
        self.assertEqual(got, [3, 5, 18])

    def test_unposted_never_picked(self):
        for by in ("posted", "saved"):
            got = [episode_no(e["title"]) for e in pick_episodes(self.LIB, None, date(2026, 12, 31), by=by)]
            self.assertNotIn(22, got); self.assertNotIn(23, got)
        self.assertEqual([episode_no(e["title"]) for e in pick_episodes(self.LIB, date(2026, 12, 14), date(2026, 12, 20), by="saved")], [])
        self.assertFalse(is_posted(self.LIB[5])); self.assertTrue(is_posted(self.LIB[-1]))

    def test_live_on_channel_counts_as_posted(self):
        got = [episode_no(e["title"]) for e in pick_episodes(self.LIB, date(2026, 12, 14), date(2026, 12, 20), by="saved", live={22})]
        self.assertEqual(got, [22])
        kits = [{"match": "What If 22:", "ytTitle": "What if you caught lightning? #shorts"}, {"match": "What If 23:", "ytTitle": "What if light? #shorts"}]
        stats = {"channels": [{"business": "whatif", "list": [{"title": "What if you caught lightning? #shorts"}]}]}
        self.assertEqual(live_episodes(kits, stats), {22})

    def test_all_posted_so_far(self):
        got = [episode_no(e["title"]) for e in pick_episodes(self.LIB, None, date(2026, 12, 20))]
        self.assertEqual(got, [2, 3, 5, 18])     # 11 has no postedAt date, 21 went online on the 21st

    def test_one_entry_per_episode_latest_wins(self):
        lib = [{"business": "whatif", "title": "What If 5: a (1:00)", "savedAt": "2026-12-15T01:00:00Z", "postedAt": "2026-12-15T11:00:00Z", "videoUrl": "old"},
               {"business": "whatif", "title": "What If 5: a (1:00)", "savedAt": "2026-12-16T01:00:00Z", "postedAt": "2026-12-15T11:00:00Z", "videoUrl": "new"}]
        got = pick_episodes(lib, date(2026, 12, 14), date(2026, 12, 20))
        self.assertEqual([e["videoUrl"] for e in got], ["new"])

    def test_label(self):
        self.assertEqual(week_label(date(2026, 12, 14), date(2026, 12, 20)), "14-20 Dec 2026")
        self.assertEqual(week_label(date(2026, 12, 28), date(2027, 1, 3)), "28 Dec - 3 Jan 2027")


SRT = "\ufeff1\r\n00:00:00,150 --> 00:00:02,000\r\nWhat if?\r\n\r\n2\n00:00:02,000 --> 00:00:04,500\nline one\nline two\n\n3\n00:01:02,250 --> 00:01:03,000\nAssumptions:\n\n4\n00:01:03,000 --> 00:01:04,000\nWhich what if next?\n"


class Srt(unittest.TestCase):
    def test_parse(self):
        c = parse_srt(SRT)
        self.assertEqual(len(c), 4)
        self.assertEqual(c[1], (2.0, 4.5, "line one line two"))
        self.assertAlmostEqual(c[2][0], 62.25)

    def test_shift_and_format_roundtrip(self):
        c = shift_cues(parse_srt(SRT), 3600 + 10.5)
        out = format_srt(c)
        self.assertIn("01:00:10,650 --> 01:00:12,500", out)
        self.assertEqual(parse_srt(out), c)

    def test_shift_cut_at_next_segment(self):
        c = shift_cues(parse_srt(SRT), 10, until=73.5)
        self.assertEqual(c[-1], (73.0, 73.5, "Which what if next?"))
        self.assertEqual(len(shift_cues(parse_srt(SRT), 10, until=72.0)), 2)

    def test_answer(self):
        cues = [(0, 1, "hook"), (1, 2, "a"), (2, 3, "b 1,000 km"), (3, 4, "c."), (4, 5, "d!"), (5, 6, "Assumptions: x"), (6, 7, "Which what if next?")]
        self.assertEqual(answer_of(cues), "b 1,000 km c. d!")
        self.assertEqual(answer_of(cues[:5] + [(6, 7, "Which what if next?")]), "b 1,000 km c. d!")


class Chapters(unittest.TestCase):
    def test_starts_with_crossfades(self):
        s, total = segment_starts([10.5, 60, 58, 8], fade=0.5)
        self.assertEqual(s, [0.0, 10.0, 69.5, 127.0])
        self.assertAlmostEqual(total, 135.0)

    def test_chapter_lines(self):
        s, total = segment_starts([10.5, 60, 58, 65, 8], fade=0.5)
        got = chapters([(s[0], "Intro"), (s[1], "What if A?"), (s[2], "What if B?"), (s[3], "What if C?")], total)
        self.assertEqual(got, ["0:00 Intro", "0:10 What if A?", "1:10 What if B?", "2:07 What if C?"])

    def test_too_short_is_dropped_and_under_three_is_none(self):
        got = chapters([(0, "Intro"), (6, "Q1"), (40, "Q2"), (80, "Q3")], 120)
        self.assertEqual(got, ["0:00 Intro", "0:40 Q2", "1:20 Q3"])
        self.assertEqual(chapters([(0, "Intro"), (12, "Q1")], 60), [])
        self.assertEqual(chapters([(0, "Intro"), (12, "Q1"), (30, "Q2"), (55, "Q3")], 60), ["0:00 Intro", "0:12 Q1", "0:30 Q2"])

    def test_clock(self):
        self.assertEqual(clock(59.9), "0:59")
        self.assertEqual(clock(1325.4), "22:05")
        self.assertEqual(clock(3725), "1:02:05")


class Text(unittest.TestCase):
    def test_questions(self):
        q = question_of("What if the Earth were squeezed into a black hole? How big would it be? #shorts")
        self.assertEqual(q, "What if the Earth were squeezed into a black hole? How big would it be?")
        self.assertEqual(lead_question(q), "What if the Earth were squeezed into a black hole?")
        self.assertEqual(episode_no("What If 42: coin (0:58)"), 42)
        self.assertIsNone(episode_no("What If compilation 14-20 Dec 2026: 21 questions (22:05)"))

    def test_sources(self):
        d = "Intro.\n\nA thought experiment. Sources: NASA Earth fact sheet; CODATA 2018 (G, NIST); NASA Earth fact sheet.\n\n#whatif"
        self.assertEqual(sources_of(d), "NASA Earth fact sheet; CODATA 2018 (G, NIST); NASA Earth fact sheet.")
        self.assertEqual(source_names(sources_of(d)), ["NASA Earth fact sheet", "CODATA 2018"])
        self.assertEqual(source_names("NASA Imagine the Universe, Neutron Stars (a Sun's mass; a cube 1 kg); Walpole et al. 2012, BMC Public Health"),
                         ["NASA Imagine the Universe", "Neutron Stars", "Walpole et al. 2012", "BMC Public Health"])
        self.assertEqual(source_names("g 9.80665 (NIST standard gravity), water 1000 kg/m^3, TNT 4.184 MJ/kg (NIST), UN world population ~8.2 billion, and NOAA"),
                         ["NOAA"])
        self.assertEqual(sources_of("", "x\nSOURCES\n- NOAA\n- NASA\n\nmore"), "NOAA; NASA")
        old = "Assumptions: inland. Values: NASA Earth and Sun fact sheets, NIST (speed of light), WMO (record cold).\n\nWhich what if next?"
        self.assertEqual(sources_of(old, "SOURCES AND VALUES (physics.py docstring): long"), "NASA Earth and Sun fact sheets, NIST (speed of light), WMO (record cold).")

    def test_note_fits(self):
        items = [{"at": f"{i}:00", "ep": i, "question": "What if " + "x" * 60 + "?", "answer": "y" * 250,
                  "sources": "; ".join(f"Source number {j} (with 1,234 detail)" for j in range(40))} for i in range(21)]
        note = build_note("header", items, limit=8000)
        self.assertLessEqual(len(note), 8000)
        self.assertEqual(note.count("Answer (spoken): " + "y" * 250), 21)
        small = build_note("h", items[:2], limit=8000)
        self.assertIn("Source number 39", small)

    def test_fit_minutes(self):
        eps = [{"ep": i} for i in (1, 2, 3, 4)]
        durs = {1: 60, 2: 60, 3: 60, 4: 60}
        kept, dropped = fit_minutes(eps, durs, {1: 5, 2: 900, 3: 10, 4: 50}, best=1, limit=150)
        self.assertEqual(([e["ep"] for e in kept], dropped), ([1, 2], [3, 4]))   # fewest views go, the lead stays
        self.assertEqual(fit_minutes(eps, durs, {}, best=1, limit=1000)[1], [])


if __name__ == "__main__":
    unittest.main()
