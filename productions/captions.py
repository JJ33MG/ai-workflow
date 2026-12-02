"""YouTube captions (.srt) from a video's spoken lines (2 Dec: AI search reads captions). Long lines are cut into
pieces of at most two short lines, each shown for its share of the line's time."""
import textwrap

def _ts(t):
    ms = int(round(t * 1000)); h, ms = divmod(ms, 3600_000); m, ms = divmod(ms, 60_000); s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

def pieces(a, b, text, width=42, lines=2):
    rows = textwrap.wrap(" ".join(text.split()), width)
    chunks = [rows[i:i + lines] for i in range(0, len(rows), lines)]
    total = sum(len(" ".join(c)) for c in chunks) or 1
    out, t = [], a
    for c in chunks:
        d = (b - a) * len(" ".join(c)) / total
        out.append((t, t + d, "\n".join(c))); t += d
    return out

def write_srt(subs, path):
    n = 0
    with open(path, "w", encoding="utf-8") as f:
        for a, b, text in subs:
            for s, e, t in pieces(a, b, text):
                n += 1; f.write(f"{n}\n{_ts(s)} --> {_ts(e)}\n{t}\n\n")

def read_srt(path):
    out = []
    for block in open(path, encoding="utf-8").read().strip().split("\n\n"):
        rows = block.split("\n"); a, b = rows[1].split(" --> ")
        sec = lambda x: (lambda h, m, s: int(h) * 3600 + int(m) * 60 + float(s.replace(",", ".")))(*x.split(":"))
        out.append((sec(a), sec(b), " ".join(rows[2:])))
    return out
