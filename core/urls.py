from django.urls import path
from . import views

urlpatterns = [
    path("", views.index, name="index"),
    path("inquiry/", views.submit_inquiry, name="inquiry"),
    path("robots.txt", views.robots, name="robots"),
    path("sitemap.xml", views.sitemap, name="sitemap"),
]
