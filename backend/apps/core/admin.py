from django.contrib import admin

from typing import ClassVar

from .models import CustomUser, Ticket


@admin.register(CustomUser)
class CustomUserAdmin(admin.ModelAdmin):
    list_display = ('mobile', 'is_staff', 'is_active')
    list_filter = ('is_staff', 'is_active')
    search_fields = ('mobile',)
    ordering = ('mobile',)
    fields = ('mobile', 'telegram_chat_id', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions', 'last_login')

    def get_readonly_fields(self, request, obj=None):
        return ('telegram_chat_id', 'last_login') + (('mobile',) if obj else ())

    def save_model(self, request, obj, form, change):
        if not change:
            obj.set_unusable_password()
        super().save_model(request, obj, form, change)


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display: ClassVar = ['user','subject','status']
