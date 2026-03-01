from django import forms
from django.contrib import admin, messages
from django.contrib.auth.admin import UserAdmin, GroupAdmin
from django.contrib.auth.models import User, Group
from django.core.exceptions import ValidationError
from django.utils.html import format_html

from .admin_site import admin_site
from .models import Dataset

MAX_DATASET_MB = 20


class DatasetAdminForm(forms.ModelForm):
    class Meta:
        model = Dataset
        fields = "__all__"

    def clean_file(self):
        file = self.cleaned_data.get("file")
        if not file:
            return file
        if file.size > MAX_DATASET_MB * 1024 * 1024:
            raise ValidationError(f"File too large. Max size is {MAX_DATASET_MB} MB.")
        return file


@admin.register(Dataset, site=admin_site)
class DatasetAdmin(admin.ModelAdmin):
    form = DatasetAdminForm
    list_display = ("name", "file", "file_size", "uploaded_at")
    list_filter = ("uploaded_at",)
    search_fields = ("name", "file")
    ordering = ("-uploaded_at",)
    date_hierarchy = "uploaded_at"
    actions = ("trigger_training",)

    def file_size(self, obj):
        if not obj.file:
            return "-"
        size_mb = obj.file.size / (1024 * 1024)
        return f"{size_mb:.2f} MB"

    file_size.short_description = "Size"

    def trigger_training(self, request, queryset):
        if not request.user.is_superuser:
            self.message_user(request, "Only superusers can start training.", level=messages.ERROR)
            return
        self.message_user(request, "Go to Dashboard and click Train Model to start training.", level=messages.INFO)

    trigger_training.short_description = "Train model (use Dashboard button)"


admin_site.register(User, UserAdmin)
admin_site.register(Group, GroupAdmin)
