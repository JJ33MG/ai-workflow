"""What If 66 in the new style: every ant on Earth merged into one giant ant. Ants: physics_ant_giant.py (sources there: Schultheiss and
others 2022, PNAS; Reinhardt and others 2009; Nguyen, Lilly & Castro 2014). New here, every number two ways:
- BRIDGE  Golden Gate Bridge: main span 4,200 ft = 1,280 m, towers 746 ft = 227 m above the water (goldengate.org).
- LOAD    a body x times longer weighs x^3 and stands on x^2 of leg: every joint carries x times the load per area (Galileo's square-cube law).
          x from the cube root of the weights, and from the shape filled with that volume.
- NECK    the neck joint of a field ant fails at 3,400-5,000 times the ant's own weight (Nguyen and others 2014).
          Second look: suppose a leg joint were as strong as that neck; one of six legs carries 1/6 of the body: still 6-7 times too much.
- GIANT   all people in one body of the same build. a) 390 million tonnes (Greenspoon and others 2023) / 62 kg for a mean adult (Walpole
          and others 2012) at 1.65 m (NCD-RisC 2016: men 171, women 159 cm). b) humans = five times the ants (Schultheiss: ants are 20% of
          human biomass), and a build with the world's mean BMI of 24.3 (NCD-RisC, Lancet 2016: 24.2 and 24.4).
- DOG     the ant's back beside that giant, shrunk to a person of 1.65 m. A beagle stands up to 13 or 13-15 inches (33-38 cm).
Assumption: the ant's back at 1/3 of its length (our estimate from photos; 0.30 gives 485 m, 0.45 gives 727 m)."""
import physics_ant_giant as P
a, b = P.check(); SPAN, TOWER, MAN = 4200 * .3048, 746 * .3048, 1.65; L, BACK, PER, MT = a["length_m"], a["height_m"], a["per_person_m"], a["alive_mt"]; LOAD = (a["longer"], b["longer"])
def giant(): return (390e9 / 62) ** (1 / 3) * MAN, (a["alive_mt"] * 1e9 / .20 / (24.3 * MAN ** 2)) ** (1 / 3) * MAN
GIANT = sum(giant()) / 2; DOG = tuple(BACK / g * MAN * 100 for g in giant()); LEG = tuple(x / 6 / n for x in LOAD for n in (3400, 5000))
def check():
    g = giant(); assert abs(g[0] / g[1] - 1) < .03 and 2900 < min(g) and max(g) < 3150 and L > 1.2 * SPAN and .30 * L > 2 * TOWER and BACK > 2.3 * TOWER
    assert all(195e3 < x < 205e3 for x in LOAD) and min(LEG) > 6 and 25 < min(DOG) and max(DOG) < 33 and 2.4 <= round(PER, 1) <= 2.5
if __name__ == "__main__": print("ant", L, "m, back", BACK, "span", SPAN, "tower", TOWER, "back/tower", BACK / TOWER, "\nload", LOAD, "x; a leg as strong as the neck is overloaded", LEG, "\ngiant", giant(), "ant beside a person, cm", DOG, "\nper person", PER, "Mt", MT, a["of_humans_pct"]); check(); print("ok")
