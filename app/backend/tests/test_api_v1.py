"""Tests for /api/v1 read-only endpoints (details, images, trending, popular, movies, cache)."""


class TestActorDetails:
    """GET /api/v1/actors/<id>/details"""

    def test_cache_hit(self, client, mock_tmdb, mock_cache):
        mock_cache["get_cached_actor_details"].return_value = {
            "id": 31, "name": "Tom Hanks", "biography": "Great actor."
        }
        resp = client.get("/api/v1/actors/31/details")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["cached"] is True
        assert data["data"]["name"] == "Tom Hanks"

    def test_cache_miss_fetches_tmdb(self, client, mock_tmdb, mock_cache):
        mock_tmdb["get_person_details"].return_value = {
            "id": 31, "name": "Tom Hanks", "biography": "bio"
        }
        resp = client.get("/api/v1/actors/31/details")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["cached"] is False
        mock_cache["cache_actor_details"].assert_called_once()

    def test_not_found(self, client, mock_tmdb, mock_cache):
        mock_tmdb["get_person_details"].return_value = None
        resp = client.get("/api/v1/actors/99999/details")
        assert resp.status_code == 404


class TestActorImages:
    """GET /api/v1/actors/<id>/images"""

    def test_returns_images_with_urls(self, client, mock_tmdb):
        mock_tmdb["get_person_images"].return_value = {
            "profiles": [
                {"file_path": "/abc.jpg", "width": 300, "height": 450}
            ]
        }
        resp = client.get("/api/v1/actors/31/images")
        assert resp.status_code == 200
        profiles = resp.get_json()["data"]["profiles"]
        assert len(profiles) == 1
        assert "url" in profiles[0]
        assert "original_url" in profiles[0]

    def test_not_found(self, client, mock_tmdb):
        mock_tmdb["get_person_images"].return_value = None
        resp = client.get("/api/v1/actors/99999/images")
        assert resp.status_code == 404


class TestTrendingActors:
    """GET /api/v1/trending/actors"""

    def test_default_time_window(self, client, mock_tmdb):
        mock_tmdb["get_trending_people"].return_value = {
            "results": [
                {"id": 1, "name": "Actor A", "profile_path": "/a.jpg"},
            ]
        }
        resp = client.get("/api/v1/trending/actors")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["time_window"] == "week"
        assert len(data["data"]) == 1

    def test_day_time_window(self, client, mock_tmdb):
        mock_tmdb["get_trending_people"].return_value = {"results": []}
        resp = client.get("/api/v1/trending/actors?time_window=day")
        assert resp.status_code == 200
        assert resp.get_json()["time_window"] == "day"

    def test_tmdb_failure_returns_502(self, client, mock_tmdb):
        mock_tmdb["get_trending_people"].return_value = None
        resp = client.get("/api/v1/trending/actors")
        assert resp.status_code == 502


class TestPopularActors:
    """GET /api/v1/popular/actors"""

    def test_default_page(self, client, mock_tmdb):
        mock_tmdb["get_popular_people"].return_value = {
            "results": [{"id": 2, "name": "Actor B", "profile_path": "/b.jpg"}],
            "total_pages": 5,
        }
        resp = client.get("/api/v1/popular/actors")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["page"] == 1
        assert data["total_pages"] == 5

    def test_custom_page(self, client, mock_tmdb):
        mock_tmdb["get_popular_people"].return_value = {
            "results": [], "total_pages": 5
        }
        resp = client.get("/api/v1/popular/actors?page=3")
        assert resp.status_code == 200
        assert resp.get_json()["page"] == 3

    def test_tmdb_failure(self, client, mock_tmdb):
        mock_tmdb["get_popular_people"].return_value = None
        resp = client.get("/api/v1/popular/actors")
        assert resp.status_code == 502


class TestCacheStats:
    """GET /api/v1/cache/stats"""

    def test_returns_stats(self, client, mock_cache):
        resp = client.get("/api/v1/cache/stats")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True
        assert data["data"]["connected"] is True


class TestMovieSearch:
    """GET /api/v1/movies/search"""

    def test_missing_query_returns_400(self, client, mock_tmdb):
        resp = client.get("/api/v1/movies/search")
        assert resp.status_code == 400

    def test_empty_query_returns_400(self, client, mock_tmdb):
        resp = client.get("/api/v1/movies/search?query=")
        assert resp.status_code == 400

    def test_successful_search(self, client, mock_tmdb):
        mock_tmdb["search_movie"].return_value = {
            "results": [{"id": 10, "title": "Inception"}],
            "page": 1,
            "total_pages": 1,
            "total_results": 1,
        }
        resp = client.get("/api/v1/movies/search?query=Inception")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True

    def test_no_results_returns_404(self, client, mock_tmdb):
        mock_tmdb["search_movie"].return_value = None
        resp = client.get("/api/v1/movies/search?query=xyznonexist")
        assert resp.status_code == 404


class TestMovieDetails:
    """GET /api/v1/movies/<id>"""

    def test_found(self, client, mock_tmdb):
        mock_tmdb["get_movie_details"].return_value = {
            "id": 10, "title": "Inception", "runtime": 148
        }
        resp = client.get("/api/v1/movies/10")
        assert resp.status_code == 200
        assert resp.get_json()["data"]["title"] == "Inception"

    def test_not_found(self, client, mock_tmdb):
        mock_tmdb["get_movie_details"].return_value = None
        resp = client.get("/api/v1/movies/99999")
        assert resp.status_code == 404
