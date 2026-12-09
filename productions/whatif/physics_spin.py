"""What If 5: the solid Earth stops spinning for one second, then spins again. Everything not fixed to it (people, air,
oceans) keeps its old velocity, so for that second it moves east over the stopped ground at the old ground speed.
Every number two ways:
- ground speed at the equator: 2*pi*R_eq / sidereal day, and omega * R_eq with the IERS/WGS84 rotation rate;
- ground speed at a city: v_eq * cos(latitude) on a sphere, and the distance from the axis on the WGS84 ellipsoid
  (N(phi) cos(phi)) times omega;
- speed of sound in air at 20 C: sqrt(gamma R T / M) with NIST's gas constant, and the textbook 331.3 sqrt(1 + T/273.15);
  the latitude below which the wind is supersonic: acos(c / v_eq);
- rotational energy 1/2 I omega^2: with NASA's I = 0.3308 M R^2, and with I integrated from the PREM density (see
  physics_tunnel.py); compared with the Sun's output (IAU 2015 nominal luminosity 3.828e26 W);
- the lag: a 1-second stop leaves the Earth's rotation angle 1 s behind atomic time = one leap second (IERS: 27 leap
  seconds added since 1972).
Values: NASA Earth fact sheet (equatorial radius 6,378.137 km, sidereal rotation 23.9345 h, mass), WGS84 (a, f, omega),
NIST (R), IAU 2015 B3 (solar luminosity), NOAA (fastest tornado winds measured, ~484 km/h, Bridge Creek-Moore 1999)."""
import math
R_EQ = 6378137.0; F_WGS = 1 / 298.257223563; OMEGA = 7.2921150e-5; T_SID = 23.9345 * 3600
ME = 5.9722e24; R = 6.371e6; I_NASA = 0.3308 * ME * R ** 2
L_SUN = 3.828e26
CITIES = [("Equator", 0.0), ("Singapore", 1.35), ("Miami", 25.76), ("New York", 40.71), ("Paris", 48.86), ("Oslo", 59.91), ("North Pole", 90.0)]
TORNADO = 484 / 3.6  # m/s, 301 mph

def v_eq(): return 2 * math.pi * R_EQ / T_SID
def v_eq2(): return OMEGA * R_EQ
def v_lat(lat): return v_eq() * math.cos(math.radians(lat))
def v_lat2(lat):
    p = math.radians(lat); e2 = F_WGS * (2 - F_WGS); n = R_EQ / math.sqrt(1 - e2 * math.sin(p) ** 2)
    return OMEGA * n * math.cos(p)
def c_sound(T=293.15): return math.sqrt(1.4 * 8.314462618 * T / 0.0289647)
def c_sound2(T=293.15): return 331.3 * math.sqrt(1 + (T - 273.15) / 273.15)
def supersonic_lat(): return math.degrees(math.acos(c_sound() / v_eq()))
def energy(I=I_NASA): return 0.5 * I * (2 * math.pi / T_SID) ** 2

if __name__ == "__main__":
    print(f"equator: {v_eq():.2f} m/s = {v_eq() * 3.6:,.0f} km/h (omega*R: {v_eq2():.2f} m/s)")
    for name, lat in CITIES:
        print(f"  {name:11s} {lat:6.2f}: {v_lat(lat) * 3.6:7,.0f} km/h  (WGS84 ellipsoid {v_lat2(lat) * 3.6:7,.0f})  "
              f"moves {v_lat(lat):5.0f} m in the second")
    print(f"sound 20 C: {c_sound():.1f} m/s ({c_sound2():.1f}) = {c_sound() * 3.6:,.0f} km/h; equator wind Mach {v_eq() / c_sound():.2f}; "
          f"supersonic below {supersonic_lat():.1f} deg")
    print(f"vs fastest tornado wind: {v_eq() / TORNADO:.2f}x; vs airliner 900 km/h {v_eq() * 3.6 / 900:.2f}x")
    print(f"465 m = {v_eq() / 105:.2f} football pitches (105 m)")
    from physics_tunnel import I_PREM
    e1, e2 = energy(), energy(I_PREM)
    print(f"rotational energy {e1:.3e} J (PREM I: {e2:.3e}); = {e1 / L_SUN:.0f} s = {e1 / L_SUN / 60:.1f} min of the Sun's output")
    print(f"ocean water at {v_eq():.0f} m/s: energy per kg {0.5 * v_eq() ** 2 / 1e3:.0f} kJ/kg")
