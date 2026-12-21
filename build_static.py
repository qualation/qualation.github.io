"""Build the GitHub Pages version of the site into docs/.

Usage:  python build_static.py
Reads the same QUALATION_* values as the Django site (from .env if present).
Optional: QUALATION_FORM_ENDPOINT=https://formspree.io/f/xxxx to receive the form by email.
"""
import os
import shutil
from pathlib import Path

import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "qualation_site.settings")
django.setup()

from django.template.loader import render_to_string  # noqa: E402
from core.views import SAMPLE_PROJECTS, page_context  # noqa: E402

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "docs"

context = page_context(SAMPLE_PROJECTS)
if "localhost" in context["company"]["site_url"]:
    context["company"]["site_url"] = ""
context.update(static_mode=True, form_endpoint=os.environ.get("QUALATION_FORM_ENDPOINT", ""))

html = render_to_string("core/index.html", context).replace('"/static/', '"static/')
shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(ROOT / "core" / "static", OUT / "static")
(OUT / "index.html").write_text(html, encoding="utf-8")
(OUT / ".nojekyll").write_text("")
print("Built", OUT)
