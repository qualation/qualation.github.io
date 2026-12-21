from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import TestCase

from .models import Inquiry

DATA = {"name": "Test", "email": "t@example.com", "project_type": "Website", "problem": "=We need a website"}


class SiteTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_home(self):
        r = self.client.get("/")
        self.assertContains(r, 'id="lab"')
        self.assertNotContains(r, "1XXX")

    def test_inquiry_saved_and_rate_limited(self):
        codes = [self.client.post("/inquiry/", DATA, HTTP_X_FORWARDED_FOR=f"{i}.1.1.1, 9.9.9.9").status_code for i in range(7)]
        self.assertEqual(codes, [200] * 6 + [429])
        self.assertEqual(Inquiry.objects.count(), 6)

    def test_invalid_inquiry(self):
        self.assertEqual(self.client.post("/inquiry/", {}).status_code, 400)

    def test_csv_export_and_download_protection(self):
        self.client.post("/inquiry/", DATA)
        pk = Inquiry.objects.get().pk
        self.assertEqual(self.client.get(f"/admin/core/inquiry/{pk}/download/").status_code, 302)
        User.objects.create_superuser("a", "a@example.com", "test-only-pass")
        self.client.login(username="a", password="test-only-pass")
        r = self.client.post("/admin/core/inquiry/", {"action": "export_csv", "_selected_action": [pk]})
        self.assertIn("'=We need a website", r.content.decode())
        self.assertEqual(self.client.get(f"/admin/core/inquiry/{pk}/change/").status_code, 200)
