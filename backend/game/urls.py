from django.urls import path
from . import rooms as r
from . import views as v

urlpatterns = [
    path("rooms/", r.RoomCreateView.as_view()),
    path("rooms/<str:code>/<str:action>/", r.RoomActionView.as_view()),
    path("auth/register/", v.RegisterView.as_view()),
    path("auth/login/", v.LoginView.as_view()),
    path("auth/refresh/", v.RefreshView.as_view()),
    path("auth/guest/", v.GuestView.as_view()),
    path("player/me/", v.MeView.as_view()),
    path("kites/", v.KiteListView.as_view()),
    path("inventory/", v.InventoryView.as_view()),
    path("inventory/equip/", v.EquipView.as_view()),
    path("shop/purchase/", v.PurchaseView.as_view()),
    path("matches/start/", v.MatchStartView.as_view()),
    path("matches/complete/", v.MatchCompleteView.as_view()),
    path("matches/history/", v.MatchHistoryView.as_view()),
    path("missions/", v.MissionsView.as_view()),
    path("missions/claim/", v.MissionClaimView.as_view()),
    path("rewards/daily/", v.DailyRewardView.as_view()),
    path("shop/iap/verify/", v.IapVerifyView.as_view()),
    path("leaderboard/", v.LeaderboardView.as_view()),
]
