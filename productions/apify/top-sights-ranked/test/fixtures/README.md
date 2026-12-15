These fixtures are hand-written in the exact response formats of the real services (MediaWiki action API with
`formatversion=2`, including a `continue` round for pageviews, and the Wikidata Query Service SPARQL JSON). They are
not recordings: the build sandbox could not reach Wikimedia. Coordinates are real Lisbon places; page ids, Wikidata
item ids (Q9001xx) and view counts are made up. The Wikidata classes (Q23413 castle, Q2977 cathedral, ...) are real.

`lisbon-case-*.json` reproduce the first real run (15 Dec 2026, Lisbon, onlySights): the most viewed articles near
the centre were historical states and a regime. Titles and view counts are those of the real run; P31 values are plausible, not copied from Wikidata; the item
ids (Q91000x) are made up, and the `class` rows are the mapped classes each item reaches through P31/P279*, in the
shape of the Actor's hierarchy query.
