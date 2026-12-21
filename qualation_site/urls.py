from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Qualation Admin"
admin.site.site_title = "Qualation"
admin.site.index_title = "Projects and inquiries"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("core.urls")),
]
