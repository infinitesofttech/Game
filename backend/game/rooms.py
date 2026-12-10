"""Online rooms: up to 4 players, one kite each. Phones poll `sync` several times a second.

Each phone decides only its own fate (it reports when its kite is cut); the server decides who won.
That trusts the client, so the win reward is small and limited per day.
"""
import secrets
from datetime import timedelta

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from . import economy
from .models import Player, Room, Seat, WalletTransaction

SEATS = 4
STALE = timedelta(seconds=8)      # silent this long = gone
AUTO_START = timedelta(seconds=6)  # quick match: begin this long after a second player arrives
ROOM_LIFE = timedelta(hours=1)
WIN_COINS = 50
WIN_POINTS = 100
REWARDED_WINS_PER_DAY = 10
MIN_REWARD_SECONDS = 15
LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O or 1/I to confuse


def err(code, http=400):
    return Response({"error": code}, status=http)


def small_int(value, top):
    try:
        return max(0, min(int(value), top))
    except (TypeError, ValueError, OverflowError):
        return 0


def clean_state(raw):
    """Only the few numbers the others need, each forced into range."""
    if not isinstance(raw, dict):
        return {}
    out = {}
    for key, low, high in (("x", 0, 1), ("y", 0, 1), ("h", -7, 7), ("hp", 0, 1)):
        v = raw.get(key)
        if isinstance(v, (int, float)) and low <= v <= high:
            out[key] = round(float(v), 4)
    if raw.get("m") in ("pull", "release", "idle"):
        out["m"] = raw["m"]
    return out


def seat_for(room, player, data):
    seat = room.seats.filter(player=player).first()
    if seat:
        seat.seen = timezone.now()
    else:
        taken = set(room.seats.values_list("slot", flat=True))
        free = [i for i in range(SEATS) if i not in taken]
        if not free or room.status != Room.WAITING:
            return None
        seat = Seat(room=room, player=player, slot=free[0], seen=timezone.now())
    seat.name = (player.display_name or "Player")[:30]
    seat.design = small_int(data.get("design"), 23)
    seat.line = small_int(data.get("line"), 2)
    seat.save()
    return seat


def tidy(room, now):
    """Drop silent players, start a quick match, and end the round when one kite is left."""
    silent = room.seats.filter(seen__lt=now - STALE)
    if room.status == Room.WAITING:
        silent.delete()
        count = room.seats.count()
        if not room.public or count < 2:
            if room.full_since:
                room.full_since = None
                room.save(update_fields=["full_since"])
        elif not room.full_since:
            room.full_since = now
            room.save(update_fields=["full_since"])
        elif count == SEATS or now - room.full_since >= AUTO_START:
            begin(room, now)
    elif room.status == Room.PLAYING:
        silent.update(alive=False)
        alive = list(room.seats.filter(alive=True))
        if len(alive) <= 1:
            finish(room, alive[0] if alive else None, now)


def begin(room, now):
    room.status, room.started_at = Room.PLAYING, now
    room.save(update_fields=["status", "started_at"])


def finish(room, winner, now):
    room.status = Room.FINISHED
    room.winner_slot = winner.slot if winner else None
    if winner and now - room.started_at >= timedelta(seconds=MIN_REWARD_SECONDS):
        today = WalletTransaction.objects.filter(player=winner.player, type="room_win", created_at__date=now.date()).count()
        if today < REWARDED_WINS_PER_DAY:
            economy.apply_transaction(winner.player, WIN_COINS, "room_win", f"room:{room.pk}")
            Player.objects.filter(pk=winner.player_id).update(season_points=F("season_points") + WIN_POINTS)
            room.reward = WIN_COINS
    room.save(update_fields=["status", "winner_slot", "reward"])


def view_of(room, seat):
    return {
        "code": room.code, "status": room.status, "public": room.public, "env": room.env,
        "you": seat.slot, "host": room.host_id == seat.player_id, "winner": room.winner_slot,
        "reward": room.reward if room.winner_slot == seat.slot else 0,
        "seats": [{"slot": s.slot, "name": s.name, "design": s.design, "line": s.line,
                   "alive": s.alive, "state": s.state, "by": s.cut_by}
                  for s in room.seats.order_by("slot")],
    }


class RoomView(APIView):
    throttle_scope = "room"


class RoomCreateView(RoomView):
    @transaction.atomic
    def post(self, request):
        player, now = request.user.player, timezone.now()
        quick = bool(request.data.get("quick"))
        Room.objects.filter(created_at__lt=now - ROOM_LIFE).delete()
        if quick:
            open_rooms = Room.objects.select_for_update().filter(public=True, status=Room.WAITING).order_by("created_at")
            for room in open_rooms[:20]:
                tidy(room, now)
                if room.status == Room.WAITING and room.seats.exists():
                    seat = seat_for(room, player, request.data)
                    if seat:
                        return Response(view_of(room, seat))
        code = "".join(secrets.choice(LETTERS) for _ in range(5))
        while Room.objects.filter(code=code).exists():
            code = "".join(secrets.choice(LETTERS) for _ in range(5))
        room = Room.objects.create(code=code, host=player, public=quick, env=small_int(request.data.get("env"), 7))
        return Response(view_of(room, seat_for(room, player, request.data)), status=201)


class RoomActionView(RoomView):
    @transaction.atomic
    def post(self, request, code, action):
        player, now = request.user.player, timezone.now()
        room = Room.objects.select_for_update().filter(code=code.upper()).first()
        if not room:
            return err("no_room", 404)
        if action == "join":
            tidy(room, now)
            seat = seat_for(room, player, request.data)
            return Response(view_of(room, seat)) if seat else err("room_closed", 409)

        seat = room.seats.filter(player=player).first()
        if not seat:
            return err("not_in_room", 404)
        if action == "leave":
            if room.status == Room.WAITING:
                seat.delete()
                other = room.seats.order_by("slot").first()
                if not other:
                    room.delete()
                    return Response({"left": True})
                if room.host_id == player.pk:
                    room.host = other.player
                    room.save(update_fields=["host"])
            else:
                seat.alive = False
                seat.save(update_fields=["alive"])
                tidy(room, now)
            return Response({"left": True})

        seat.seen = now
        if action == "start":
            if room.host_id != player.pk:
                return err("not_host", 403)
            if room.status == Room.WAITING:
                seat.save(update_fields=["seen"])
                tidy(room, now)
                if room.status == Room.WAITING:
                    if room.seats.count() < 2:
                        return err("need_players", 409)
                    begin(room, now)
        elif action == "sync":
            if room.status == Room.PLAYING and seat.alive:
                seat.state = clean_state(request.data.get("state")) or seat.state
                if request.data.get("dead"):
                    seat.alive = False
                    by = request.data.get("by")
                    if by != seat.slot and room.seats.filter(slot=small_int(by, SEATS - 1)).exists():
                        seat.cut_by = small_int(by, SEATS - 1)
            seat.save(update_fields=["seen", "state", "alive", "cut_by"])
            tidy(room, now)
        else:
            return err("invalid", 404)
        seat.refresh_from_db()
        return Response(view_of(room, seat))
