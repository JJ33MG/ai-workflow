KEYS = None
FILES_ = "C"
def fr(k, t, d): return globals()[k](t, d)
def plan():
    """[(key, film start, duration, voice file, voice in, text)]"""
    o = []; t = 0.
    for f in FILES_:
        J = json.load(open(O_ + f"vo/vo_{f}.json"))["lines"]
        for i, x in enumerate(J): s0 = max(0, x["start"] - .12); nx = J[i + 1]["start"] - .12 if i + 1 < len(J) else x["end"] + .55; o.append((x["key"], t, nx - s0, f, s0, x["text"])); t += nx - s0
    return o, t
if __name__ == "__main__":
    if sys.argv[1] == "ready": [[fr(k, u * d, d) for u in (.1, .5, .9)] for k, _, d, *_ in plan()[0]]; print("still a stand-in:", sorted(standin.MISSING) or "nothing")
    elif sys.argv[1] == "film" and any(not os.path.exists(f"{I_}{n}.jpg") for n in NEED): sys.exit("pictures missing: " + " ".join(n for n in NEED if not os.path.exists(f"{I_}{n}.jpg")))
    else: A.main(sys.modules["__main__"])
