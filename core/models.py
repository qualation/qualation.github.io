import os
import uuid

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.db import models

private_storage = FileSystemStorage(location=settings.PRIVATE_MEDIA_ROOT)


def upload_path(instance, filename):
    ext = os.path.splitext(filename)[1].lower()
    return f"inquiries/{uuid.uuid4().hex}{ext}"


class Project(models.Model):
    CATEGORIES = [
        ("industrial", "Industrial"), ("web", "Web"), ("software", "Software"),
        ("ai", "AI/ML"), ("academic", "Academic"), ("research", "Research"),
    ]
    title = models.CharField(max_length=140)
    category = models.CharField(max_length=20, choices=CATEGORIES)
    description = models.TextField(max_length=500)
    technologies = models.CharField(max_length=250, help_text="Comma separated, e.g. Django, PostgreSQL, React")
    case_study_url = models.URLField(blank=True)
    is_published = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "-id"]

    def __str__(self):
        return self.title

    @property
    def tech_list(self):
        return [t.strip() for t in self.technologies.split(",") if t.strip()]


class Inquiry(models.Model):
    PROJECT_TYPES = [
        "Industrial Software", "Website", "Web Application", "Desktop Application",
        "Mobile Application", "AI / ML", "Custom Software", "Thesis / Practicum",
        "University Project", "Research Implementation", "Other",
    ]
    STATUSES = [
        ("new", "New"), ("contacted", "Contacted"), ("requirements", "Requirement Gathering"),
        ("quotation", "Quotation Sent"), ("negotiation", "Negotiation"), ("approved", "Approved"),
        ("development", "In Development"), ("completed", "Completed"), ("closed", "Closed"),
    ]
    name = models.CharField(max_length=120)
    email = models.EmailField()
    phone = models.CharField(max_length=40, blank=True)
    organization = models.CharField(max_length=160, blank=True)
    project_type = models.CharField(max_length=60)
    industry = models.CharField(max_length=100, blank=True)
    title = models.CharField(max_length=160, blank=True)
    problem = models.TextField()
    solution = models.TextField(blank=True)
    timeline = models.CharField(max_length=60, blank=True)
    budget = models.CharField(max_length=60, blank=True)
    additional = models.TextField(blank=True)
    attachment = models.FileField(upload_to=upload_path, storage=private_storage, blank=True)
    status = models.CharField(max_length=20, choices=STATUSES, default="new")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name_plural = "inquiries"

    def __str__(self):
        return f"{self.name} - {self.project_type}"
