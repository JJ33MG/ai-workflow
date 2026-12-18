"""What If 36: counting to one billion out loud. Every number two ways.

Words: American English, no "and", every number said in full ("three hundred forty-seven million, eight hundred twelve
thousand, six hundred fifty-nine"; "one hundred", not "a hundred"). Syllables per word: hand table, checked word by word
against the CMU Pronouncing Dictionary (Carnegie Mellon University, cmudict 0.7b: one vowel = one syllable; "eleven" 3,
"seven" 2, "seventeen"/"seventy" 3, "hundred"/"thousand"/"million"/"billion" 2, the -teens and -ties 2, the rest 1).
Speaking rate: 6.19 syllables per second, English read aloud (Pellegrino, Coupe & Marsico 2011, "A cross-language
perspective on speech information rate", Language 87(3):539-558, Table 1). No breaks between numbers (so every time is a
minimum). Sleep: 8 hours a night (CDC: adults need 7 or more), so 16 hours of counting a day. A full-time job: 40 hours a
week, 2,087 hours a year (U.S. OPM work year). Life: world life expectancy at birth 73.3 years (UN DESA, World Population
Prospects 2024). A year = 365.25 days.

Method 1: say every number from 1 to 1,000,000,000, one by one (numpy, in blocks of ten million), and add up the
syllables of its words. Method 2: the group formula: a number below a billion is three groups of three digits
(millions, thousands, ones), each group 0-999 appears equally often, so the total is 10^6 x (sum over one group) per
group plus the words "million" and "thousand" each time their group is not zero; no loop over a billion numbers.
The two must agree to the syllable. A third, rough check: the average of 200,000 random numbers.
"""
import math, random

RATE = 6.19                    # syllables per second (Pellegrino et al. 2011)
SLEEP_H = 8.0                  # hours of sleep a night (CDC: 7 or more)
WORK_H_YEAR = 2087.0           # a full-time work year (OPM)
LIFE = 73.3                    # years, world life expectancy at birth 2024 (UN WPP 2024)
YEAR_S = 365.25 * 86400
N = 10 ** 9

ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
        "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
SYL = {"one": 1, "two": 1, "three": 1, "four": 1, "five": 1, "six": 1, "seven": 2, "eight": 1, "nine": 1, "ten": 1,
       "eleven": 3, "twelve": 1, "thirteen": 2, "fourteen": 2, "fifteen": 2, "sixteen": 2, "seventeen": 3, "eighteen": 2,
       "nineteen": 2, "twenty": 2, "thirty": 2, "forty": 2, "fifty": 2, "sixty": 2, "seventy": 3, "eighty": 2, "ninety": 2,
       "hundred": 2, "thousand": 2, "million": 2, "billion": 2}

