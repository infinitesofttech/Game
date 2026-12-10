"""Headless port of StringCombat + KiteAI to check an AI actually engages and cuts. Run: python tools/combat_sim.py"""
import math, random
import numpy as np
import physics_sim as ps


def seg_closest(p1, q1, p2, q2):
    d1, d2, r = q1 - p1, q2 - p2, p1 - p2
    a, e, f = d1 @ d1, d2 @ d2, d2 @ r
    c = d1 @ r; b = d1 @ d2; den = a * e - b * b
    s = np.clip((b * f - c * e) / den, 0, 1) if den > 1e-6 else 0.0
    t = (b * s + f) / e
    if t < 0: t = 0; s = np.clip(-c / a, 0, 1)
    elif t > 1: t = 1; s = np.clip((b - c) / a, 0, 1)
    return s, t, np.linalg.norm(p1 + d1 * s - (p2 + d2 * t))


class Pilot:
    def __init__(self, anchor, pos):
        self.k = ps.Kite(anchor, pos); self.health = 100.0; self.sharp = 1.0

    @property
    def alive(self): return not self.k.loose


def ai_control(me, tgt, t, saw_amp=6.0, saw_speed=1.5, along=0.6, overshoot=8.0, retreat_hp=0.25, noise=np.zeros(3), min_alt=20, reaction=2.0, st={}):
    k = me.k
    retreat = me.health / 100 < retreat_hp
    if retreat:
        aim = k.anchor + ps.norm(k.p - k.anchor) * 40 + np.array([0, 60, 0])
    else:
        on = tgt.k.anchor + (tgt.k.p - tgt.k.anchor) * along
        side = tgt.k.anchor - k.anchor; side[1] = 0
        side = ps.norm(side) if np.linalg.norm(side) > 1e-3 else np.array([1.0, 0, 0])
        aim = on + side * overshoot + np.array([1, 0, 0]) * math.sin(t * saw_speed) * saw_amp + noise  # aim past the enemy string
    aim[1] = max(aim[1], min_alt)
    to = aim - k.p; dist = max(np.linalg.norm(to), 0.01)
    des = np.array([np.clip(to[0] / min(dist, 25), -1, 1), np.clip(to[1] / min(dist, 25), -1, 1)])
    st["s"] = st.get("s", np.zeros(2)) + (des - st.get("s", np.zeros(2))) * (1 - math.exp(-reaction * 0.02))
    k.steer = st["s"]
    want = np.linalg.norm(aim - k.anchor) + 4.0  # string just long enough to reach the aim point
    k.reel_in = 0.5 if retreat else (-1.0 if k.len < want else (0.5 if k.len > want + 8 else 0.0))


def fight(seed, player_steer=(0, 0), secs=60, damage_scale=6.0, contact=1.5):
    random.seed(seed)
    P = Pilot((0, 1.7, 0), (0, 25, 30)); A = Pilot((26, 1.7, 0), (26, 25, 30))
    P.k.steer = np.array(player_steer, float)
    t = 0.0; first = None; contact_time = 0.0
    nz = np.zeros(3); nt = 0; st = {}
    while t < secs and P.alive and A.alive:
        nt -= 0.02
        if nt <= 0: nz = np.array([random.uniform(-1, 1) for _ in range(3)]) * 8; nt = random.uniform(1, 2.5)
        ai_control(A, P, t, noise=nz, st=st)
        P.k.step(t); A.k.step(t); t += 0.02
        s, u, dist = seg_closest(P.k.anchor, P.k.p, A.k.anchor, A.k.p)
        if dist < contact:
            first = first or t; contact_time += 0.02
            va, vb = P.k.v * s, A.k.v * u; slide = np.linalg.norm(va - vb)
            pp = P.sharp * (0.3 + P.k.tension / 40); pa = A.sharp * (0.3 + A.k.tension / 40)
            base = (0.5 + slide) * damage_scale * 0.02
            A.health -= pp * base; P.health -= pa * base
            if A.health <= 0: A.k.loose = True
            if P.health <= 0: P.k.loose = True
        for x in (P, A):
            if x.k.tension > 40: x.health -= 8 * (x.k.tension / 40 - 1) * 0.02
            if x.health <= 0: x.k.loose = True
    winner = "player" if not P.k.loose and A.k.loose else "ai" if not A.k.loose and P.k.loose else "none"
    return winner, round(t, 1), first and round(first, 1), round(contact_time, 1), round(P.health), round(A.health)


if __name__ == "__main__":
    for seed in range(4):
        print("idle player vs AI seed", seed, fight(seed))
    print("active player (steers toward AI) :")
    for seed in range(2):
        print(seed, fight(seed, player_steer=(0.6, 0.2)))
