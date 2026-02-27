"""TV repository for favorite TV show database operations."""
from datetime import datetime
from typing import Optional, Dict, Any, List
from pymongo import IndexModel, ASCENDING, DESCENDING
from .base_repository import BaseRepository
import logging

logger = logging.getLogger(__name__)


class TVRepository(BaseRepository):
    """Repository for favorite TV show data operations."""

    def __init__(self, db):
        super().__init__(db, "favorite_tv")
        self._ensure_indexes()

    def _ensure_indexes(self):
        try:
            indexes = [
                IndexModel([("tv_id", ASCENDING)], unique=True),
                IndexModel([("created_at", DESCENDING)]),
            ]
            self.create_indexes(indexes)
            logger.info("TV repository indexes created successfully")
        except Exception as e:
            logger.error(f"Error creating TV indexes: {e}")

    def save_show(self, tv_data: Dict[str, Any]) -> str:
        """Save or update a favorite TV show. Returns the TV ID string."""
        tv_id = str(tv_data.get('id'))

        document = {
            "_id": tv_id,
            "tv_id": tv_id,
            "tv_data": {
                "name": tv_data.get('name') or tv_data.get('original_name'),
                "poster_path": tv_data.get('poster_path'),
                "backdrop_path": tv_data.get('backdrop_path'),
                "first_air_date": tv_data.get('first_air_date'),
                "vote_average": tv_data.get('vote_average'),
                "vote_count": tv_data.get('vote_count'),
                "overview": tv_data.get('overview'),
                "genres": tv_data.get('genres', []),
                "number_of_seasons": tv_data.get('number_of_seasons'),
            },
            "updated_at": datetime.utcnow(),
        }

        existing = self.find_by_id(tv_id)
        if existing:
            document['created_at'] = existing.get('created_at', datetime.utcnow())
            self.update_one({"_id": tv_id}, {"$set": document})
        else:
            document['created_at'] = datetime.utcnow()
            self.insert_one(document)

        return tv_id

    def get_show(self, tv_id: str) -> Optional[Dict[str, Any]]:
        """Get a favorite TV show by ID."""
        return self.find_by_id(tv_id)

    def get_all(self, limit: int = 100) -> List[Dict[str, Any]]:
        """Get all favorite TV shows sorted by most recently added."""
        return self.find_many({}, limit=limit, sort=[("created_at", DESCENDING)])

    def delete_show(self, tv_id: str) -> int:
        """Delete a favorite TV show. Returns deleted count."""
        return self.delete_one({"_id": tv_id})
