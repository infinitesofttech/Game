from django.core.management.base import BaseCommand
from game.models import Kite

KITES = [
    dict(code="basic", name="Basic Patang", rarity="common", price=0, is_starter=True,
         stats=dict(sailArea=0.30, angleOfAttackDeg=30, stringSharpness=1.0, stringHealth=100)),
    dict(code="chand", name="Chand Tara", rarity="common", price=300,
         stats=dict(sailArea=0.28, angleOfAttackDeg=28, stringSharpness=1.1, stringHealth=105)),
    dict(code="guddi", name="Guddi Racer", rarity="rare", price=900, unlock_level=3,
         stats=dict(sailArea=0.26, angleOfAttackDeg=26, turnResponsiveness=5.5, stringSharpness=1.2, stringHealth=110)),
    dict(code="champion", name="Kapo Champion", rarity="epic", price=2500, unlock_level=6,
         stats=dict(sailArea=0.32, angleOfAttackDeg=30, stringSharpness=1.5, stringHealth=130)),
]


class Command(BaseCommand):
    help = "Create/update the default kite catalogue."

    def handle(self, *a, **o):
        for k in KITES:
            code = k.pop("code")
            Kite.objects.update_or_create(code=code, defaults=k)
        self.stdout.write(f"Seeded {len(KITES)} kites")
