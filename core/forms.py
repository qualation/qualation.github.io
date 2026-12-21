import os
from django import forms
from django.conf import settings
from .models import Inquiry


class InquiryForm(forms.ModelForm):
    class Meta:
        model = Inquiry
        fields = ["name", "email", "phone", "organization", "project_type", "industry", "title",
                  "problem", "solution", "timeline", "budget", "additional", "attachment"]

    def clean_project_type(self):
        value = self.cleaned_data["project_type"]
        if value not in Inquiry.PROJECT_TYPES:
            raise forms.ValidationError("Choose a project type from the list.")
        return value

    def clean_attachment(self):
        f = self.cleaned_data.get("attachment")
        if not f:
            return f
        ext = os.path.splitext(f.name)[1].lower()
        if ext not in settings.ALLOWED_UPLOAD_EXT:
            raise forms.ValidationError("File type not allowed. Use PDF, DOC/DOCX, TXT, PNG, JPG, ZIP, XLSX or PPTX.")
        if f.size > settings.MAX_UPLOAD_MB * 1024 * 1024:
            raise forms.ValidationError(f"File is too large. Maximum size is {settings.MAX_UPLOAD_MB} MB.")
        return f
