from django.core.management.base import BaseCommand
from django.utils import timezone

from game import economy
from game.models import Player

SEASON_PRIZES = [1000, 600, 300]  # top 3


class Command(BaseCommand):
    help = "Pay season prizes to the top players (via ledger) and reset season points. Run weekly (PythonAnywhere scheduled task)."

    def handle(self, *a, **o):
        label = timezone.localdate().isoformat()
        top = list(Player.objects.filter(season_points__gt=0).order_by("-season_points", "id")[:len(SEASON_PRIZES)])
        for player, prize in zip(top, SEASON_PRIZES):
            try:
                economy.apply_transaction(player, prize, "season", label)
            except economy.EconomyError:
                pass  # already paid for this date: safe to re-run
        n = Player.objects.update(season_points=0)
        self.stdout.write(f"Season ended: {len(top)} prizes, {n} players reset")
