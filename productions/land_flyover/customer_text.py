"""What a customer may read on a sheet or in a film. Internal wording (our render host, a server that did not answer,
"not fetched") never leaves the house: make_sheet.py refuses a sheet that carries it."""
import re

WILDFIRE = 'Not included in this sheet; see wildfirerisk.org'
UNAVAILABLE = 'Not available on the day this sheet was made'
INTERNAL = re.compile(r'render host|not reachable|unreachable|did not answer|not fetched|not looked up|geoplatform\.gov|timed? ?out|\bHTTP \d|\bproxy\b|\bTODO\b|Traceback', re.I)


def internal_words(text):
    """The internal words in a customer's text ([] = clean)."""
    return [m.group(0) for m in INTERNAL.finditer(str(text or ''))]
