"""Camera of the last Farnsworth shot, shared by landshot.py (picture) and finish.py (labels). UTM 16N metres."""
import numpy as np
W, H, HE, HN = 1080, 1920, 372088.5, 4610392.
def ease(u): u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)
def cam(t, T0, T1):
    u = ease((t - T0) / (T1 - T0) * .9 + .1); alt = 300 * (720 / 300)**u; tilt = np.radians(34 * (1 - u)**1.2); yaw = np.radians(-14 * (1 - u)); c = np.array([HE, HN, 0.]) + [0, -8 * u, 0]
    fwd = np.array([np.sin(yaw) * np.sin(tilt), np.cos(yaw) * np.sin(tilt), -np.cos(tilt)]); right = np.array([np.cos(yaw), -np.sin(yaw), 0]); up = np.cross(right, fwd); return c - fwd * alt, right, up, fwd, H / 2 / np.tan(np.radians(48 / 2))
def pj(p, t, T0, T1): c, r, u, f, F = cam(t, T0, T1); d = np.asarray(p, float) - c; z = d @ f; return np.array([W / 2 + d @ r * F / z, H / 2 - d @ u * F / z])
