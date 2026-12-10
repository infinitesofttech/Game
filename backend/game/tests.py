from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from .models import Kite, Match, WalletTransaction


class Base(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()  # reset rate-limit counters
        Kite.objects.create(code="basic", name="Basic", price=0, is_starter=True)
        Kite.objects.create(code="pricey", name="Pricey", price=400)
        Kite.objects.create(code="elite", name="Elite", price=10, unlock_level=9)
        r = self.client.post("/api/v1/auth/guest/")
        self.assertEqual(r.status_code, 201)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + r.data["access"])

    def start(self, **kw):
        return self.client.post("/api/v1/matches/start/", kw, format="json").data["match_id"]

    def age(self, mid, secs):
        Match.objects.filter(pk=mid).update(started_at=timezone.now() - timedelta(seconds=secs))

    def finish(self, mid, **kw):
        body = dict(match_id=mid, result="win", duration_seconds=60, cuts=1, catches=0)
        body.update(kw)
        return self.client.post("/api/v1/matches/complete/", body, format="json")


class ApiTests(Base):
    def test_signup_state(self):
        me = self.client.get("/api/v1/player/me/").data
        self.assertEqual(me["coins"], 500)
        self.assertEqual(me["equipped_kite"], "basic")

    def test_register_login_refresh(self):
        c = self.client_class()
        r = c.post("/api/v1/auth/register/", {"username": "ravi", "password": "Str0ng!pass99"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(c.post("/api/v1/auth/register/", {"username": "ravi", "password": "Str0ng!pass99"}, format="json").status_code, 409)
        r = c.post("/api/v1/auth/login/", {"username": "ravi", "password": "Str0ng!pass99"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(c.post("/api/v1/auth/refresh/", {"refresh": r.data["refresh"]}, format="json").status_code, 200)

    def test_client_cannot_edit_coins(self):
        self.client.patch("/api/v1/player/me/", {"coins": 999999, "level": 50, "display_name": "Raja"}, format="json")
        me = self.client.get("/api/v1/player/me/").data
        self.assertEqual((me["coins"], me["level"], me["display_name"]), (500, 1, "Raja"))

    def test_reward_is_server_computed_and_once_only(self):
        mid = self.start(opponents=1, tier=2)
        self.age(mid, 60)
        r = self.finish(mid, reward_coins=99999)  # extra field ignored
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["reward_coins"], 100 * 2 + 50)
        self.assertEqual(r.data["coins"], 500 + 250)
        self.assertEqual(self.finish(mid).status_code, 409)  # replay
        self.assertEqual(self.client.get("/api/v1/player/me/").data["coins"], 750)
        self.assertEqual(WalletTransaction.objects.filter(type="match_reward").count(), 1)

    def test_too_fast_match_gets_nothing(self):
        mid = self.start()
        r = self.finish(mid)
        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.client.get("/api/v1/player/me/").data["coins"], 500)

    def test_fake_win_without_cutting_all_is_loss(self):
        mid = self.start(opponents=2)
        self.age(mid, 60)
        r = self.finish(mid, cuts=1)
        self.assertEqual(r.data["result"], "loss")
        self.assertEqual(r.data["reward_coins"], 20)

    def test_cannot_complete_others_match(self):
        mid = self.start()
        self.age(mid, 60)
        other = self.client_class()
        t = other.post("/api/v1/auth/guest/").data["access"]
        other.credentials(HTTP_AUTHORIZATION="Bearer " + t)
        r = other.post("/api/v1/matches/complete/", dict(match_id=mid, result="win", duration_seconds=60, cuts=1), format="json")
        self.assertEqual(r.status_code, 404)

    def test_purchase_rules(self):
        buy = lambda c: self.client.post("/api/v1/shop/purchase/", {"kite": c}, format="json")
        self.assertEqual(buy("pricey").status_code, 201)  # 500 - 400 = 100 left
        self.assertEqual(self.client.get("/api/v1/player/me/").data["coins"], 100)
        self.assertEqual(buy("pricey").data["error"], "already_owned")
        self.assertEqual(buy("elite").data["error"], "level_too_low")
        self.assertEqual(buy("nope").status_code, 404)
        Kite.objects.create(code="rich", name="Rich", price=300)
        self.assertEqual(buy("rich").data["error"], "insufficient_coins")

    def test_equip_requires_ownership(self):
        self.assertEqual(self.client.post("/api/v1/inventory/equip/", {"kite": "pricey"}, format="json").status_code, 400)
        self.assertEqual(self.client.post("/api/v1/inventory/equip/", {"kite": "basic"}, format="json").status_code, 200)

    def test_leaderboard_and_history(self):
        mid = self.start()
        self.age(mid, 60)
        self.finish(mid)
        lb = self.client.get("/api/v1/leaderboard/").data
        self.assertEqual(lb[0]["rank"], 1)
        self.assertEqual(self.client.get("/api/v1/matches/history/").data["count"], 1)

    def test_requires_auth(self):
        self.client.credentials()
        self.assertEqual(self.client.get("/api/v1/player/me/").status_code, 401)


class FeatureTests(Base):
    def test_missions_progress_and_claim_once(self):
        mid = self.start(opponents=1)
        self.age(mid, 60)
        self.finish(mid, cuts=1, catches=1)
        ms = {m["mission"]: m for m in self.client.get("/api/v1/missions/").data}
        self.assertTrue(ms["win_1"]["claimable"])
        self.assertTrue(ms["catch_1"]["claimable"])
        self.assertFalse(ms["play_3"]["claimable"])
        before = self.client.get("/api/v1/player/me/").data["coins"]
        r = self.client.post("/api/v1/missions/claim/", {"mission": "win_1"}, format="json")
        self.assertEqual(r.data["coins"], before + 100)
        self.assertEqual(self.client.post("/api/v1/missions/claim/", {"mission": "win_1"}, format="json").status_code, 409)
        self.assertEqual(self.client.post("/api/v1/missions/claim/", {"mission": "play_3"}, format="json").status_code, 409)

    def test_daily_reward_once_per_day_and_streak(self):
        r = self.client.post("/api/v1/rewards/daily/")
        self.assertEqual((r.status_code, r.data["reward_coins"], r.data["streak"]), (200, 50, 1))
        self.assertEqual(self.client.post("/api/v1/rewards/daily/").status_code, 409)
        from .models import Player
        WalletTransaction.objects.filter(type="daily").update(reference_id="old1")  # pretend claimed yesterday
        Player.objects.update(last_daily_claim=timezone.localdate() - timedelta(days=1))
        r = self.client.post("/api/v1/rewards/daily/")
        self.assertEqual((r.data["reward_coins"], r.data["streak"]), (100, 2))
        WalletTransaction.objects.filter(type="daily", reference_id=timezone.localdate().isoformat()).update(reference_id="old2")
        Player.objects.update(last_daily_claim=timezone.localdate() - timedelta(days=3))
        self.assertEqual(self.client.post("/api/v1/rewards/daily/").data["streak"], 1)

    def test_iap_unconfigured_and_verified(self):
        body = {"product_id": "coins_500", "purchase_token": "tok123"}
        self.assertEqual(self.client.post("/api/v1/shop/iap/verify/", body, format="json").status_code, 503)
        with self.settings(IAP_VERIFIER="game.tests.fake_ok"):
            r = self.client.post("/api/v1/shop/iap/verify/", body, format="json")
            self.assertEqual(r.data["coins"], 1000)
            self.assertEqual(self.client.post("/api/v1/shop/iap/verify/", body, format="json").status_code, 409)  # replay
            self.assertEqual(self.client.post("/api/v1/shop/iap/verify/", {"product_id": "hax", "purchase_token": "x"}, format="json").status_code, 400)
        with self.settings(IAP_VERIFIER="game.tests.fake_bad"):
            self.assertEqual(self.client.post("/api/v1/shop/iap/verify/", {"product_id": "coins_500", "purchase_token": "t2"}, format="json").status_code, 402)

    def test_end_season_pays_and_resets(self):
        from django.core.management import call_command
        from .models import Player
        Player.objects.update(season_points=500)
        call_command("end_season")
        me = self.client.get("/api/v1/player/me/").data
        self.assertEqual((me["coins"], me["season_points"]), (1500, 0))


def fake_ok(product, token):
    return True


def fake_bad(product, token):
    return False
