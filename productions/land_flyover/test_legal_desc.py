#!/usr/bin/env python3
"""Tests for legal_desc.clean_legal_desc: a property sheet never carries names of people.

  python3 test_legal_desc.py        (plain asserts, no dependencies; also collected by pytest)

25 Dec: the sheet for Gillespie parcel 32988 printed the appraisal district's legal description verbatim, and that text
ended in an owner note with two people's names and their mobile home. Survey and abstract names are land-record wording
and stay. No real person's name is written in this file: the Gillespie text is read from its facts.json when present.
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from legal_desc import NOTE, clean_legal_desc, has_owner_note

LEFT_OUT = '(owner notes in the public legal description left out)'


def test_note_text():
    assert NOTE == LEFT_OUT


def test_mobile_home_owner_note_is_dropped():
    raw = "ABS A0123 J SMITH SUR 486, 18.8 ACRES, -JOHN DOE III & JANE ROE DOE'S M/H LOCATED ON THIS PROP-"
    out = clean_legal_desc(raw)
    assert out == f'ABS A0123 J SMITH SUR 486, 18.8 ACRES {LEFT_OUT}', out
    for w in ('DOE', 'JANE', 'JOHN', 'ROE', 'M/H', 'LOCATED'):
        assert w not in out, (w, out)
    assert has_owner_note(raw) and not has_owner_note(out)


def test_placeholder_from_the_brief():
    out = clean_legal_desc('LOT 4, BLOCK 2, JOHN DOE & JANE DOE M/H LOCATED ON THIS PROP')
    assert out == f'LOT 4, BLOCK 2 {LEFT_OUT}', out


def test_gillespie_real_text_when_present():
    p = os.path.join(HERE, 'out', 'gillespie_32988', 'facts.json')
    if not os.path.exists(p):
        print('   (skipped: out/gillespie_32988/facts.json not here)'); return
    raw = json.load(open(p)).get('legal_desc') or ''
    if not has_owner_note(raw):
        print('   (facts.json already cleaned)')
        assert clean_legal_desc(raw) == raw
        return
    out = clean_legal_desc(raw)
    assert out.endswith(LEFT_OUT), out
    kept = out[:-len(LEFT_OUT)].strip()
    assert kept.startswith('ABS A0114') and kept.endswith('18.8 ACRES'), kept
    assert 'M/H' not in out and "'S" not in out
    tail = raw[raw.index('18.8 ACRES') + len('18.8 ACRES'):]
    for w in re.findall(r"[A-Z]{3,}", tail):
        assert w not in kept, f'word from the owner note kept: {w}'


def test_plain_subdivision_is_unchanged():
    for raw in ('THE WOODLANDS, BLOCK A, LOT 33, ACRES 5.0500', 'OAK HILL ESTATES, LOT 3, BLK 2', 'RIVER BEND RANCH UNIT 2, LOT 14, 10.01 ACRES'):
        assert clean_legal_desc(raw) == raw, clean_legal_desc(raw)


def test_abstract_and_survey_names_stay():
    for raw in ('ABS A0123 J SMITH SUR', 'A0456 THOS LEE SURVEY 12, 40.0 ACRES', 'AB 1185 PRE J DOE ALL 80 ACRES',
                'ABS 7 H & TC RR CO SUR 15 BLK 4, 320 AC', 'T&P RY CO SUR, SEC 12, BLK 34, UND 50% INT', 'ABS 233 SUR 14 GC & SF RR CO, 12.5 ACRES'):
        assert clean_legal_desc(raw) == raw, (raw, clean_legal_desc(raw))


def test_hale_real_text_when_present():
    p = os.path.join(HERE, 'out', 'hale_13816', 'facts.json')
    if os.path.exists(p):
        raw = json.load(open(p)).get('legal_desc') or ''
        assert clean_legal_desc(raw) == raw, clean_legal_desc(raw)


def test_owner_markers():
    cases = {
        'LOT 5 BLK 2 OAK ADDN OWNED BY JOHN DOE': 'LOT 5 BLK 2 OAK ADDN',
        'ABS 12 J SMITH SUR, 5.0 ACRES, C/O JANE DOE': 'ABS 12 J SMITH SUR, 5.0 ACRES',
        'ABS 12 J SMITH SUR, 5.0 ACRES % JANE DOE': 'ABS 12 J SMITH SUR, 5.0 ACRES',
        'LOT 9, RIVER OAKS, LIFE ESTATE JANE DOE': 'LOT 9, RIVER OAKS',
        'LOT 9 RIVER OAKS JOHN DOE ET UX': 'LOT 9',
        'TRACT 3, 10 ACRES, JOHN DOE ET AL': 'TRACT 3, 10 ACRES',
        'TRACT 3, 10 ACRES, JANE DOE ETVIR': 'TRACT 3, 10 ACRES',
        'ABS 44 SUR 9, 2.0 AC, MOBILE HOME ONLY, LABEL TEX0123456, JOHN DOE': 'ABS 44 SUR 9, 2.0 AC',
        'LOT 1, BLK 1, ESTATE OF JOHN DOE': 'LOT 1, BLK 1',
        'LOT 1, BLK 1, JOHN DOE TRUSTEE': 'LOT 1, BLK 1',
        'LOT 2, ATTN: JANE DOE': 'LOT 2',
    }
    for raw, kept in cases.items():
        out = clean_legal_desc(raw)
        assert out == f'{kept} {LEFT_OUT}', (raw, out)
        assert 'DOE' not in out


def test_everything_after_a_marker_goes_even_legal_looking_words():
    out = clean_legal_desc('LOT 7, M/H OWNED BY JOHN DOE, SERIAL 12345, LOT 7 OAK PARK')
    assert out == f'LOT 7 {LEFT_OUT}', out


def test_name_pair_without_a_marker_is_dropped_when_in_doubt():
    out = clean_legal_desc('ABS 12 J SMITH SUR, 5.0 ACRES, JOHN DOE & JANE DOE')
    assert out == f'ABS 12 J SMITH SUR, 5.0 ACRES {LEFT_OUT}', out


def test_only_an_owner_note():
    assert clean_legal_desc('M/H ONLY OWNED BY JOHN DOE') == LEFT_OUT


def test_empty_and_idempotent():
    assert clean_legal_desc(None) is None and clean_legal_desc('') is None and clean_legal_desc('  ') is None
    for raw in ('LOT 4, BLOCK 2, JOHN DOE & JANE DOE M/H LOCATED ON THIS PROP', 'THE WOODLANDS, BLOCK A, LOT 33, ACRES 5.0500', 'M/H ONLY OWNED BY JOHN DOE'):
        once = clean_legal_desc(raw)
        assert clean_legal_desc(once) == once


def test_sheet_row_uses_it():
    """make_order.sheet_rows must not print the raw text (checked on the source: importing it needs geopandas)."""
    src = open(os.path.join(HERE, 'make_order.py')).read()
    assert 'legal_desc_for_sheet(' in src and "f['legal_desc'].title()" not in src
    assert "clean_legal_desc(str(row.get('LEGAL_DESC')" in src, 'facts.json must get the cleaned text'
    from legal_desc import legal_desc_for_sheet
    assert legal_desc_for_sheet('LOT 4, BLOCK 2, JOHN DOE M/H LOCATED ON THIS PROP') == f'Lot 4, Block 2 {LEFT_OUT}'
    assert legal_desc_for_sheet('THE WOODLANDS, BLOCK A, LOT 33, ACRES 5.0500') == 'The Woodlands, Block A, Lot 33, Acres 5.0500'
    assert legal_desc_for_sheet('ABS 9 SUR OF J SMITH') == 'Abs 9 Sur of J Smith'
    assert legal_desc_for_sheet(None) is None


if __name__ == '__main__':
    n = 0
    for k, v in sorted(globals().items()):
        if k.startswith('test_') and callable(v):
            v(); n += 1; print('ok', k)
    print(f'{n} tests passed')
