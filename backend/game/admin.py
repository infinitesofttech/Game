from django.contrib import admin
from .models import Inventory, Kite, Match, Player, WalletTransaction

admin.site.register([Kite, Player, Inventory, Match])


@admin.register(WalletTransaction)
class LedgerAdmin(admin.ModelAdmin):
    list_display = ("player", "amount", "type", "reference_id", "balance_after", "created_at")
    readonly_fields = [f.name for f in WalletTransaction._meta.fields]  # ledger is append-only

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
