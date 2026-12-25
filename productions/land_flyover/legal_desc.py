"""PlotFlight: the appraisal district's legal description without names of people (pure, no dependencies).

25 Dec: a county's public `legal_desc` can end in an owner note ("... 18.8 ACRES, -<two people>'S M/H LOCATED ON THIS
PROP-"). A sample or customer sheet must not carry names of people, so everything that reaches a customer (the property
sheet, facts.json and whatever is copied from it) goes through clean_legal_desc first.

Kept: the land-record wording (abstract, survey, lot, block, tract, section, acreage, subdivision). A survey name
("ABS A0123 J SMITH SUR", "Thos Lee Survey", "H & TC RR CO SUR") is part of the legal description and stays.
Dropped: the owner or mobile-home note and everything after it; when in doubt the fragment goes and NOTE is appended.
"""
import re

NOTE = '(owner notes in the public legal description left out)'

# Where an owner or mobile-home note starts. Everything from here on is dropped.
_MARKER = re.compile(r"""
      \bM\s*/\s*H\b | \bMH\s+(?:ONLY|LOCATED|ON)\b | \bMOBILE\s+HOME\b | \bMANUFACTURED\s+HOM(?:E|ING)\b
    | \bLOCATED\s+ON\b | \bLABEL\s*\#? | \bSERIAL\b
    | \bOWNED\s+BY\b | \bOWNERS?\b | \bC\s*/\s*O\b | (?<!\d)% | \bATTN\b | \bAKA\b | \bDBA\b
    | \bLIFE\s+EST(?:ATE)?\b | \bESTATE\s+OF\b | \bHEIRS\s+OF\b | \bTRUSTEES?\b
    | \bET\s*\.?\s*(?:AL|UX|VIR)\b
""", re.I | re.X)

# Land-record wording inside the marker's own fragment: the fragment is kept up to the last of these.
_ANCHOR = re.compile(r"""
      \b(?:LOTS?|LT|BLOCK|BLK|UNIT|PHASE|SEC|SECTION)\s*\#?\s*(?:\d+[A-Z]?|[A-Z])\b
    | \b(?:TRACT|TR|ABST?|AB|SUR|SURVEY|SVY|OUTLOT|PH)\s*\#?\s*[A-Z]?-?\d+[A-Z]?\b
    | \b\d+(?:\.\d+)?\s*(?:ACRES?|AC)\b | \b(?:ACRES?|AC)\s*\d+(?:\.\d+)?\b
    | \b(?:SUR|SURVEY|SVY|ADDN?|ADDITION|SUBD?|SUBDIVISION)\b
""", re.I | re.X)

# A fragment with any of these (or a digit) is land-record wording, also when it has an "&" ("H & TC RR CO SUR").
_LEGAL_WORD = re.compile(r"\b(?:ABST?|AB|SUR|SURVEY|SVY|LOTS?|LT|BLOCK|BLK|TRACT|TR|SEC|SECTION|ACRES?|AC|UNIT|PHASE|PH|ADDN?|ADDITION|SUBD?|"
                         r"SUBDIVISION|OUTLOT|RR|RY|CO|UND|INT|ESTATES|RANCH(?:ES)?|PT|PART)\b|\d", re.I)
_PAIR = re.compile(r"&|\bAND\b", re.I)
_EDGE = " \t-,;:."


def _doubtful(fragment):
    """Two names joined by & / AND with no land-record word and no number: probably the owners."""
    return bool(_PAIR.search(fragment)) and not _LEGAL_WORD.search(fragment)


def _split(text):
    """(kept, dropped?) for a raw or already cleaned legal description."""
    t = re.sub(r'\s+', ' ', str(text or '')).strip()
    dropped = False
    if t.endswith(NOTE):
        t, dropped = t[:-len(NOTE)].strip(), True
    m = _MARKER.search(t)
    if m:
        dropped = True
        head = t[:m.start()]
        cut = max(head.rfind(','), head.rfind(';')) + 1          # start of the fragment the note sits in
        pre = head[cut:]
        last = None
        for last in _ANCHOR.finditer(pre):
            pass
        t = head[:cut] + (pre[:last.end()] if last else '')
    parts = []
    for frag in re.split(r'([,;])', t):
        if frag in (',', ';'):
            parts.append(frag)
        elif _doubtful(frag):
            dropped = True
            if parts and parts[-1] in (',', ';'):
                parts.pop()
        else:
            parts.append(frag)
    kept = re.sub(r'\s+', ' ', ''.join(parts)).strip(_EDGE)
    return kept, dropped


def has_owner_note(text):
    """True when the text still carries something clean_legal_desc would drop."""
    t = re.sub(r'\s+', ' ', str(text or '')).strip()
    if t.endswith(NOTE):
        t = t[:-len(NOTE)]
    return bool(_MARKER.search(t)) or any(_doubtful(x) for x in re.split(r'[,;]', t))


def clean_legal_desc(text):
    """The legal description without owner or mobile-home notes; NOTE appended when something was left out.
    None for an empty text. Safe to call twice."""
    if text is None or not str(text).strip():
        return None
    kept, dropped = _split(text)
    if not dropped:
        return kept or None
    return f'{kept} {NOTE}' if kept else NOTE


def legal_desc_for_sheet(text):
    """clean_legal_desc in the sheet's title case (the note stays as written)."""
    if text is None or not str(text).strip():
        return None
    kept, dropped = _split(text)
    kept = kept.title().replace(' Of ', ' of ')
    if not dropped:
        return kept or None
    return f'{kept} {NOTE}' if kept else NOTE
