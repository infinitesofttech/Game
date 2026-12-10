from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone

from . import economy
from .models import MissionProgress, Player

# code -> (stat, target, reward coins)
MISSIONS = {
    "play_3": ("matches", 3, 50),
    "win_1": ("wins", 1, 100),
    "cut_3": ("cuts", 3, 80),
    "catch_1": ("catches", 1, 60),
}


def today():
    return timezone.localdate()


def record_match(player, won, cuts, catches, day=None):
    """Add progress for today's missions. Called only for accepted (non-rejected) matches."""
    day = day or today()
    gained = {"matches": 1, "wins": 1 if won else 0, "cuts": cuts, "catches": catches}
    for code, (stat, target, _) in MISSIONS.items():
        if not gained[stat]:
            continue
        mp, _ = MissionProgress.objects.select_for_update().get_or_create(player=player, mission=code, day=day)
        mp.progress = min(target, mp.progress + gained[stat])
        mp.save(update_fields=["progress"])


def todays_missions(player):
    day = today()
    rows = {m.mission: m for m in MissionProgress.objects.filter(player=player, day=day)}
    out = []
    for code, (stat, target, reward) in MISSIONS.items():
        m = rows.get(code)
        out.append({"mission": code, "target": target, "progress": m.progress if m else 0,
                    "reward_coins": reward, "claimed": bool(m and m.claimed),
                    "claimable": bool(m and m.progress >= target and not m.claimed)})
    return out


@transaction.atomic
def claim_mission(player, code):
    if code not in MISSIONS:
        raise economy.EconomyError("not_found")
    day = today()
    try:
        m = MissionProgress.objects.select_for_update().get(player=player, mission=code, day=day)
    except MissionProgress.DoesNotExist:
        raise economy.EconomyError("not_complete")
    _, target, reward = MISSIONS[code]
    if m.claimed:
        raise economy.EconomyError("already_claimed")
    if m.progress < target:
        raise economy.EconomyError("not_complete")
    economy.apply_transaction(player, reward, "mission", f"{code}:{day.isoformat()}")
    m.claimed = True
    m.save(update_fields=["claimed"])
    return reward


def daily_reward_amount(streak):
    return 50 * min(streak, 7)


def daily_status(player):
    day = today()
    claimed = player.last_daily_claim == day
    if claimed:
        streak = player.daily_streak
    elif player.last_daily_claim == day - timedelta(days=1):
        streak = player.daily_streak + 1
    else:
        streak = 1
    return {"claimed_today": claimed, "streak": player.daily_streak if claimed else streak - 1,
            "next_reward": daily_reward_amount(streak) if not claimed else None}


@transaction.atomic
def claim_daily(player):
    p = Player.objects.select_for_update().get(pk=player.pk)
    day = today()
    if p.last_daily_claim == day:
        raise economy.EconomyError("already_claimed")
    streak = p.daily_streak + 1 if p.last_daily_claim == day - timedelta(days=1) else 1
    amount = daily_reward_amount(streak)
    economy.apply_transaction(p, amount, "daily", day.isoformat())
    p.last_daily_claim, p.daily_streak = day, streak
    p.save(update_fields=["last_daily_claim", "daily_streak"])
    return amount, streak
