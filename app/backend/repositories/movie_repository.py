"""Movie repository for favorite movie database operations."""
from datetime import datetime
from typing import Optional, Dict, Any, List
from pymongo import IndexModel, ASCENDING, DESCENDING
from .base_repository import BaseRepository
import logging

logger = logging.getLogger(__name__)


class MovieRepository(BaseRepository):
    """Repository for favorite movie data operations."""

    def __init__(self, db):
        super().__init__(db, "favorite_movies")
        self._ensure_indexes()

    def _ensure_indexes(self):
        """Create necessary indexes for performance."""
        try:
            indexes = [
                IndexModel([("movie_id", ASCENDING)], unique=True),
                IndexModel([("created_at", DESCENDING)]),
            ]
            self.create_indexes(indexes)
            logger.info("Movie repository indexes created successfully")
        except Exception as e:
            logger.error(f"Error creating movie indexes: {e}")

    def save_movie(self, movie_data: Dict[str, Any]) -> str:
        """
        Save or update a favorite movie.

        Args:
            movie_data: Movie data dictionary from TMDB

        Returns:
            Movie ID string
        """
        movie_id = str(movie_data.get('id'))

        document = {
            "_id": movie_id,
            "movie_id": movie_id,
            "movie_data": {
                "title": movie_data.get('title') or movie_data.get('original_title'),
                "poster_path": movie_data.get('poster_path'),
                "backdrop_path": movie_data.get('backdrop_path'),
                "release_date": movie_data.get('release_date'),
                "vote_average": movie_data.get('vote_average'),
                "vote_count": movie_data.get('vote_count'),
                "overview": movie_data.get('overview'),
                "runtime": movie_data.get('runtime'),
                "genres": movie_data.get('genres', []),
            },
            "updated_at": datetime.utcnow(),
        }

        existing = self.find_by_id(movie_id)
        if existing:
            document['created_at'] = existing.get('created_at', datetime.utcnow())
            self.update_one({"_id": movie_id}, {"$set": document})
        else:
            document['created_at'] = datetime.utcnow()
            self.insert_one(document)

        return movie_id

    def get_movie(self, movie_id: str) -> Optional[Dict[str, Any]]:
        """Get a favorite movie by ID."""
        return self.find_by_id(movie_id)

    def get_all(self, limit: int = 100) -> List[Dict[str, Any]]:
        """Get all favorite movies sorted by most recently added."""
        return self.find_many({}, limit=limit, sort=[("created_at", DESCENDING)])

    def delete_movie(self, movie_id: str) -> int:
        """Delete a favorite movie. Returns deleted count."""
        return self.delete_one({"_id": movie_id})
