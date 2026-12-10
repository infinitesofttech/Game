"""Headless port of KiteController.cs (same equations/constants) to sanity-check flight tuning without Unity.
Run: python tools/physics_sim.py"""
import math
import numpy as np

UP = np.array([0.0, 1.0, 0.0])


def rot(v, axis, deg):
    a = math.radians(deg); axis = axis / np.linalg.norm(axis)
    return v * math.cos(a) + np.cross(axis, v) * math.sin(a) + axis * np.dot(axis, v) * (1 - math.cos(a))


def norm(v):
    return v / np.linalg.norm(v)


class Cfg:
    mass = 0.15; area = 0.3; rho = 1.2; cn = 1.1; cd = 0.25
    aoa = 30.0; min_aoa = 8.0; max_yaw = 45.0; max_pitch = 22.0; turn = 4.0
    camber = 0.5; thrust = 1.5; min_len = 5.0; max_len = 150.0; reel = 12.0; k = 60.0; c = 4.0; break_t = 40.0


def wind(t, p, base=6.0, shear=0.004, gust=2.5, freq=0.25):
    g = math.sin(t * freq * 6.28) * gust * 0.5 + math.sin(t * freq * 2.1 + p[0]) * gust * 0.3
    s = max(0.0, base * (1 + shear * max(0, p[1])) + g)
    return np.array([0.0, 0.0, s])


class Kite:
    def __init__(self, anchor, pos, cfg=Cfg):
        self.cfg = cfg; self.anchor = np.array(anchor, float); self.p = np.array(pos, float)
        self.v = np.zeros(3); self.n = np.array([0, 0, -1.0]); self.steer = np.zeros(2); self.sm = np.zeros(2)
        self.len = min(cfg.max_len, np.linalg.norm(self.p - self.anchor) + 5); self.tension = 0.0
        self.reel_in = 0.0; self.loose = False

    def step(self, t, dt=0.02):
        c = self.cfg
        self.sm += (np.clip(self.steer, -1, 1) - self.sm) * (1 - math.exp(-8 * dt))
        wv = wind(t, self.p); wsp = np.linalg.norm(wv)
        rel = wv - self.v; sp = np.linalg.norm(rel)
        if sp > 0.2:
            wd = rel / sp; flat = np.array([wd[0], 0, wd[2]])
            flat = norm(flat) if np.linalg.norm(flat) > 1e-4 else np.array([0, 0, 1.0])
            n0 = -wd; axis = np.cross(UP, n0)
            axis = norm(axis) if np.linalg.norm(axis) > 1e-4 else np.cross(UP, flat)
            aoa = max(c.min_aoa, c.aoa + self.sm[1] * c.max_pitch)
            n = rot(n0, axis, aoa); n = rot(n, UP, self.sm[0] * c.max_yaw)
            tgt = norm(n); k = 1 - math.exp(-c.turn * dt)
            self.n = norm(self.n + (tgt - self.n) * k)
            qa = 0.5 * c.rho * c.area
            self.right = np.cross(UP, flat)
            f = self.n * (np.dot(rel, self.n) * sp * qa * c.cn) + rel * (sp * qa * c.cd)
            # camber lift: perpendicular to the flow, towards 'up', peaks at 45 deg angle of attack
            ld = UP - np.dot(UP, wd) * wd
            if np.linalg.norm(ld) > 1e-4:
                ca = abs(np.dot(wd, self.n)); sa = math.sqrt(max(0.0, 1 - ca * ca))
                f = f + norm(ld) * (qa * c.camber * sp * sp * 2 * ca * sa)
        else:
            f = np.zeros(3)
        if sp > 0.2:  # dart sideways when steering (arcade: bridle pull / string flick)
            f = f + self.right * (self.sm[0] * c.thrust * 0.5 * c.rho * c.area * wsp * wsp)
        f = f + np.array([0, -9.81 * c.mass, 0])
        self.tension = 0.0
        if not self.loose:
            self.len = float(np.clip(self.len - self.reel_in * c.reel * dt, c.min_len, c.max_len))
            d = self.p - self.anchor; dist = np.linalg.norm(d)
            if dist > self.len:
                dirv = d / dist; radial = np.dot(self.v, dirv)
                self.tension = max(0.0, c.k * (dist - self.len) + c.c * max(0, radial))
                f = f - dirv * self.tension
        self.v = (self.v + f / c.mass * dt) * (1 - 0.05 * dt)
        spd = np.linalg.norm(self.v)
        if spd > 30: self.v *= 30 / spd  # matches rb.maxLinearVelocity in KiteController
        self.p = self.p + self.v * dt
        if self.p[1] < 0: self.p[1] = 0; self.v[:] = 0


def run(label, steer=(0, 0), reel=0.0, secs=30, start=(0, 25, 30)):
    k = Kite((0, 1.7, 0), start); k.steer = np.array(steer, float); k.reel_in = reel
    t = 0.0; log = []
    while t < secs:
        k.step(t); t += 0.02
        if int(t / 0.02) % 250 == 0: log.append((t, *k.p, k.tension, k.len))
    print(f"\n== {label}")
    for r in log[:: max(1, len(log) // 6)]:
        print("t=%5.1f pos=(%6.1f,%6.1f,%6.1f) tension=%5.1fN len=%5.1f" % r)
    return k


if __name__ == "__main__":
    k = run("neutral hold", secs=40)
    assert k.p[1] > 8 and np.isfinite(k.p).all(), "kite should stay airborne"
    k = run("steer right", steer=(1, 0), secs=15); print("x drift:", round(k.p[0], 1))
    assert k.p[0] > 2, "steer right should move +x"
    k = run("steer left", steer=(-1, 0), secs=15); assert k.p[0] < -2
    k = run("pull up (aoa+)", steer=(0, 1), secs=15)
    k = run("reel in", reel=1.0, secs=15)
    print("OK")
