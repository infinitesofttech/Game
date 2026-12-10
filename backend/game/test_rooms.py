from datetime import timedelta

from django.core.cache import cache
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Player, Room, Seat


class RoomTests(TestCase):
    def setUp(self):
        cache.clear()

    def player(self):
        c = APIClient()
        token = c.post("/api/v1/auth/guest/").json()["access"]
        c.credentials(HTTP_AUTHORIZATION="Bearer " + token)
        return c

    def sync(self, c, code, **data):
        return c.post(f"/api/v1/rooms/{code}/sync/", data, format="json").json()

    def started(self):
        a, b = self.player(), self.player()
        code = a.post("/api/v1/rooms/", {"design": 3}, format="json").json()["code"]
        self.assertEqual(b.post(f"/api/v1/rooms/{code.lower()}/join/").json()["you"], 1)
        self.assertEqual(a.post(f"/api/v1/rooms/{code}/start/").json()["status"], "playing")
        return a, b, code

    def test_host_needs_a_second_player(self):
        a = self.player()
        code = a.post("/api/v1/rooms/").json()["code"]
        self.assertEqual(a.post(f"/api/v1/rooms/{code}/start/").json()["error"], "need_players")

    def test_only_host_starts_and_late_join_refused(self):
        a, b = self.player(), self.player()
        code = a.post("/api/v1/rooms/").json()["code"]
        b.post(f"/api/v1/rooms/{code}/join/")
        self.assertEqual(b.post(f"/api/v1/rooms/{code}/start/").status_code, 403)
        a.post(f"/api/v1/rooms/{code}/start/")
        self.assertEqual(self.player().post(f"/api/v1/rooms/{code}/join/").status_code, 409)

    def test_state_is_shared_and_cleaned(self):
        a, b, code = self.started()
        self.sync(a, code, state={"x": 0.4, "y": 0.3, "h": 1, "hp": 1, "m": "pull", "junk": "<script>", "extra": 9})
        seen = self.sync(b, code, state={"x": 99, "m": "fly"})["seats"]
        self.assertEqual(seen[0]["state"], {"x": 0.4, "y": 0.3, "h": 1.0, "hp": 1.0, "m": "pull"})
        self.assertEqual(seen[1]["state"], {})

    def test_last_kite_wins_and_is_paid_once(self):
        a, b, code = self.started()
        Room.objects.update(started_at=timezone.now() - timedelta(seconds=30))
        over = self.sync(b, code, dead=True, by=0)
        self.assertEqual((over["status"], over["winner"], over["reward"]), ("finished", 0, 0))
        self.assertEqual(over["seats"][1]["by"], 0)
        for _ in range(2):
            self.assertEqual(self.sync(a, code)["reward"], 50)
        self.assertEqual(sorted(Player.objects.values_list("coins", flat=True)), [500, 550])

    def test_instant_win_is_not_paid(self):
        a, b, code = self.started()
        self.sync(b, code, dead=True)
        self.assertEqual(self.sync(a, code)["reward"], 0)

    def test_silent_player_loses(self):
        a, b, code = self.started()
        Seat.objects.filter(slot=1).update(seen=timezone.now() - timedelta(seconds=20))
        self.assertEqual(self.sync(a, code)["winner"], 0)

    def test_leaving_mid_match_loses(self):
        a, b, code = self.started()
        b.post(f"/api/v1/rooms/{code}/leave/")
        self.assertEqual(self.sync(a, code)["winner"], 0)

    def test_outsider_cannot_read(self):
        a, b, code = self.started()
        self.assertEqual(self.player().post(f"/api/v1/rooms/{code}/sync/").status_code, 404)

    def test_quick_match_pairs_players_and_starts_itself(self):
        a, b = self.player(), self.player()
        first = a.post("/api/v1/rooms/", {"quick": True}, format="json").json()
        second = b.post("/api/v1/rooms/", {"quick": True}, format="json").json()
        self.assertEqual(first["code"], second["code"])
        self.assertEqual(self.sync(a, first["code"])["status"], "waiting")
        Room.objects.update(full_since=timezone.now() - timedelta(seconds=7))
        self.assertEqual(self.sync(a, first["code"])["status"], "playing")

    def test_private_room_is_not_used_by_quick_match(self):
        a, b = self.player(), self.player()
        code = a.post("/api/v1/rooms/").json()["code"]
        self.assertNotEqual(b.post("/api/v1/rooms/", {"quick": True}, format="json").json()["code"], code)
