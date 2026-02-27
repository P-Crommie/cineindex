"""
Pytest configuration and fixtures for CineIndex backend E2E tests.

All external dependencies (MongoDB, Redis, TMDB API) are mocked so tests
run without any infrastructure.
"""
import sys
import os
import pytest
from unittest.mock import MagicMock, patch

# ── Ensure the backend package is importable ──
BACKEND_DIR = os.path.join(os.path.dirname(__file__), os.pardir)
sys.path.insert(0, os.path.abspath(BACKEND_DIR))


# ---------------------------------------------------------------------------
# Patch heavy-weight externals BEFORE importing app.py (which connects to
# MongoDB and Redis at module scope).
# ---------------------------------------------------------------------------

def _patch_externals():
    """Return a dict of started patchers + a mock db reference."""

    # ── MongoDB ──
    mock_client_cls = MagicMock()
    mock_client_instance = MagicMock()
    mock_db = MagicMock()
    mock_client_cls.return_value = mock_client_instance
    mock_client_instance.__getitem__ = MagicMock(return_value=mock_db)
    mock_client_instance.server_info.return_value = {"ok": 1}

    p_mongo = patch("pymongo.MongoClient", mock_client_cls)

    # ── Redis (connection pool) ──
    mock_redis_pool = MagicMock()
    mock_redis_client = MagicMock()
    mock_redis_client.ping.return_value = True

    p_redis_pool = patch("redis.ConnectionPool", return_value=mock_redis_pool)
    p_redis_client = patch("redis.Redis", return_value=mock_redis_client)

    # ── Config: supply a dummy API key so validate() passes ──
    os.environ.setdefault("API_KEY", "test-tmdb-key-000")
    os.environ.setdefault("SECRET_KEY", "test-secret")

    # ── OTel: prevent real providers from initialising during tests ──
    p_telemetry = patch("telemetry.configure_telemetry", lambda app, config: None)

    # Start patches
    p_mongo.start()
    p_redis_pool.start()
    p_redis_client.start()
    p_telemetry.start()

    return {
        "patchers": [p_mongo, p_redis_pool, p_redis_client, p_telemetry],
        "mock_db": mock_db,
        "mock_redis": mock_redis_client,
    }


_ext = _patch_externals()

# NOW it is safe to import app
from app import app as flask_app  # noqa: E402


@pytest.fixture(autouse=True)
def _reset_mocks():
    """Reset call counts between tests."""
    _ext["mock_db"].reset_mock()
    _ext["mock_redis"].reset_mock()
    yield


@pytest.fixture()
def client():
    """Flask test client."""
    flask_app.config["TESTING"] = True
    with flask_app.test_client() as c:
        yield c


@pytest.fixture()
def mock_tmdb():
    """Patch tmdb_service methods for the duration of a test.

    Uses DEFAULT so patch.multiple creates mocks and returns them in the dict.
    """
    from unittest.mock import DEFAULT

    with patch.multiple(
        "app.tmdb_service",
        search_person=DEFAULT,
        extract_actor_summary=DEFAULT,
        get_person_details=DEFAULT,
        get_person_movie_credits=DEFAULT,
        get_person_images=DEFAULT,
        get_trending_people=DEFAULT,
        get_popular_people=DEFAULT,
        get_person_combined_credits=DEFAULT,
        search_movie=DEFAULT,
        get_movie_details=DEFAULT,
        build_image_url=DEFAULT,
    ) as mocks:
        # Set sensible defaults
        for name in mocks:
            mocks[name].return_value = None
        mocks["build_image_url"].side_effect = (
            lambda path, size="w500": f"https://image.tmdb.org/t/p/{size}{path}"
        )
        yield mocks


@pytest.fixture()
def mock_cache():
    """Patch cache_service methods for the duration of a test."""
    from unittest.mock import DEFAULT

    with patch.multiple(
        "app.cache_service",
        get_cached_search=DEFAULT,
        cache_search_result=DEFAULT,
        get_cached_actor_details=DEFAULT,
        cache_actor_details=DEFAULT,
        cache_actor_credits=DEFAULT,
        increment_favorite_count=DEFAULT,
        add_to_popular_actors=DEFAULT,
        get_cache_stats=DEFAULT,
        is_available=DEFAULT,
    ) as mocks:
        # Set sensible defaults
        for name in mocks:
            mocks[name].return_value = None
        mocks["get_cache_stats"].return_value = {
            "connected": True, "total_keys": 42}
        mocks["is_available"].return_value = True
        yield mocks


@pytest.fixture()
def mock_actor_repo():
    """Patch actor_repo methods for the duration of a test."""
    from unittest.mock import DEFAULT

    with patch.multiple(
        "app.actor_repo",
        get_actor=DEFAULT,
        save_actor=DEFAULT,
        save_actor_movies=DEFAULT,
        increment_favorite_count=DEFAULT,
        find_many=DEFAULT,
        get_actor_movies=DEFAULT,
        delete_one=DEFAULT,
        update_one=DEFAULT,
        movies_collection=DEFAULT,
    ) as mocks:
        # Set sensible defaults
        mocks["get_actor"].return_value = None
        mocks["save_actor"].return_value = "12345"
        mocks["find_many"].return_value = []
        mocks["get_actor_movies"].return_value = []
        yield mocks
