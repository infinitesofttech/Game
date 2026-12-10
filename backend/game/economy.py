from django.db import IntegrityError, transaction

from .models import Inventory, Kite, Player, WalletTransaction

SIGNUP_COINS = 500
MIN_MATCH_SECONDS = 15
MAX_OPPONENTS = 12  # the highest Festival level target
XP_PER_LEVEL = 200


class EconomyError(Exception):
    def __init__(self, code, message=""):
        super().__init__(message or code)
        self.code = code


def create_player(user, display_name=""):
    """New player: record + signup coins (via ledger) + starter kite."""
    player = Player.objects.create(user=user, display_name=display_name or user.get_username()[:30])
    apply_transaction(player, SIGNUP_COINS, "signup", "signup")
    starter = Kite.objects.filter(is_starter=True, is_active=True).first()
    if starter:
        Inventory.objects.create(player=player, kite=starter)
        player.equipped_kite = starter
        player.save(update_fields=["equipped_kite"])
    return player


@transaction.atomic
def apply_transaction(player, amount, type_, reference_id):
    """Lock the player row, apply a ledger entry, update the cached balance. Idempotent per (type, reference)."""
    p = Player.objects.select_for_update().get(pk=player.pk)
    if p.coins + amount < 0:
        raise EconomyError("insufficient_coins")
    try:
        with transaction.atomic():
            WalletTransaction.objects.create(
                player=p, amount=amount, type=type_, reference_id=str(reference_id),
                balance_after=p.coins + amount)
    except IntegrityError:
        raise EconomyError("duplicate", "Transaction already applied")
    p.coins += amount
    p.save(update_fields=["coins"])
    player.coins = p.coins
    return p.coins


@transaction.atomic
def purchase_kite(player, kite_code):
    p = Player.objects.select_for_update().get(pk=player.pk)
    try:
        kite = Kite.objects.get(code=kite_code, is_active=True)
    except Kite.DoesNotExist:
        raise EconomyError("not_found")
    if Inventory.objects.filter(player=p, kite=kite).exists():
        raise EconomyError("already_owned")
    if p.level < kite.unlock_level:
        raise EconomyError("level_too_low")
    apply_transaction(p, -kite.price, "purchase", f"kite:{kite.code}")
    Inventory.objects.create(player=p, kite=kite)
    player.coins = p.coins - kite.price
    return kite


def compute_reward(result, cuts, catches, tier):
    """Server-side rewards. The client only reports what happened; it never reports amounts."""
    if result == "win":
        coins = 100 * tier + 50 * cuts + 10 * min(catches, 5)
        xp = 60 + 20 * cuts
    else:
        coins, xp = 20, 15
    score = 100 * cuts + 50 * min(catches, 5) + (100 if result == "win" else 0)
    return coins, xp, score


@transaction.atomic
def complete_match(player, match_id, result, cuts, catches, claimed_duration, now):
    from .models import Match
    try:
        m = Match.objects.select_for_update().get(pk=match_id, player=player)
    except (Match.DoesNotExist, ValueError):
        raise EconomyError("not_found")
    if m.status != Match.STARTED:
        raise EconomyError("already_completed")

    elapsed = int((now - m.started_at).total_seconds())
    m.status = Match.COMPLETED
    m.completed_at = now
    m.duration_seconds = min(claimed_duration, elapsed)  # can't claim a longer match than wall time
    cuts = min(cuts, m.opponents)
    if result == "win" and cuts < m.opponents:
        result = "loss"  # a win requires every opponent cut
    m.result, m.cuts, m.catches = result, cuts, min(catches, 5)

    if m.duration_seconds < MIN_MATCH_SECONDS or elapsed < MIN_MATCH_SECONDS:
        m.status = Match.REJECTED  # implausibly fast: no reward
        m.save()
        return m

    coins, xp, score = compute_reward(m.result, m.cuts, m.catches, m.opponent_tier)
    m.reward_coins, m.reward_xp, m.score = coins, xp, score
    m.save()
    apply_transaction(player, coins, "match_reward", str(m.id))

    p = Player.objects.select_for_update().get(pk=player.pk)
    p.experience += xp
    while p.experience >= XP_PER_LEVEL * p.level:
        p.experience -= XP_PER_LEVEL * p.level
        p.level += 1
    p.season_points += score
    p.save(update_fields=["experience", "level", "season_points"])
    from . import missions
    missions.record_match(p, m.result == "win", m.cuts, m.catches)
    return m
