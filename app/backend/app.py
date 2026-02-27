from flask import Flask, request, jsonify
from flask_cors import CORS
from pymongo import MongoClient
from opentelemetry import trace, metrics
import logging
import os
import time

# Import configuration
from config import config

# Import services
from services.tmdb_service import tmdb_service, TMDBServiceError
from services.cache_service import cache_service

# Import repositories
from repositories.actor_repository import ActorRepository
from repositories.movie_repository import MovieRepository
from repositories.tv_repository import TVRepository

# Configure the logging
logging.basicConfig(
    filename=config.LOG_FILE,
    level=getattr(logging, config.LOG_LEVEL),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config['SECRET_KEY'] = config.SECRET_KEY

# Enable CORS for all routes
CORS(app, origins=os.getenv('CORS_ALLOWED_ORIGINS', '*'))

# Validate configuration
config_errors = config.validate()
if config_errors:
    for error in config_errors:
        logger.error(f"Configuration error: {error}")
    raise RuntimeError("Invalid configuration. Check logs for details.")

# Initialise OpenTelemetry — must come after app creation so FlaskInstrumentor
# can wrap the app, and after logging.basicConfig so the log handlers exist.
from telemetry import configure_telemetry
configure_telemetry(app, config)

tracer = trace.get_tracer(__name__)

# ── HTTP metrics ─────────────────────────────────────────────────────────────
_meter = metrics.get_meter(__name__)

_http_duration = _meter.create_histogram(
    name='http.server.duration',
    description='Duration of inbound HTTP requests',
    unit='ms',
)

_http_requests = _meter.create_counter(
    name='http.server.request.count',
    description='Total number of inbound HTTP requests',
)


@app.before_request
def _start_timer() -> None:
    request._start_time = time.monotonic()  # type: ignore[attr-defined]


@app.after_request
def _record_http_metrics(response):
    elapsed_ms = (time.monotonic() - getattr(request, '_start_time', time.monotonic())) * 1000
    attrs = {
        'http.method': request.method,
        'http.route': request.path,
        'http.status_code': response.status_code,
    }
    _http_duration.record(elapsed_ms, attrs)
    _http_requests.add(1, attrs)
    return response

# Connect to the MongoDB server
try:
    client = MongoClient(config.MONGODB_URI)
    db = client[config.MONGODB_DATABASE]

    # Test connection
    client.server_info()
    logger.info(f"Connected to MongoDB: {config.MONGODB_DATABASE}")
except Exception as e:
    logger.error(f"Failed to connect to MongoDB: {e}")
    raise

# Initialize repositories
actor_repo = ActorRepository(db)
movie_repo = MovieRepository(db)
tv_repo = TVRepository(db)


@app.route('/health')
def health():
    return jsonify({"status": "Ok"})


# ==================== ACTOR SEARCH API ====================

@app.route('/api/v1/actors/search', methods=['GET'])
def api_search_actor():
    """Search for an actor by name."""
    try:
        query = request.args.get('query', '').strip()

        if not query:
            return jsonify({"success": False, "message": "Query parameter required"}), 400

        if len(query) > 100:
            return jsonify({"success": False, "message": "Search query too long"}), 400

        span = trace.get_current_span()
        span.set_attribute("actor.search.query", query)

        # Check cache first
        cached_result = cache_service.get_cached_search(query)
        if cached_result:
            logger.debug(f"Cache hit for search: {query}")
            span.set_attribute("actor.search.cache_hit", True)
            return jsonify({"success": True, "data": cached_result, "cached": True})

        span.set_attribute("actor.search.cache_hit", False)

        # Call TMDB API
        search_results = tmdb_service.search_person(query)

        if not search_results or not search_results.get('results'):
            return jsonify({"success": False, "message": "Actor not found"}), 404

        first_result = search_results['results'][0]
        actor = tmdb_service.extract_actor_summary(first_result)
        span.set_attribute("actor.search.result_name", actor.get('name', ''))

        # Cache the result
        cache_service.cache_search_result(query, actor)

        return jsonify({"success": True, "data": actor, "cached": False})

    except TMDBServiceError as ex:
        logger.error(f"TMDB API error in search: {ex}")
        return jsonify({"success": False, "message": "Service temporarily unavailable"}), 502
    except Exception as ex:
        logger.error(f"Unexpected error in search: {ex}")
        return jsonify({"success": False, "message": "An unexpected error occurred"}), 500


# ==================== FAVORITES (ACTORS) CRUD ====================

@app.route('/actors', methods=['GET', 'POST'])
def actors():

    try:
        if request.method == 'POST':
            data_json = request.get_json()
            if not data_json:
                return jsonify({"success": False, "message": "Invalid request body"}), 400

            actor_id = data_json.get('actor_id')
            name = data_json.get('name')

            if not actor_id or not name:
                return jsonify({"success": False, "message": "actor_id and name are required"}), 400

            actor_id_str = str(actor_id)

            span = trace.get_current_span()
            span.set_attribute("actor.id", actor_id_str)
            span.set_attribute("favorite.entity_type", "actor")

            actor_exists = actor_repo.get_actor(actor_id_str)
            if actor_exists:
                return jsonify({
                    "success": False,
                    "message": "Actor already exists in your favorite list",
                    "actor_id": actor_id_str
                }), 409

            actor_details = tmdb_service.get_person_details(actor_id)
            if not actor_details:
                return jsonify({"success": False, "message": "Actor not found on TMDB"}), 404

            combined_credits = tmdb_service.get_person_combined_credits(actor_id)
            if not combined_credits:
                return jsonify({"success": False, "message": "Failed to fetch actor credits"}), 502

            saved_actor_id = actor_repo.save_actor(actor_details)

            credits = combined_credits.get('cast', [])
            actor_repo.save_actor_movies(saved_actor_id, credits)

            actor_repo.increment_favorite_count(saved_actor_id)
            cache_service.increment_favorite_count(int(actor_id))
            cache_service.add_to_popular_actors(int(actor_id), score=5.0)

            cache_service.cache_actor_details(actor_id, actor_details)
            cache_service.cache_actor_credits(actor_id, combined_credits)

            return jsonify({
                "success": True,
                "actor_id": saved_actor_id,
                "total_credits": len(credits)
            }), 201

        elif request.method == 'GET':
            actors_list = actor_repo.find_many(
                {}, limit=100, sort=[("favorited_count", -1)])

            formatted_actors = []
            for actor in actors_list:
                movies = actor_repo.get_actor_movies(actor["_id"])
                formatted_actors.append({
                    "_id": actor["_id"],
                    "actor_data": {
                        "name": actor.get("name"),
                        "profile_path": actor.get("profile_path"),
                        "popularity": actor.get("popularity"),
                        "biography": actor.get("biography"),
                        "birthday": actor.get("birthday"),
                        "place_of_birth": actor.get("place_of_birth"),
                    },
                    "movie_credits": movies,
                    "favorited_count": actor.get("favorited_count", 0),
                    "total_movies": len(movies)
                })

            return jsonify({
                "success": True,
                "data": formatted_actors,
                "count": len(formatted_actors)
            })

    except TMDBServiceError as ex:
        logger.error(f"TMDB API error: {ex}")
        return jsonify({"success": False, "message": "External service error"}), 502
    except Exception as ex:
        logger.error(f"Unexpected error in /actors: {ex}")
        return jsonify({"success": False, "message": "Internal server error"}), 500


@app.route('/actors/<string:actor_id>', methods=['DELETE', 'PUT'])
def actor_detail(actor_id):

    try:
        if request.method == 'DELETE':
            actor = actor_repo.get_actor(actor_id)
            if not actor:
                return jsonify({"success": False, "message": "Actor not found"}), 404

            actor_repo.delete_one({"_id": actor_id})
            actor_repo.movies_collection.delete_many({"actor_id": actor_id})

            return '', 204

        elif request.method == 'PUT':
            data_json = request.get_json()
            if not data_json:
                return jsonify({"success": False, "message": "Invalid request body"}), 400

            name = data_json.get('name', '').strip()
            if not name:
                return jsonify({"success": False, "message": "Name is required"}), 400

            actor = actor_repo.get_actor(actor_id)
            if not actor:
                return jsonify({"success": False, "message": "Actor not found"}), 404

            actor_repo.update_one(
                {"_id": actor_id},
                {"$set": {"name": name}}
            )

            return jsonify({"success": True, "actor_id": actor_id, "name": name})

    except Exception as ex:
        logger.error(f"Error in actor_detail {actor_id}: {ex}")
        return jsonify({"success": False, "message": "Internal server error"}), 500


# ==================== API v1 ENDPOINTS ====================

@app.route('/api/v1/actors/<string:actor_id>/details')
def api_actor_details(actor_id):
    """Get comprehensive actor details with biography, external IDs, etc."""
    try:
        cached = cache_service.get_cached_actor_details(int(actor_id))
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        actor_details = tmdb_service.get_person_details(int(actor_id))
        if not actor_details:
            return jsonify({"success": False, "message": "Actor not found"}), 404

        cache_service.cache_actor_details(int(actor_id), actor_details)

        return jsonify({"success": True, "data": actor_details, "cached": False})

    except TMDBServiceError as e:
        logger.error(f"TMDB error fetching actor details: {e}")
        return jsonify({"success": False, "message": "Service error"}), 502
    except Exception as e:
        logger.error(f"Error in actor details: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/actors/<string:actor_id>/images')
def api_actor_images(actor_id):
    """Get actor profile images gallery."""
    try:
        images = tmdb_service.get_person_images(int(actor_id))
        if not images:
            return jsonify({"success": False, "message": "Images not found"}), 404

        profiles = images.get('profiles', [])
        for profile in profiles:
            profile['url'] = tmdb_service.build_image_url(
                profile.get('file_path'), 'w342')
            profile['original_url'] = tmdb_service.build_image_url(
                profile.get('file_path'), 'original')

        return jsonify({"success": True, "data": {"profiles": profiles}})

    except TMDBServiceError as e:
        return jsonify({"success": False, "message": "Service error"}), 502
    except Exception as e:
        logger.error(f"Error fetching images: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/trending/actors')
def api_trending_actors():
    """Get trending actors."""
    try:
        time_window = request.args.get('time_window', 'week')

        trending = tmdb_service.get_trending_people(time_window)
        if not trending:
            return jsonify({"success": False, "message": "Failed to fetch trending"}), 502

        results = trending.get('results', [])

        for person in results:
            person['profile_url'] = tmdb_service.build_image_url(
                person.get('profile_path'), 'w185')

        return jsonify({
            "success": True,
            "time_window": time_window,
            "data": results
        })

    except Exception as e:
        logger.error(f"Error fetching trending: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/popular/actors')
def api_popular_actors():
    """Get popular actors from TMDB."""
    try:
        page = int(request.args.get('page', 1))

        popular = tmdb_service.get_popular_people(page)
        if not popular:
            return jsonify({"success": False, "message": "Failed to fetch popular actors"}), 502

        results = popular.get('results', [])

        for person in results:
            person['profile_url'] = tmdb_service.build_image_url(
                person.get('profile_path'), 'w185')

        return jsonify({
            "success": True,
            "page": page,
            "total_pages": popular.get('total_pages'),
            "data": results
        })

    except Exception as e:
        logger.error(f"Error fetching popular actors: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/cache/stats')
def api_cache_stats():
    """Get cache statistics."""
    try:
        stats = cache_service.get_cache_stats()
        return jsonify({"success": True, "data": stats})
    except Exception as e:
        logger.error(f"Error fetching cache stats: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/movies/search')
def api_search_movies():
    """Search for movies."""
    try:
        query = request.args.get('query', '').strip()
        if not query:
            return jsonify({"success": False, "message": "Query required"}), 400

        page = int(request.args.get('page', 1))
        year = request.args.get('year')

        results = tmdb_service.search_movie(query, page, year)
        if not results:
            return jsonify({"success": False, "message": "No results found"}), 404

        return jsonify({"success": True, "data": results})

    except Exception as e:
        logger.error(f"Error searching movies: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/movies/<int:movie_id>')
def api_movie_details(movie_id):
    """Get detailed movie information."""
    try:
        span = trace.get_current_span()
        span.set_attribute("movie.id", movie_id)

        movie = tmdb_service.get_movie_details(movie_id)
        if not movie:
            return jsonify({"success": False, "message": "Movie not found"}), 404

        span.set_attribute("movie.title", movie.get('title', ''))
        return jsonify({"success": True, "data": movie})

    except Exception as e:
        logger.error(f"Error fetching movie details: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== TRENDING MOVIES ====================

@app.route('/api/v1/trending/movies')
def api_trending_movies():
    """Get trending movies."""
    try:
        time_window = request.args.get('time_window', 'week')
        cached = cache_service.get(f"trending:movies:{time_window}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        trending = tmdb_service.get_trending_movies(time_window)
        if not trending:
            return jsonify({"success": False, "message": "Failed to fetch trending movies"}), 502

        results = trending.get('results', [])
        for movie in results:
            movie['poster_url'] = tmdb_service.build_image_url(movie.get('poster_path'), 'w342')

        cache_service.set(f"trending:movies:{time_window}", results, ttl=config.CACHE_TTL_TRENDING)
        return jsonify({"success": True, "time_window": time_window, "data": results, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching trending movies: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/movies/now-playing')
def api_now_playing():
    """Get movies currently in theaters."""
    try:
        page = int(request.args.get('page', 1))
        cached = cache_service.get(f"movies:now_playing:{page}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_now_playing(page)
        if not result:
            return jsonify({"success": False, "message": "Failed to fetch now playing"}), 502

        cache_service.set(f"movies:now_playing:{page}", result, ttl=config.CACHE_TTL_TRENDING)
        return jsonify({"success": True, "data": result, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching now playing: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/movies/upcoming')
def api_upcoming_movies():
    """Get upcoming movies."""
    try:
        page = int(request.args.get('page', 1))
        cached = cache_service.get(f"movies:upcoming:{page}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_upcoming_movies(page)
        if not result:
            return jsonify({"success": False, "message": "Failed to fetch upcoming"}), 502

        cache_service.set(f"movies:upcoming:{page}", result, ttl=config.CACHE_TTL_TRENDING)
        return jsonify({"success": True, "data": result, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching upcoming movies: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/movies/popular')
def api_popular_movies():
    """Get popular movies."""
    try:
        page = int(request.args.get('page', 1))
        cached = cache_service.get(f"movies:popular:{page}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_popular_movies(page)
        if not result:
            return jsonify({"success": False, "message": "Failed to fetch popular movies"}), 502

        cache_service.set(f"movies:popular:{page}", result, ttl=config.CACHE_TTL_POPULAR)
        return jsonify({"success": True, "data": result, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching popular movies: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== GENRES & DISCOVER ====================

@app.route('/api/v1/genres/movies')
def api_movie_genres():
    """Get list of movie genres."""
    try:
        cached = cache_service.get("genres:movies")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_movie_genres()
        if not result:
            return jsonify({"success": False, "message": "Failed to fetch genres"}), 502

        genres = result.get('genres', [])
        cache_service.set("genres:movies", genres, ttl=config.CACHE_TTL_ACTOR_DETAILS)
        return jsonify({"success": True, "data": genres, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching genres: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/discover/movies')
def api_discover_movies():
    """Discover movies by genre."""
    try:
        genre_id = request.args.get('genre_id', '')
        page = int(request.args.get('page', 1))

        if not genre_id:
            return jsonify({"success": False, "message": "genre_id required"}), 400

        cached = cache_service.get(f"discover:movies:genre:{genre_id}:page:{page}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.discover_movies(with_genres=genre_id, page=page, sort_by='popularity.desc')
        if not result:
            return jsonify({"success": False, "message": "Failed to discover movies"}), 502

        cache_service.set(f"discover:movies:genre:{genre_id}:page:{page}", result, ttl=config.CACHE_TTL_TRENDING)
        return jsonify({"success": True, "data": result, "cached": False})

    except Exception as e:
        logger.error(f"Error discovering movies: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== MULTI SEARCH ====================

@app.route('/api/v1/search/multi')
def api_search_multi():
    """Search across movies, TV shows, and people."""
    try:
        query = request.args.get('query', '').strip()
        if not query:
            return jsonify({"success": False, "message": "Query required"}), 400

        page = int(request.args.get('page', 1))

        result = tmdb_service.search_multi(query, page)
        if not result:
            return jsonify({"success": False, "message": "No results found"}), 404

        results = result.get('results', [])
        for item in results:
            if item.get('media_type') == 'person':
                item['profile_url'] = tmdb_service.build_image_url(item.get('profile_path'), 'w185')
            else:
                item['poster_url'] = tmdb_service.build_image_url(item.get('poster_path'), 'w342')

        return jsonify({"success": True, "data": {
            "results": results,
            "page": result.get('page'),
            "total_pages": result.get('total_pages'),
            "total_results": result.get('total_results'),
        }})

    except Exception as e:
        logger.error(f"Error in multi search: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== ACTOR FILMOGRAPHY ====================

@app.route('/api/v1/actors/<string:actor_id>/filmography')
def api_actor_filmography(actor_id):
    """Get full movie and TV filmography for an actor."""
    try:
        cached = cache_service.get(f"actor:filmography:{actor_id}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        movie_credits = tmdb_service.get_person_movie_credits(int(actor_id))
        tv_credits = tmdb_service.get_person_tv_credits(int(actor_id))

        if movie_credits is None and tv_credits is None:
            return jsonify({"success": False, "message": "Actor not found"}), 404

        data = {
            "movie_credits": movie_credits or {"cast": [], "crew": []},
            "tv_credits": tv_credits or {"cast": [], "crew": []},
        }

        cache_service.set(f"actor:filmography:{actor_id}", data, ttl=config.CACHE_TTL_ACTOR_DETAILS)
        return jsonify({"success": True, "data": data, "cached": False})

    except TMDBServiceError as e:
        logger.error(f"TMDB error fetching filmography: {e}")
        return jsonify({"success": False, "message": "Service error"}), 502
    except Exception as e:
        logger.error(f"Error fetching filmography: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== MOVIE REVIEWS ====================

@app.route('/api/v1/movies/<int:movie_id>/reviews')
def api_movie_reviews(movie_id):
    """Get reviews for a movie."""
    try:
        cached = cache_service.get(f"movie:reviews:{movie_id}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_movie_reviews(movie_id)
        if not result:
            return jsonify({"success": True, "data": [], "cached": False})

        reviews = result.get('results', [])
        cache_service.set(f"movie:reviews:{movie_id}", reviews, ttl=config.CACHE_TTL_ACTOR_DETAILS)
        return jsonify({"success": True, "data": reviews, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching movie reviews: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== TV ENDPOINTS ====================

@app.route('/api/v1/trending/tv')
def api_trending_tv():
    """Get trending TV shows."""
    try:
        time_window = request.args.get('time_window', 'week')
        cached = cache_service.get(f"trending:tv:{time_window}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        trending = tmdb_service.get_trending_tv(time_window)
        if not trending:
            return jsonify({"success": False, "message": "Failed to fetch trending TV"}), 502

        results = trending.get('results', [])
        for show in results:
            show['poster_url'] = tmdb_service.build_image_url(show.get('poster_path'), 'w342')

        cache_service.set(f"trending:tv:{time_window}", results, ttl=config.CACHE_TTL_TRENDING)
        return jsonify({"success": True, "time_window": time_window, "data": results, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching trending TV: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/tv/popular')
def api_popular_tv():
    """Get popular TV shows."""
    try:
        page = int(request.args.get('page', 1))
        cached = cache_service.get(f"tv:popular:{page}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_popular_tv(page)
        if not result:
            return jsonify({"success": False, "message": "Failed to fetch popular TV"}), 502

        results = result.get('results', [])
        for show in results:
            show['poster_url'] = tmdb_service.build_image_url(show.get('poster_path'), 'w342')

        data = {
            "results": results,
            "page": result.get('page'),
            "total_pages": result.get('total_pages'),
        }
        cache_service.set(f"tv:popular:{page}", data, ttl=config.CACHE_TTL_POPULAR)
        return jsonify({"success": True, "data": data, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching popular TV: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/tv/search')
def api_search_tv():
    """Search for TV shows."""
    try:
        query = request.args.get('query', '').strip()
        if not query:
            return jsonify({"success": False, "message": "Query required"}), 400

        page = int(request.args.get('page', 1))
        result = tmdb_service.search_tv(query, page)
        if not result:
            return jsonify({"success": False, "message": "No results found"}), 404

        return jsonify({"success": True, "data": result})

    except Exception as e:
        logger.error(f"Error searching TV: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== FAVORITE MOVIES CRUD ====================

@app.route('/movies', methods=['GET', 'POST'])
def favorite_movies():
    try:
        if request.method == 'POST':
            data_json = request.get_json()
            if not data_json:
                return jsonify({"success": False, "message": "Invalid request body"}), 400

            movie_id = data_json.get('movie_id')
            if not movie_id:
                return jsonify({"success": False, "message": "movie_id is required"}), 400

            movie_id_str = str(movie_id)

            span = trace.get_current_span()
            span.set_attribute("movie.id", movie_id_str)
            span.set_attribute("favorite.entity_type", "movie")

            if movie_repo.get_movie(movie_id_str):
                return jsonify({
                    "success": False,
                    "message": "Movie already exists in your favorites",
                    "movie_id": movie_id_str
                }), 409

            movie_details = tmdb_service.get_movie_details(int(movie_id))
            if not movie_details:
                return jsonify({"success": False, "message": "Movie not found on TMDB"}), 404

            saved_id = movie_repo.save_movie(movie_details)
            return jsonify({"success": True, "movie_id": saved_id}), 201

        elif request.method == 'GET':
            movies = movie_repo.get_all()
            return jsonify({"success": True, "data": movies, "count": len(movies)})

    except TMDBServiceError as ex:
        logger.error(f"TMDB API error in favorite movies: {ex}")
        return jsonify({"success": False, "message": "External service error"}), 502
    except Exception as ex:
        logger.error(f"Error in favorite_movies: {ex}")
        return jsonify({"success": False, "message": "Internal server error"}), 500


@app.route('/movies/<string:movie_id>', methods=['DELETE'])
def favorite_movie_detail(movie_id):
    try:
        movie = movie_repo.get_movie(movie_id)
        if not movie:
            return jsonify({"success": False, "message": "Movie not found"}), 404

        movie_repo.delete_movie(movie_id)
        return '', 204

    except Exception as ex:
        logger.error(f"Error deleting movie {movie_id}: {ex}")
        return jsonify({"success": False, "message": "Internal server error"}), 500


# ==================== TV DETAILS / GENRES / DISCOVER ====================

@app.route('/api/v1/tv/<int:tv_id>')
def api_tv_details(tv_id):
    """Get detailed TV show information."""
    try:
        span = trace.get_current_span()
        span.set_attribute("tv.id", tv_id)

        cached = cache_service.get(f"tv:details:{tv_id}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        tv = tmdb_service.get_tv_details(tv_id)
        if not tv:
            return jsonify({"success": False, "message": "TV show not found"}), 404

        span.set_attribute("tv.name", tv.get('name', ''))
        cache_service.set(f"tv:details:{tv_id}", tv, ttl=config.CACHE_TTL_ACTOR_DETAILS)
        return jsonify({"success": True, "data": tv, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching TV details: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/genres/tv')
def api_tv_genres():
    """Get list of TV genres."""
    try:
        cached = cache_service.get("genres:tv")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.get_tv_genres()
        if not result:
            return jsonify({"success": False, "message": "Failed to fetch TV genres"}), 502

        genres = result.get('genres', [])
        cache_service.set("genres:tv", genres, ttl=config.CACHE_TTL_ACTOR_DETAILS)
        return jsonify({"success": True, "data": genres, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching TV genres: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/discover/tv')
def api_discover_tv():
    """Discover TV shows by genre."""
    try:
        genre_id = request.args.get('genre_id', '')
        page = int(request.args.get('page', 1))

        if not genre_id:
            return jsonify({"success": False, "message": "genre_id required"}), 400

        cached = cache_service.get(f"discover:tv:genre:{genre_id}:page:{page}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service.discover_tv(with_genres=genre_id, page=page, sort_by='popularity.desc')
        if not result:
            return jsonify({"success": False, "message": "Failed to discover TV shows"}), 502

        cache_service.set(f"discover:tv:genre:{genre_id}:page:{page}", result, ttl=config.CACHE_TTL_TRENDING)
        return jsonify({"success": True, "data": result, "cached": False})

    except Exception as e:
        logger.error(f"Error discovering TV shows: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


@app.route('/api/v1/tv/<int:tv_id>/reviews')
def api_tv_reviews(tv_id):
    """Get reviews for a TV show."""
    try:
        cached = cache_service.get(f"tv:reviews:{tv_id}")
        if cached:
            return jsonify({"success": True, "data": cached, "cached": True})

        result = tmdb_service._make_request(f"/tv/{tv_id}/reviews")
        if not result:
            return jsonify({"success": True, "data": [], "cached": False})

        reviews = result.get('results', [])
        cache_service.set(f"tv:reviews:{tv_id}", reviews, ttl=config.CACHE_TTL_ACTOR_DETAILS)
        return jsonify({"success": True, "data": reviews, "cached": False})

    except Exception as e:
        logger.error(f"Error fetching TV reviews: {e}")
        return jsonify({"success": False, "message": "Internal error"}), 500


# ==================== FAVORITE TV SHOWS CRUD ====================

@app.route('/tv-shows', methods=['GET', 'POST'])
def favorite_tv_shows():
    try:
        if request.method == 'POST':
            data_json = request.get_json()
            if not data_json:
                return jsonify({"success": False, "message": "Invalid request body"}), 400

            tv_id = data_json.get('tv_id')
            if not tv_id:
                return jsonify({"success": False, "message": "tv_id is required"}), 400

            tv_id_str = str(tv_id)

            span = trace.get_current_span()
            span.set_attribute("tv.id", tv_id_str)
            span.set_attribute("favorite.entity_type", "tv_show")

            if tv_repo.get_show(tv_id_str):
                return jsonify({
                    "success": False,
                    "message": "TV show already exists in your favorites",
                    "tv_id": tv_id_str
                }), 409

            tv_details = tmdb_service.get_tv_details(int(tv_id))
            if not tv_details:
                return jsonify({"success": False, "message": "TV show not found on TMDB"}), 404

            saved_id = tv_repo.save_show(tv_details)
            return jsonify({"success": True, "tv_id": saved_id}), 201

        elif request.method == 'GET':
            shows = tv_repo.get_all()
            return jsonify({"success": True, "data": shows, "count": len(shows)})

    except TMDBServiceError as ex:
        logger.error(f"TMDB API error in favorite TV shows: {ex}")
        return jsonify({"success": False, "message": "External service error"}), 502
    except Exception as ex:
        logger.error(f"Error in favorite_tv_shows: {ex}")
        return jsonify({"success": False, "message": "Internal server error"}), 500


@app.route('/tv-shows/<string:tv_id>', methods=['DELETE'])
def favorite_tv_show_detail(tv_id):
    try:
        show = tv_repo.get_show(tv_id)
        if not show:
            return jsonify({"success": False, "message": "TV show not found"}), 404

        tv_repo.delete_show(tv_id)
        return '', 204

    except Exception as ex:
        logger.error(f"Error deleting TV show {tv_id}: {ex}")
        return jsonify({"success": False, "message": "Internal server error"}), 500


PORT = config.APP_PORT
if __name__ == '__main__':
    logger.info(f"Starting CineIndex application on port {PORT}")
    logger.info(f"Redis available: {cache_service.is_available()}")
    app.run(host="0.0.0.0", port=PORT, debug=config.DEBUG)
