import uuid
from django.conf import settings
from django.db import models


class Kite(models.Model):
    code = models.SlugField(unique=True)
    name = models.CharField(max_length=60)
    rarity = models.CharField(max_length=20, default="common")
    price = models.PositiveIntegerField(default=0)
    unlock_level = models.PositiveIntegerField(default=1)
    stats = models.JSONField(default=dict, blank=True)  # mirrors Unity KiteConfig values
    is_starter = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Player(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="player")
    display_name = models.CharField(max_length=30, blank=True)
    level = models.PositiveIntegerField(default=1)
    experience = models.PositiveIntegerField(default=0)
    coins = models.BigIntegerField(default=0)  # cached balance; WalletTransaction is the source of truth
    season_points = models.PositiveIntegerField(default=0, db_index=True)
    last_daily_claim = models.DateField(null=True, blank=True)
    daily_streak = models.PositiveIntegerField(default=0)
    equipped_kite = models.ForeignKey(Kite, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.display_name or self.user.get_username()


class Inventory(models.Model):
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="inventory")
    kite = models.ForeignKey(Kite, on_delete=models.CASCADE)
    acquired_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["player", "kite"], name="uniq_player_kite")]


class WalletTransaction(models.Model):
    """Append-only ledger. (player, type, reference_id) is unique so a reward/purchase can never apply twice."""
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="transactions")
    amount = models.BigIntegerField()  # + credit, - debit
    type = models.CharField(max_length=30)  # signup | match_reward | purchase
    reference_id = models.CharField(max_length=64)
    balance_after = models.BigIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["player", "type", "reference_id"], name="uniq_txn_ref")]


class Match(models.Model):
    STARTED, COMPLETED, REJECTED = "started", "completed", "rejected"
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="matches")
    mode = models.CharField(max_length=20, default="battle")
    opponents = models.PositiveSmallIntegerField(default=1)
    opponent_tier = models.PositiveSmallIntegerField(default=1)
    status = models.CharField(max_length=10, default=STARTED)
    result = models.CharField(max_length=10, blank=True)
    cuts = models.PositiveSmallIntegerField(default=0)
    catches = models.PositiveSmallIntegerField(default=0)
    duration_seconds = models.PositiveIntegerField(default=0)
    score = models.PositiveIntegerField(default=0)
    reward_coins = models.PositiveIntegerField(default=0)
    reward_xp = models.PositiveIntegerField(default=0)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)


class MissionProgress(models.Model):
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="missions")
    mission = models.CharField(max_length=30)
    day = models.DateField()
    progress = models.PositiveIntegerField(default=0)
    claimed = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["player", "mission", "day"], name="uniq_mission_day")]


class Room(models.Model):
    """One online battle (see rooms.py)."""
    WAITING, PLAYING, FINISHED = "waiting", "playing", "finished"
    code = models.CharField(max_length=6, unique=True)
    host = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="+")
    public = models.BooleanField(default=False)  # True = anyone using Quick match may join
    status = models.CharField(max_length=10, default=WAITING)
    env = models.PositiveSmallIntegerField(default=0)  # which city, the same for everyone
    winner_slot = models.PositiveSmallIntegerField(null=True, blank=True)
    reward = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    full_since = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)


class Seat(models.Model):
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name="seats")
    player = models.ForeignKey(Player, on_delete=models.CASCADE, related_name="+")
    slot = models.PositiveSmallIntegerField()
    name = models.CharField(max_length=30)
    design = models.PositiveSmallIntegerField(default=0)
    line = models.PositiveSmallIntegerField(default=0)
    alive = models.BooleanField(default=True)
    cut_by = models.PositiveSmallIntegerField(null=True, blank=True)
    state = models.JSONField(default=dict, blank=True)
    seen = models.DateTimeField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["room", "slot"], name="uniq_room_slot"),
                       models.UniqueConstraint(fields=["room", "player"], name="uniq_room_player")]
