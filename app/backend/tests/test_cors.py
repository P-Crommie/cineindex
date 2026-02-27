"""Tests verifying CORS headers are set on API responses."""


class TestCORS:
    def test_cors_headers_on_api_response(self, client):
        resp = client.get("/health", headers={"Origin": "http://localhost:5173"})
        # flask-cors should add Access-Control-Allow-Origin
        assert resp.status_code == 200
        assert "access-control-allow-origin" in {k.lower() for k in resp.headers.keys()}

    def test_options_preflight(self, client):
        resp = client.options(
            "/actors",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )
        # Should not be 405
        assert resp.status_code in (200, 204)
