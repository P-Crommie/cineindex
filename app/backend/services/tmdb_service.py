"""TMDB API service for fetching actor and movie data."""
import requests
import logging
from typing import Optional, Dict, Any, List
from opentelemetry import trace
from opentelemetry.trace import SpanKind, StatusCode
from config import config

logger = logging.getLogger(__name__)


class TMDBServiceError(Exception):
    """Custom exception for TMDB service errors."""
    pass


class TMDBService:
    """Service for interacting with TMDB API."""

    def __init__(self):
        self.base_url = config.TMDB_BASE_URL
        self.api_key = config.TMDB_API_KEY
        self.timeout = config.TMDB_REQUEST_TIMEOUT
        self.session = requests.Session()
        self._tracer = trace.get_tracer(__name__)

    def _make_request(self, endpoint: str, params: Optional[Dict] = None) -> Dict[str, Any]:
        """
        Make a request to TMDB API with error handling.

        Args:
            endpoint: API endpoint (e.g., '/search/person')
            params: Query parameters

        Returns:
            JSON response as dictionary

        Raises:
            TMDBServiceError: If request fails
        """
        if params is None:
            params = {}

        params['api_key'] = self.api_key
        url = f"{self.base_url}{endpoint}"

        with self._tracer.start_as_current_span(
            f"tmdb{endpoint}",
            kind=SpanKind.CLIENT,
        ) as span:
            span.set_attribute("tmdb.endpoint", endpoint)

            try:
                response = self.session.get(
                    url, params=params, timeout=self.timeout)

                span.set_attribute("http.response.status_code", response.status_code)

                if response.status_code == 401:
                    raise TMDBServiceError("Invalid API key")
                elif response.status_code == 404:
                    return None
                elif response.status_code != 200:
                    raise TMDBServiceError(
                        f"TMDB API returned status {response.status_code}")

                return response.json()

            except requests.exceptions.Timeout as e:
                logger.error(f"Timeout fetching {endpoint}")
                span.record_exception(e)
                span.set_status(StatusCode.ERROR, "Request timed out")
                raise TMDBServiceError("Request timed out")
            except requests.exceptions.RequestException as e:
                logger.error(f"Request failed for {endpoint}: {e}")
                span.record_exception(e)
                span.set_status(StatusCode.ERROR, str(e))
                raise TMDBServiceError("Failed to connect to TMDB API")
            except TMDBServiceError as e:
                span.set_status(StatusCode.ERROR, str(e))
                raise

    # ==================== PERSON/ACTOR ENDPOINTS ====================

    def search_person(self, query: str, page: int = 1) -> Optional[Dict[str, Any]]:
        """
        Search for a person by name.

        Args:
            query: Search query (actor name)
            page: Page number for pagination

        Returns:
            Search results with list of people
        """
        if not query or not query.strip():
            return None

        endpoint = "/search/person"
        params = {"query": query.strip(), "page": page}

        return self._make_request(endpoint, params)

    def get_person_details(self, person_id: int) -> Optional[Dict[str, Any]]:
        """
        Get detailed information about a person.

        Includes: biography, birthday, deathday, place_of_birth, 
                 profile_path, known_for_department, popularity

        Args:
            person_id: TMDB person ID

        Returns:
            Person details dictionary
        """
        endpoint = f"/person/{person_id}"
        params = {"append_to_response": "external_ids"}

        return self._make_request(endpoint, params)

    def get_person_movie_credits(self, person_id: int) -> Optional[Dict[str, Any]]:
        """
        Get movie credits for a person.

        Args:
            person_id: TMDB person ID

        Returns:
            Dictionary with 'cast' and 'crew' arrays
        """
        endpoint = f"/person/{person_id}/movie_credits"
        return self._make_request(endpoint)

    def get_person_tv_credits(self, person_id: int) -> Optional[Dict[str, Any]]:
        """
        Get TV credits for a person.

        Args:
            person_id: TMDB person ID

        Returns:
            Dictionary with 'cast' and 'crew' arrays
        """
        endpoint = f"/person/{person_id}/tv_credits"
        return self._make_request(endpoint)

    def get_person_combined_credits(self, person_id: int) -> Optional[Dict[str, Any]]:
        """
        Get combined movie and TV credits for a person.

        Args:
            person_id: TMDB person ID

        Returns:
            Dictionary with 'cast' and 'crew' arrays (movies + TV)
        """
        endpoint = f"/person/{person_id}/combined_credits"
        return self._make_request(endpoint)

    def get_person_images(self, person_id: int) -> Optional[Dict[str, Any]]:
        """
        Get profile images for a person.

        Args:
            person_id: TMDB person ID

        Returns:
            Dictionary with 'profiles' array of image objects
        """
        endpoint = f"/person/{person_id}/images"
        return self._make_request(endpoint)

    def get_person_external_ids(self, person_id: int) -> Optional[Dict[str, Any]]:
        """
        Get external IDs for a person (IMDb, Instagram, Twitter, Facebook).

        Args:
            person_id: TMDB person ID

        Returns:
            Dictionary with external IDs
        """
        endpoint = f"/person/{person_id}/external_ids"
        return self._make_request(endpoint)

    def get_popular_people(self, page: int = 1) -> Optional[Dict[str, Any]]:
        """
        Get list of popular people.

        Args:
            page: Page number

        Returns:
            Dictionary with 'results' array of popular people
        """
        endpoint = "/person/popular"
        params = {"page": page}
        return self._make_request(endpoint, params)

    # ==================== MOVIE ENDPOINTS ====================

    def get_movie_details(self, movie_id: int) -> Optional[Dict[str, Any]]:
        """
        Get detailed information about a movie.

        Args:
            movie_id: TMDB movie ID

        Returns:
            Movie details dictionary
        """
        endpoint = f"/movie/{movie_id}"
        params = {
            "append_to_response": "videos,images,credits,keywords,recommendations,similar,watch/providers,external_ids"
        }
        return self._make_request(endpoint, params)

    def search_movie(self, query: str, page: int = 1, year: Optional[int] = None) -> Optional[Dict[str, Any]]:
        """
        Search for movies by title.

        Args:
            query: Movie title search query
            page: Page number
            year: Optional year filter

        Returns:
            Search results with list of movies
        """
        endpoint = "/search/movie"
        params = {"query": query, "page": page}
        if year:
            params["year"] = year

        return self._make_request(endpoint, params)

    def get_trending_movies(self, time_window: str = "week") -> Optional[Dict[str, Any]]:
        """
        Get trending movies.

        Args:
            time_window: 'day' or 'week'

        Returns:
            Dictionary with 'results' array of trending movies
        """
        endpoint = f"/trending/movie/{time_window}"
        return self._make_request(endpoint)

    def get_trending_people(self, time_window: str = "week") -> Optional[Dict[str, Any]]:
        """
        Get trending people/actors.

        Args:
            time_window: 'day' or 'week'

        Returns:
            Dictionary with 'results' array of trending people
        """
        endpoint = f"/trending/person/{time_window}"
        return self._make_request(endpoint)

    def get_now_playing(self, page: int = 1, region: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Get movies currently in theaters.

        Args:
            page: Page number
            region: Optional region code (e.g., 'US')

        Returns:
            Dictionary with 'results' array of movies
        """
        endpoint = "/movie/now_playing"
        params = {"page": page}
        if region:
            params["region"] = region

        return self._make_request(endpoint, params)

    def get_popular_movies(self, page: int = 1) -> Optional[Dict[str, Any]]:
        """
        Get popular movies.

        Args:
            page: Page number

        Returns:
            Dictionary with 'results' array of movies
        """
        endpoint = "/movie/popular"
        params = {"page": page}
        return self._make_request(endpoint, params)

    def get_top_rated_movies(self, page: int = 1) -> Optional[Dict[str, Any]]:
        """
        Get top rated movies.

        Args:
            page: Page number

        Returns:
            Dictionary with 'results' array of movies
        """
        endpoint = "/movie/top_rated"
        params = {"page": page}
        return self._make_request(endpoint, params)

    def get_upcoming_movies(self, page: int = 1, region: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Get upcoming movies.

        Args:
            page: Page number
            region: Optional region code

        Returns:
            Dictionary with 'results' array of movies
        """
        endpoint = "/movie/upcoming"
        params = {"page": page}
        if region:
            params["region"] = region

        return self._make_request(endpoint, params)

    def discover_movies(self, **filters) -> Optional[Dict[str, Any]]:
        """
        Discover movies with filters.

        Args:
            **filters: Keyword arguments for filtering
                      (genre, year, rating, actor, etc.)

        Common filters:
            - with_genres: Genre IDs (comma-separated)
            - primary_release_year: Year
            - vote_average.gte: Minimum rating
            - with_cast: Actor IDs (comma-separated)
            - sort_by: Sort order (e.g., 'popularity.desc')

        Returns:
            Dictionary with 'results' array of movies
        """
        endpoint = "/discover/movie"
        return self._make_request(endpoint, filters)

    # ==================== TV ENDPOINTS ====================

    def get_trending_tv(self, time_window: str = "week") -> Optional[Dict[str, Any]]:
        """Get trending TV shows."""
        endpoint = f"/trending/tv/{time_window}"
        return self._make_request(endpoint)

    def get_popular_tv(self, page: int = 1) -> Optional[Dict[str, Any]]:
        """Get popular TV shows."""
        endpoint = "/tv/popular"
        params = {"page": page}
        return self._make_request(endpoint, params)

    def search_tv(self, query: str, page: int = 1) -> Optional[Dict[str, Any]]:
        """Search for TV shows by title."""
        if not query or not query.strip():
            return None
        endpoint = "/search/tv"
        params = {"query": query.strip(), "page": page}
        return self._make_request(endpoint, params)

    def get_tv_details(self, tv_id: int) -> Optional[Dict[str, Any]]:
        """Get detailed TV show information with credits, recommendations, and watch providers."""
        endpoint = f"/tv/{tv_id}"
        params = {"append_to_response": "credits,recommendations,watch/providers"}
        return self._make_request(endpoint, params)

    def get_tv_genres(self) -> Optional[Dict[str, Any]]:
        """Get list of TV genres."""
        endpoint = "/genre/tv/list"
        return self._make_request(endpoint)

    def discover_tv(self, **filters) -> Optional[Dict[str, Any]]:
        """Discover TV shows with filters (e.g. with_genres, sort_by)."""
        endpoint = "/discover/tv"
        return self._make_request(endpoint, filters)

    # ==================== MULTI SEARCH ====================

    def search_multi(self, query: str, page: int = 1) -> Optional[Dict[str, Any]]:
        """Search across movies, TV shows, and people."""
        if not query or not query.strip():
            return None
        endpoint = "/search/multi"
        params = {"query": query.strip(), "page": page}
        return self._make_request(endpoint, params)

    # ==================== MOVIE REVIEW ENDPOINTS ====================

    def get_movie_reviews(self, movie_id: int) -> Optional[Dict[str, Any]]:
        """Get reviews for a movie."""
        endpoint = f"/movie/{movie_id}/reviews"
        return self._make_request(endpoint)

    # ==================== GENRE ENDPOINTS ====================

    def get_movie_genres(self) -> Optional[Dict[str, Any]]:
        """
        Get list of movie genres.

        Returns:
            Dictionary with 'genres' array
        """
        endpoint = "/genre/movie/list"
        return self._make_request(endpoint)

    # ==================== CONFIGURATION ====================

    def get_configuration(self) -> Optional[Dict[str, Any]]:
        """
        Get API configuration including image base URLs.

        Returns:
            Configuration dictionary
        """
        endpoint = "/configuration"
        return self._make_request(endpoint)

    # ==================== HELPER METHODS ====================

    def build_image_url(self, file_path: Optional[str], size: str = "original") -> Optional[str]:
        """
        Build full image URL from file path.

        Args:
            file_path: Image file path from TMDB
            size: Image size (w185, w342, w500, original, etc.)

        Returns:
            Full image URL or None
        """
        if not file_path:
            return None

        return f"{config.TMDB_IMAGE_BASE_URL}/{size}{file_path}"

    def extract_actor_summary(self, person_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Extract summary information from person search results.

        Args:
            person_data: Person object from search results

        Returns:
            Simplified actor dictionary
        """
        return {
            'id': person_data.get('id'),
            'name': person_data.get('name'),
            'profile_path': person_data.get('profile_path'),
            'profile_url': self.build_image_url(person_data.get('profile_path'), 'w185'),
            'known_for_department': person_data.get('known_for_department'),
            'popularity': person_data.get('popularity'),
            'known_for': person_data.get('known_for', [])
        }


# Create singleton instance
tmdb_service = TMDBService()
