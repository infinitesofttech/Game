import secrets

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import economy, iap, missions
from .models import Inventory, Kite, Match, Player

User = get_user_model()


def tokens_for(user):
    r = RefreshToken.for_user(user)
    return {"refresh": str(r), "access": str(r.access_token)}


def err(code, http=status.HTTP_400_BAD_REQUEST):
    return Response({"error": code}, status=http)


class ScopedMixin:
    throttle_scope = "economy"


class LoginView(TokenObtainPairView):
    throttle_scope = "auth"


class RefreshView(TokenRefreshView):
    throttle_scope = "auth"


class RegisterView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "auth"

    def post(self, request):
        username = str(request.data.get("username", "")).strip()
        password = str(request.data.get("password", ""))
        if not (3 <= len(username) <= 30):
            return err("invalid_username")
        try:
            validate_password(password)
        except DjangoValidationError as e:
            return Response({"error": "weak_password", "detail": e.messages}, status=400)
        try:
            with transaction.atomic():
                user = User.objects.create_user(username=username, password=password)
                economy.create_player(user)
        except IntegrityError:
            return err("username_taken", status.HTTP_409_CONFLICT)
        return Response(tokens_for(user), status=status.HTTP_201_CREATED)


class GuestView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "auth"

    def post(self, request):
        with transaction.atomic():
            user = User.objects.create_user(username="guest_" + secrets.token_hex(6))
            user.set_unusable_password()
            user.save()
            economy.create_player(user, "Guest")
        return Response(tokens_for(user), status=status.HTTP_201_CREATED)


class PlayerSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    equipped_kite = serializers.SlugRelatedField(slug_field="code", read_only=True)

    class Meta:
        model = Player
        fields = ["username", "display_name", "level", "experience", "coins", "season_points", "equipped_kite"]
        read_only_fields = [f for f in fields if f != "display_name"]  # clients may only edit display_name


class MeView(APIView):
    throttle_scope = "economy"

    def get(self, request):
        return Response(PlayerSerializer(request.user.player).data)

    def patch(self, request):
        s = PlayerSerializer(request.user.player, data=request.data, partial=True)
        s.is_valid(raise_exception=True)
        s.save()
        return Response(s.data)


class KiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Kite
        fields = ["code", "name", "rarity", "price", "unlock_level", "stats"]


class KiteListView(ListAPIView):
    serializer_class = KiteSerializer
    queryset = Kite.objects.filter(is_active=True).order_by("price", "code")
    pagination_class = None


class InventoryView(APIView):
    def get(self, request):
        p = request.user.player
        codes = list(Inventory.objects.filter(player=p).values_list("kite__code", flat=True))
        return Response({"kites": codes, "equipped": p.equipped_kite.code if p.equipped_kite else None, "coins": p.coins})


class EquipView(ScopedMixin, APIView):
    def post(self, request):
        p = request.user.player
        inv = Inventory.objects.filter(player=p, kite__code=request.data.get("kite")).select_related("kite").first()
        if not inv:
            return err("not_owned")
        p.equipped_kite = inv.kite
        p.save(update_fields=["equipped_kite"])
        return Response({"equipped": inv.kite.code})


class PurchaseView(ScopedMixin, APIView):
    def post(self, request):
        try:
            kite = economy.purchase_kite(request.user.player, str(request.data.get("kite", "")))
        except economy.EconomyError as e:
            return err(e.code, 404 if e.code == "not_found" else 400)
        request.user.player.refresh_from_db()
        return Response({"purchased": kite.code, "coins": request.user.player.coins}, status=201)


class MatchStartView(ScopedMixin, APIView):
    def post(self, request):
        try:
            opponents = int(request.data.get("opponents", 1))
            tier = int(request.data.get("tier", 1))
        except (TypeError, ValueError):
            return err("invalid")
        opponents = max(1, min(opponents, economy.MAX_OPPONENTS))
        tier = max(1, min(tier, 5))
        m = Match.objects.create(player=request.user.player, opponents=opponents, opponent_tier=tier)
        return Response({"match_id": str(m.id), "opponents": opponents, "tier": tier}, status=201)


class MatchCompleteSerializer(serializers.Serializer):
    match_id = serializers.UUIDField()
    result = serializers.ChoiceField(choices=["win", "loss"])
    duration_seconds = serializers.IntegerField(min_value=0, max_value=3600)
    cuts = serializers.IntegerField(min_value=0, max_value=economy.MAX_OPPONENTS, default=0)
    catches = serializers.IntegerField(min_value=0, max_value=50, default=0)
    opponent_id = serializers.CharField(required=False, allow_blank=True)  # informational only


class MatchCompleteView(ScopedMixin, APIView):
    def post(self, request):
        s = MatchCompleteSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        d = s.validated_data
        try:
            m = economy.complete_match(request.user.player, d["match_id"], d["result"], d["cuts"],
                                       d["catches"], d["duration_seconds"], timezone.now())
        except economy.EconomyError as e:
            return err(e.code, 404 if e.code == "not_found" else 409)
        if m.status == Match.REJECTED:
            return Response({"error": "too_short", "reward_coins": 0}, status=400)
        p = request.user.player
        p.refresh_from_db()
        return Response({"result": m.result, "score": m.score, "reward_coins": m.reward_coins,
                         "reward_xp": m.reward_xp, "coins": p.coins, "level": p.level})


class MatchHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Match
        fields = ["id", "mode", "result", "score", "cuts", "catches", "duration_seconds", "reward_coins", "completed_at"]


class MatchHistoryView(ListAPIView):
    serializer_class = MatchHistorySerializer

    def get_queryset(self):
        return Match.objects.filter(player=self.request.user.player, status=Match.COMPLETED).order_by("-completed_at")


class LeaderboardView(APIView):
    def get(self, request):
        top = Player.objects.order_by("-season_points", "id")[:50]
        return Response([{"rank": i + 1, "name": p.display_name, "points": p.season_points, "level": p.level}
                         for i, p in enumerate(top)])


class MissionsView(APIView):
    def get(self, request):
        return Response(missions.todays_missions(request.user.player))


class MissionClaimView(ScopedMixin, APIView):
    def post(self, request):
        try:
            reward = missions.claim_mission(request.user.player, str(request.data.get("mission", "")))
        except economy.EconomyError as e:
            return err(e.code, 404 if e.code == "not_found" else 409)
        p = request.user.player
        p.refresh_from_db()
        return Response({"reward_coins": reward, "coins": p.coins})


class DailyRewardView(ScopedMixin, APIView):
    def get(self, request):
        return Response(missions.daily_status(request.user.player))

    def post(self, request):
        try:
            amount, streak = missions.claim_daily(request.user.player)
        except economy.EconomyError as e:
            return err(e.code, 409)
        p = request.user.player
        p.refresh_from_db()
        return Response({"reward_coins": amount, "streak": streak, "coins": p.coins})


class IapVerifyView(ScopedMixin, APIView):
    def post(self, request):
        product = str(request.data.get("product_id", ""))
        token = str(request.data.get("purchase_token", ""))
        if product not in iap.COIN_PACKS or not token:
            return err("invalid")
        try:
            if not iap.verifier()(product, token):
                return err("not_purchased", 402)
            economy.apply_transaction(request.user.player, iap.COIN_PACKS[product], "iap", iap.token_reference(token))
        except economy.EconomyError as e:
            if e.code == "iap_not_configured":
                return err(e.code, 503)
            return err(e.code, 409)
        p = request.user.player
        p.refresh_from_db()
        return Response({"coins": p.coins, "credited": iap.COIN_PACKS[product]})
