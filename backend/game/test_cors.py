from django.test import TestCase, override_settings


class CorsTests(TestCase):
    @override_settings(CORS_ORIGINS=["https://play.example.com"])
    def test_listed_frontend_may_call_the_api(self):
        r = self.client.options("/api/v1/kites/", HTTP_ORIGIN="https://play.example.com")
        self.assertEqual(r.status_code, 204)
        self.assertEqual(r["Access-Control-Allow-Origin"], "https://play.example.com")
        self.assertIn("Authorization", r["Access-Control-Allow-Headers"])

    @override_settings(CORS_ORIGINS=["https://play.example.com"])
    def test_other_sites_and_admin_get_no_permission(self):
        self.assertNotIn("Access-Control-Allow-Origin", self.client.get("/api/v1/kites/", HTTP_ORIGIN="https://evil.example"))
        self.assertNotIn("Access-Control-Allow-Origin", self.client.get("/admin/", HTTP_ORIGIN="https://play.example.com"))
