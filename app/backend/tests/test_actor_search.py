"""Tests for GET /api/v1/actors/search endpoint."""
from unittest.mock import MagicMock


class TestActorSearch:
    """Test the actor search API."""

    def test_missing_query_returns_400(self, client, mock_tmdb, mock_cache):
        resp = client.get("/api/v1/actors/search")
        assert resp.status_code == 400
        data = resp.get_json()
        assert data["success"] is False

    def test_empty_query_returns_400(self, client, mock_tmdb, mock_cache):
        resp = client.get("/api/v1/actors/search?query=")
        assert resp.status_code == 400

    def test_query_too_long_returns_400(self, client, mock_tmdb, mock_cache):
        long_q = "a" * 101
        resp = client.get(f"/api/v1/actors/search?query={long_q}")
        assert resp.status_code == 400
        assert "too long" in resp.get_json()["message"].lower()

    def test_cache_hit_returns_cached_result(self, client, mock_tmdb, mock_cache):
        cached_actor = {"id": 1, "name": "Tom Hanks"}
        mock_cache["get_cached_search"].return_value = cached_actor

        resp = client.get("/api/v1/actors/search?query=Tom+Hanks")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True
        assert data["cached"] is True
        assert data["data"]["name"] == "Tom Hanks"

    def test_successful_search(self, client, mock_tmdb, mock_cache):
        mock_tmdb["search_person"].return_value = {
            "results": [{"id": 31, "name": "Tom Hanks", "profile_path": "/abc.jpg"}]
        }
        mock_tmdb["extract_actor_summary"].return_value = {
            "id": 31, "name": "Tom Hanks", "profile_path": "/abc.jpg"
        }

        resp = client.get("/api/v1/actors/search?query=Tom+Hanks")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True
        assert data["cached"] is False
        assert data["data"]["name"] == "Tom Hanks"
        mock_cache["cache_search_result"].assert_called_once()

    def test_actor_not_found_returns_404(self, client, mock_tmdb, mock_cache):
        mock_tmdb["search_person"].return_value = {"results": []}
        resp = client.get("/api/v1/actors/search?query=zzzznoactor")
        assert resp.status_code == 404

    def test_tmdb_error_returns_502(self, client, mock_tmdb, mock_cache):
        from services.tmdb_service import TMDBServiceError
        mock_tmdb["search_person"].side_effect = TMDBServiceError("timeout")

        resp = client.get("/api/v1/actors/search?query=Tom")
        assert resp.status_code == 502