def words3(n):
    """0..999 in words (0 -> empty)."""
    out = []
    if n >= 100: out += [ONES[n // 100], "hundred"]; n %= 100
    if n >= 20: out.append(TENS[n // 10] + ("-" + ONES[n % 10] if n % 10 else "")); n = 0
    if n: out.append(ONES[n])
    return " ".join(out)

def words(n):
    if n == N: return "one billion"
    parts = []
    for v, name in ((n // 10 ** 6, "million"), (n // 1000 % 1000, "thousand"), (n % 1000, "")):
        if v: parts.append((words3(v) + " " + name).strip())
    return " ".join(parts)

def syllables(text): return sum(SYL[w] for w in text.replace("-", " ").split())

G3 = [syllables(words3(i)) for i in range(1000)]          # one group, 0..999
def syl(n):                                              # syllables of n by the group table
    if n == N: return 3
    a, b, c = n // 10 ** 6, n // 1000 % 1000, n % 1000
    return G3[a] + 2 * (a > 0) + G3[b] + 2 * (b > 0) + G3[c]

def total_brute(upto=N, block=10 ** 7):
    """Method 1: every number from 1 to `upto`, one by one."""
    import numpy as np
    g, gp = np.array(G3, dtype=np.int64), np.array([G3[i] + 2 * (i > 0) for i in range(1000)], dtype=np.int64)
    tot = 0
    for s in range(1, min(upto, N - 1) + 1, block):
        n = np.arange(s, min(s + block, min(upto, N - 1) + 1), dtype=np.int64)
        tot += int((gp[n // 10 ** 6] + gp[n // 1000 % 1000] + g[n % 1000]).sum())
    return tot + (3 if upto >= N else 0)

def total_formula(upto=N):
    """Method 2: the group formula, for upto = 10^k (k <= 9)."""
    k = round(math.log10(upto)); assert 10 ** k == upto
    S3 = sum(G3); Sp = S3 + 2 * 999                       # one group, with "thousand"/"million" when it is not zero
    if k <= 3: return sum(G3[1:upto]) + syllables(words(upto))
    if k <= 6:                                            # 1..10^k - 1: thousands group 0..10^(k-3)-1, ones 0..999
        m = 10 ** (k - 3)
        tot = 1000 * (sum(G3[:m]) + 2 * (m - 1)) + m * S3
        return tot + syllables(words(upto))
    m = 10 ** (k - 6)                                     # millions group 0..m-1, thousands and ones 0..999
    tot = 10 ** 6 * (sum(G3[:m]) + 2 * (m - 1)) + m * 1000 * Sp + m * 1000 * S3
    return tot + syllables(words(upto))

def secs(syll): return syll / RATE
def years(s): return s / YEAR_S
def reach_in(seconds, block=10 ** 7):
    """How far you get in `seconds` of non-stop counting (method 1, number by number)."""
    import numpy as np
    g, gp = np.array(G3, dtype=np.int64), np.array([G3[i] + 2 * (i > 0) for i in range(1000)], dtype=np.int64)
    budget = seconds * RATE; tot = 0
    for s in range(1, N, block):
        n = np.arange(s, min(s + block, N), dtype=np.int64)
        c = np.cumsum(gp[n // 10 ** 6] + gp[n // 1000 % 1000] + g[n % 1000]) + tot
        if c[-1] > budget: return int(n[np.searchsorted(c, budget, side="right") - 1])
        tot = int(c[-1])
    return N
def reach_formula(seconds):
    """Method 2 for the reach, no loop over the numbers: whole blocks of a million from the group formula (block a holds
    10^6 x (group a + "million") + 1,000 x (all thousands groups) + 1,000 x (all ones groups) syllables), then the last
    block at its own average."""
    budget = seconds * RATE; S3 = sum(G3); Sp = S3 + 2 * 999
    done = 0
    for a in range(1000):
        blk = 10 ** 6 * (G3[a] + 2 * (a > 0)) + 1000 * Sp + 1000 * S3
        if done + blk > budget: return a * 10 ** 6 + (budget - done) / (blk / 10 ** 6)
        done += blk
    return N

if __name__ == "__main__":
    for n in (7, 11, 77, 100, 777, 1000, 77_777, 1_000_000, 777_777_777, 999_999_999, N):
        print(f"{n:>13,}: {words(n)!r} = {syllables(words(n))} | {syl(n)} syllables")
    assert all(syllables(words(n)) == syl(n) for n in random.Random(1).sample(range(1, N), 100_000))
    print("word-by-word count = group table on 100,000 random numbers: ok")
    longest = max(range(1000), key=lambda i: G3[i])
    print(f"longest group {longest} '{words3(longest)}' {G3[longest]}; longest number below a billion:",
          max((777_777_777, 777_777_773, 777_777_711), key=syl), syl(777_777_777))
    rows = []
    for k in (2, 3, 6, 9):
        a, b = total_formula(10 ** k), total_brute(10 ** k)
        s = secs(a); rows.append((k, a, s))
        print(f"1..10^{k}: {b:,} (one by one) | {a:,} (formula) syllables -> {s:,.0f} s = {s / 60:,.1f} min = {s / 3600:,.1f} h"
              f" = {s / 86400:,.2f} days = {years(s):,.2f} years; average {a / 10 ** k:.2f} syllables per number")
        assert a == b
    rnd = random.Random(36); smp = [syl(rnd.randrange(1, N)) for _ in range(200_000)]
    est = sum(smp) / len(smp) * N
    T = total_formula(N); S = secs(T)
    print(f"rough check: 200,000 random numbers average {sum(smp) / len(smp):.3f} -> {est:,.0f} ({est / T - 1:+.3%})")
    print(f"billion / million time: {T / total_formula(10 ** 6):,.0f}x (numbers x1,000)")
    print(f"non-stop: {S:,.0f} s = {S / 3600:,.0f} h = {S / 86400:,.0f} days = {years(S):.1f} years | "
          f"{T:,} / {RATE} / 31,557,600 = {T / RATE / 31_557_600:.1f} years")
    awake = 24 - SLEEP_H
    print(f"{awake:.0f} h a day (8 h sleep): {S / 3600 / awake / 365.25:.1f} years | {years(S) * 24 / awake:.1f} years")
    job = S / 3600 / WORK_H_YEAR
    print(f"full-time job ({WORK_H_YEAR:,.0f} h a year): {job:.0f} years | {S / 3600 / (40 * 365.25 / 7):.0f} years;"
          f" start in {2026 - job:.0f} to finish in 2026")
    print(f"a {LIFE} year life, non-stop from birth: {years(S) / LIFE:.2f} lives | {S / (LIFE * YEAR_S):.2f}")
    for label, sec in (("a whole life non-stop", LIFE * YEAR_S), ("a whole life, 16 h a day", LIFE * YEAR_S * awake / 24),
                       ("a 45-year career, full time", 45 * WORK_H_YEAR * 3600)):
        r1, r2 = reach_in(sec), reach_formula(sec)
        print(f"{label}: reach {r1:,} (one by one) | {r2:,.0f} (group formula) = {r1 / N:.1%} of a billion")
    print(f"last number 'one billion' {syl(N)} syllables = {secs(syl(N)):.2f} s; 999,999,999 = {syl(999_999_999)} syllables"
          f" = {secs(syl(999_999_999)):.2f} s; 777,777,777 = {syl(777_777_777)} = {secs(syl(777_777_777)):.2f} s")
    print(f"sensitivity: at 5 syllables/s non-stop {T / 5 / YEAR_S:.0f} years; British 'and' adds 1 per group with tens/ones"
          f" after a hundred")
