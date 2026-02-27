"""Tests for health and metrics endpoints."""


class TestHealth:
    def test_health_returns_ok(self, client):
        resp = client.get("/health")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["status"] == "Ok"

    def test_metrics_returns_prometheus_format(self, client):
        resp = client.get("/metrics")
        assert resp.status_code == 200
        assert "text/plain" in resp.content_type or "openmetrics" in resp.content_type
        # Prometheus client always includes process_ or python_ metrics
        assert b"actor_search_counter" in resp.data or b"process_" in resp.data
