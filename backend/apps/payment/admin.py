
# Register your models here.

from django.contrib import admin

from typing import ClassVar

from .models import PaymentAttempt, PaymentReconciliation


@admin.register(PaymentAttempt)
class PaymentAttemptAdmin(admin.ModelAdmin):
    list_display: ClassVar = ['id', 'order', 'status', 'authority', 'amount', 'sandbox', 'needs_review', 'updated_at']
    list_filter: ClassVar = ['status', 'sandbox']
    search_fields: ClassVar = ['authority', 'order__id', 'ref_id']
    readonly_fields: ClassVar = [field.name for field in PaymentAttempt._meta.fields]

    @admin.display(boolean=True, description='Payment review required')
    def needs_review(self, obj):
        return obj.order.payment_review_required

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(PaymentReconciliation)
class PaymentReconciliationAdmin(admin.ModelAdmin):
    list_display: ClassVar = ['id', 'attempt', 'action', 'operator', 'created_at']
    readonly_fields: ClassVar = [field.name for field in PaymentReconciliation._meta.fields]
    search_fields: ClassVar = ['attempt__authority', 'operator']

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
