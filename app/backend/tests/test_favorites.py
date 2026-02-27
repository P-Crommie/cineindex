"""Tests for /actors CRUD endpoints (favorites)."""
import json


class TestGetFavorites:
    """GET /actors — list all favorites."""

    def test_empty_list(self, client, mock_actor_repo):
        mock_actor_repo["find_many"].return_value = []
        resp = client.get("/actors")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True
        assert data["data"] == []
        assert data["count"] == 0

    def test_returns_formatted_actors(self, client, mock_actor_repo):
        mock_actor_repo["find_many"].return_value = [
            {
                "_id": "100",
                "name": "Brad Pitt",
                "profile_path": "/brad.jpg",
                "popularity": 50.0,
                "biography": "Actor",
                "birthday": "1963-12-18",
                "place_of_birth": "Oklahoma",
                "favorited_count": 3,
            }
        ]
        mock_actor_repo["get_actor_movies"].return_value = [
            {"movie_id": "1", "title": "Fight Club"},
            {"movie_id": "2", "title": "Troy"},
        ]

        resp = client.get("/actors")
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["count"] == 1
        actor = data["data"][0]
        assert actor["_id"] == "100"
        assert actor["actor_data"]["name"] == "Brad Pitt"
        assert actor["total_movies"] == 2
        assert len(actor["movie_credits"]) == 2


class TestAddFavorite:
    """POST /actors — save a new favorite."""

    def test_missing_body_returns_400(self, client, mock_tmdb, mock_cache, mock_actor_repo):
        resp = client.post("/actors", content_type="application/json", data="{}")
        # actor_id and name missing
        assert resp.status_code == 400

    def test_missing_fields_returns_400(self, client, mock_tmdb, mock_cache, mock_actor_repo):
        resp = client.post(
            "/actors",
            content_type="application/json",
            data=json.dumps({"actor_id": 31}),
        )
        assert resp.status_code == 400
        assert "required" in resp.get_json()["message"].lower()

    def test_duplicate_returns_409(self, client, mock_tmdb, mock_cache, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = {"_id": "31", "name": "Tom Hanks"}

        resp = client.post(
            "/actors",
            content_type="application/json",
            data=json.dumps({"actor_id": 31, "name": "Tom Hanks"}),
        )
        assert resp.status_code == 409
        assert "already exists" in resp.get_json()["message"].lower()

    def test_actor_not_on_tmdb_returns_404(self, client, mock_tmdb, mock_cache, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = None
        mock_tmdb["get_person_details"].return_value = None

        resp = client.post(
            "/actors",
            content_type="application/json",
            data=json.dumps({"actor_id": 99999, "name": "Ghost"}),
        )
        assert resp.status_code == 404

    def test_credits_unavailable_returns_502(self, client, mock_tmdb, mock_cache, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = None
        mock_tmdb["get_person_details"].return_value = {"id": 31, "name": "Tom Hanks"}
        mock_tmdb["get_person_movie_credits"].return_value = None

        resp = client.post(
            "/actors",
            content_type="application/json",
            data=json.dumps({"actor_id": 31, "name": "Tom Hanks"}),
        )
        assert resp.status_code == 502

    def test_successful_save_returns_201(self, client, mock_tmdb, mock_cache, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = None
        mock_tmdb["get_person_details"].return_value = {"id": 31, "name": "Tom Hanks"}
        mock_tmdb["get_person_combined_credits"].return_value = {
            "cast": [
                {"id": 1, "title": "Forrest Gump"},
                {"id": 2, "title": "Cast Away"},
            ]
        }
        mock_actor_repo["save_actor"].return_value = "31"

        resp = client.post(
            "/actors",
            content_type="application/json",
            data=json.dumps({"actor_id": 31, "name": "Tom Hanks"}),
        )
        assert resp.status_code == 201
        data = resp.get_json()
        assert data["success"] is True
        assert data["actor_id"] == "31"
        assert data["total_credits"] == 2
        mock_actor_repo["save_actor_movies"].assert_called_once()


class TestDeleteFavorite:
    """DELETE /actors/<id>"""

    def test_not_found_returns_404(self, client, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = None
        resp = client.delete("/actors/999")
        assert resp.status_code == 404

    def test_successful_delete_returns_204(self, client, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = {"_id": "31", "name": "Tom Hanks"}
        resp = client.delete("/actors/31")
        assert resp.status_code == 204
        assert resp.data == b""
        mock_actor_repo["delete_one"].assert_called_once()


class TestUpdateFavorite:
    """PUT /actors/<id>"""

    def test_missing_body_returns_400(self, client, mock_actor_repo):
        resp = client.put("/actors/31", content_type="application/json", data="{}")
        assert resp.status_code == 400

    def test_empty_name_returns_400(self, client, mock_actor_repo):
        resp = client.put(
            "/actors/31",
            content_type="application/json",
            data=json.dumps({"name": "   "}),
        )
        assert resp.status_code == 400

    def test_actor_not_found_returns_404(self, client, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = None
        resp = client.put(
            "/actors/31",
            content_type="application/json",
            data=json.dumps({"name": "Thomas Hanks"}),
        )
        assert resp.status_code == 404

    def test_successful_update(self, client, mock_actor_repo):
        mock_actor_repo["get_actor"].return_value = {"_id": "31", "name": "Tom Hanks"}
        resp = client.put(
            "/actors/31",
            content_type="application/json",
            data=json.dumps({"name": "Thomas J. Hanks"}),
        )
        assert resp.status_code == 200
        data = resp.get_json()
        assert data["success"] is True
        assert data["name"] == "Thomas J. Hanks"
        mock_actor_repo["update_one"].assert_called_once()
