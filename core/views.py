from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail
from django.http import HttpResponse, JsonResponse
from django.shortcuts import render
from django.views.decorators.http import require_POST

from .forms import InquiryForm
from .models import Inquiry, Project

# Shown until you add real projects at /admin/. These are concept examples, not client work.
SAMPLE_PROJECTS = [
    {"title": "Factory Floor Monitor", "category": "industrial", "label": "Industrial",
     "description": "Concept: live machine status, downtime tracking and shift reports in one dashboard.",
     "tech_list": ["Python", "MQTT", "PostgreSQL", "Grafana"]},
    {"title": "Business Website Platform", "category": "web", "label": "Web",
     "description": "Concept: a fast corporate site with CMS, SEO foundations and lead capture.",
     "tech_list": ["Django", "Next.js", "PostgreSQL"]},
    {"title": "Inventory and Sales Manager", "category": "software", "label": "Software",
     "description": "Concept: stock, invoicing and reports for retail and wholesale businesses.",
     "tech_list": ["Django", "React", "REST API"]},
    {"title": "Defect Detection Vision", "category": "ai", "label": "AI/ML",
     "description": "Concept: a computer vision model that flags product defects on a camera feed.",
     "tech_list": ["PyTorch", "OpenCV", "FastAPI"]},
    {"title": "Final-Year System Build", "category": "academic", "label": "Academic",
     "description": "Concept: guided implementation, system design diagrams and technical documentation.",
     "tech_list": ["Python", "MySQL", "UML"]},
    {"title": "NLP Research Pipeline", "category": "research", "label": "Research",
     "description": "Concept: a reproducible text-analysis pipeline for a research implementation.",
     "tech_list": ["Python", "Transformers", "Pandas"]},
]


def index(request):
    projects = list(Project.objects.filter(is_published=True))
    if projects:
        items = [{"title": p.title, "category": p.category, "label": p.get_category_display(),
                  "description": p.description, "tech_list": p.tech_list, "url": p.case_study_url}
                 for p in projects]
    else:
        items = SAMPLE_PROJECTS
    return render(request, "core/index.html", page_context(items))


def page_context(items):
    """Shared by the live view and build_static.py. Unfilled placeholders are hidden."""
    company = dict(settings.COMPANY)
    if "X" in company["phone"]:
        company["phone"] = ""
    wa = "" if "X" in company["whatsapp"] else "".join(c for c in company["whatsapp"] if c.isdigit())
    return {
        "company": company,
        "projects": items,
        "project_types": Inquiry.PROJECT_TYPES,
        "wa_number": wa,
        "wa_link": f"https://wa.me/{wa}?text=Hello%20Qualation%2C%20I%27d%20like%20to%20discuss%20a%20project." if wa else "",
        "max_upload_mb": settings.MAX_UPLOAD_MB,
    }


def _client_ip(request):
    fwd = request.META.get("HTTP_X_FORWARDED_FOR")
    # The last entry is added by the host's proxy; earlier ones can be faked by the visitor.
    return fwd.split(",")[-1].strip() if fwd else request.META.get("REMOTE_ADDR", "unknown")


@require_POST
def submit_inquiry(request):
    if request.POST.get("website"):  # honeypot: real visitors never fill this in
        return JsonResponse({"ok": True, "message": "Thank you. We will contact you soon."})

    key = f"inq:{_client_ip(request)}"
    count = cache.get(key, 0)
    if count >= 6:
        return JsonResponse({"ok": False, "message": "Too many requests. Try again in an hour or email us directly."}, status=429)

    form = InquiryForm(request.POST, request.FILES)
    if not form.is_valid():
        errors = {f: e[0] for f, e in form.errors.items()}
        return JsonResponse({"ok": False, "message": "Please fix the highlighted fields.", "errors": errors}, status=400)

    inquiry = form.save()
    cache.set(key, count + 1, 3600)

    body = (
        f"New project inquiry #{inquiry.pk}\n\n"
        f"Name: {inquiry.name}\nEmail: {inquiry.email}\nPhone: {inquiry.phone}\n"
        f"Organization: {inquiry.organization}\nType: {inquiry.project_type}\nIndustry: {inquiry.industry}\n"
        f"Title: {inquiry.title}\nTimeline: {inquiry.timeline}\nBudget: {inquiry.budget}\n\n"
        f"Problem:\n{inquiry.problem}\n\nRequired solution:\n{inquiry.solution}\n\n"
        f"Additional:\n{inquiry.additional}\n"
    )
    try:
        send_mail(f"[Qualation] New inquiry: {inquiry.project_type} - {inquiry.name}", body,
                  settings.DEFAULT_FROM_EMAIL, [settings.COMPANY["email"]], fail_silently=True)
        send_mail("We received your project inquiry - Qualation",
                  f"Hi {inquiry.name},\n\nThank you for contacting Qualation. We received your inquiry about "
                  f"\"{inquiry.title or inquiry.project_type}\" and will reply soon.\n\nQualation\nIdeas. Intelligence. Real Solutions.",
                  settings.DEFAULT_FROM_EMAIL, [inquiry.email], fail_silently=True)
    except Exception:
        pass
    return JsonResponse({"ok": True, "message": "Thank you. Your inquiry is in. We will get back to you shortly."})


def robots(request):
    txt = f"User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: {settings.COMPANY['site_url']}/sitemap.xml\n"
    return HttpResponse(txt, content_type="text/plain")


def sitemap(request):
    base = settings.COMPANY["site_url"]
    xml = ('<?xml version="1.0" encoding="UTF-8"?>'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
           f"<url><loc>{base}/</loc><priority>1.0</priority></url></urlset>")
    return HttpResponse(xml, content_type="application/xml")
