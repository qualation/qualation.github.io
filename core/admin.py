import csv
import os

from django.contrib import admin
from django.http import FileResponse, Http404, HttpResponse
from django.urls import path, reverse
from django.utils.html import format_html
from .models import Inquiry, Project


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "is_published", "order")
    list_editable = ("is_published", "order")
    list_filter = ("category", "is_published")
    search_fields = ("title", "technologies")


@admin.register(Inquiry)
class InquiryAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "project_type", "budget", "timeline", "status", "created_at")
    list_editable = ("status",)
    list_filter = ("status", "project_type", "created_at")
    search_fields = ("name", "email", "organization", "title", "problem")
    readonly_fields = ("created_at", "download")
    exclude = ("attachment",)
    actions = ["export_csv"]

    @admin.display(description="Attachment")
    def download(self, obj):
        if not obj.attachment:
            return "-"
        url = reverse("admin:core_inquiry_download", args=[obj.pk])
        return format_html('<a href="{}">Download file</a>', url)

    def get_urls(self):
        extra = [path("<int:pk>/download/", self.admin_site.admin_view(self.download_view), name="core_inquiry_download")]
        return extra + super().get_urls()

    def download_view(self, request, pk):
        obj = self.get_object(request, pk)
        if not (obj and obj.attachment and self.has_view_permission(request, obj)):
            raise Http404
        try:
            handle = obj.attachment.open("rb")
        except FileNotFoundError:
            raise Http404("The file is no longer on the server.")
        return FileResponse(handle, as_attachment=True, filename=os.path.basename(obj.attachment.name))

    @admin.action(description="Export selected inquiries to CSV", permissions=["view"])
    def export_csv(self, request, queryset):
        fields = ["created_at", "name", "email", "phone", "organization", "project_type", "industry",
                  "title", "problem", "solution", "timeline", "budget", "additional", "status"]
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="inquiries.csv"'
        writer = csv.writer(response)
        writer.writerow(fields)
        for obj in queryset:
            row = [str(getattr(obj, f)) for f in fields]
            # stop spreadsheet programs from running visitor text as formulas
            writer.writerow(["'" + v if v[:1] in ("=", "+", "-", "@") else v for v in row])
        return response
