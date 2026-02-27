"""Actor repository for database operations."""
from datetime import datetime
from typing import Optional, Dict, Any, List
from pymongo import IndexModel, ASCENDING, DESCENDING, TEXT
from .base_repository import BaseRepository
import logging

logger = logging.getLogger(__name__)


class ActorRepository(BaseRepository):
    """Repository for actor data operations."""
    
    def __init__(self, db):
        super().__init__(db, "actors")
        self.movies_collection = db["actor_movies"]
        self._ensure_indexes()
    
    def _ensure_indexes(self):
        """Create necessary indexes for performance."""
        try:
            # Actor collection indexes
            indexes = [
                IndexModel([("name", TEXT)]),
                IndexModel([("popularity", DESCENDING)]),
                IndexModel([("favorited_count", DESCENDING)]),
                IndexModel([("created_at", DESCENDING)]),
                IndexModel([("last_synced", ASCENDING)])
            ]
            self.create_indexes(indexes)
            
            # Actor-movies junction collection indexes
            movie_indexes = [
                IndexModel([("actor_id", ASCENDING)]),
                IndexModel([("movie_id", ASCENDING)]),
                IndexModel([("actor_id", ASCENDING), ("movie_id", ASCENDING)], unique=True),
                IndexModel([("added_at", DESCENDING)])
            ]
            self.movies_collection.create_indexes(movie_indexes)
            
            logger.info("Actor repository indexes created successfully")
        except Exception as e:
            logger.error(f"Error creating indexes: {e}")
    
    # ==================== ACTOR OPERATIONS ====================
    
    def save_actor(self, actor_data: Dict[str, Any]) -> str:
        """
        Save or update actor in database.
        
        Args:
            actor_data: Actor data dictionary
            
        Returns:
            Actor ID
        """
        actor_id = str(actor_data.get('id'))
        
        # Prepare document
        document = {
            "_id": actor_id,
            "name": actor_data.get('name'),
            "biography": actor_data.get('biography'),
            "birthday": actor_data.get('birthday'),
            "deathday": actor_data.get('deathday'),
            "place_of_birth": actor_data.get('place_of_birth'),
            "profile_path": actor_data.get('profile_path'),
            "popularity": actor_data.get('popularity', 0),
            "known_for_department": actor_data.get('known_for_department'),
            "external_ids": actor_data.get('external_ids', {}),
            "last_synced": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        # Update or insert
        existing = self.find_by_id(actor_id)
        if existing:
            # Preserve certain fields
            document['created_at'] = existing.get('created_at', datetime.utcnow())
            document['favorited_count'] = existing.get('favorited_count', 0)
            
            self.update_one(
                {"_id": actor_id},
                {"$set": document}
            )
        else:
            document['created_at'] = datetime.utcnow()
            document['favorited_count'] = 0
            self.insert_one(document)
        
        return actor_id
    
    def get_actor(self, actor_id: str) -> Optional[Dict[str, Any]]:
        """Get actor by ID."""
        return self.find_by_id(actor_id)
    
    def get_actor_with_stats(self, actor_id: str) -> Optional[Dict[str, Any]]:
        """Get actor with computed statistics."""
        actor = self.find_by_id(actor_id)
        if not actor:
            return None
        
        # Add movie count
        movie_count = self.movies_collection.count_documents({"actor_id": actor_id})
        actor['total_movies'] = movie_count
        
        return actor
    
    def search_actors_local(self, query: str, limit: int = 10) -> List[Dict[str, Any]]:
        """
        Search actors in local database by name.
        
        Args:
            query: Search query
            limit: Maximum results
            
        Returns:
            List of matching actors
        """
        return self.find_many(
            {"$text": {"$search": query}},
            limit=limit,
            sort=[("score", {"$meta": "textScore"})]
        )
    
    def get_popular_actors(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get most popular actors from database."""
        return self.find_many(
            {},
            limit=limit,
            sort=[("popularity", DESCENDING)]
        )
    
    def get_most_favorited_actors(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get most favorited actors."""
        return self.find_many(
            {},
            limit=limit,
            sort=[("favorited_count", DESCENDING)]
        )
    
    def increment_favorite_count(self, actor_id: str) -> int:
        """Increment favorite count for actor."""
        result = self.collection.update_one(
            {"_id": actor_id},
            {"$inc": {"favorited_count": 1}}
        )
        return result.modified_count
    
    def decrement_favorite_count(self, actor_id: str) -> int:
        """Decrement favorite count for actor."""
        result = self.collection.update_one(
            {"_id": actor_id},
            {"$inc": {"favorited_count": -1}, "$max": {"favorited_count": 0}}
        )
        return result.modified_count
    
    def update_actor_metadata(self, actor_id: str, metadata: Dict[str, Any]) -> int:
        """Update actor metadata fields."""
        return self.update_one(
            {"_id": actor_id},
            {"$set": {"metadata": metadata, "updated_at": datetime.utcnow()}}
        )
    
    # ==================== ACTOR-MOVIE OPERATIONS ====================
    
    def save_actor_movies(self, actor_id: str, movies: List[Dict[str, Any]]) -> int:
        """
        Save actor's movie credits.
        
        Args:
            actor_id: Actor ID
            movies: List of movie dictionaries
            
        Returns:
            Number of movies saved
        """
        if not movies:
            return 0
        
        # Remove existing movies for this actor
        self.movies_collection.delete_many({"actor_id": actor_id})
        
        # Prepare documents (combined credits include both movies and TV shows)
        documents = []
        seen_ids = set()
        for credit in movies:
            movie_id = str(credit.get('id'))
            # Deduplicate by content id
            if movie_id in seen_ids:
                continue
            seen_ids.add(movie_id)

            media_type = credit.get('media_type', 'movie')
            doc = {
                "actor_id": actor_id,
                "media_type": media_type,
                "movie_id": movie_id,
                "title": credit.get('title') or credit.get('name') or credit.get('original_title'),
                "character": credit.get('character'),
                "release_date": credit.get('release_date') or credit.get('first_air_date'),
                "vote_average": credit.get('vote_average'),
                "poster_path": credit.get('poster_path'),
                "overview": credit.get('overview'),
                "episode_count": credit.get('episode_count'),
                "order": credit.get('order', 999),
                "added_at": datetime.utcnow()
            }
            documents.append(doc)
        
        # Bulk insert
        result = self.movies_collection.insert_many(documents)
        return len(result.inserted_ids)
    
    def get_actor_movies(self, actor_id: str, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        """Get all movies for an actor."""
        query = {"actor_id": actor_id}
        # Exclude the BSON ObjectId _id field so Flask jsonify can serialize the result
        cursor = self.movies_collection.find(query, {"_id": 0}).sort("release_date", DESCENDING)
        
        if limit:
            cursor = cursor.limit(limit)
        
        return list(cursor)
    
    def get_actor_movie_count(self, actor_id: str) -> int:
        """Get total number of movies for an actor."""
        return self.movies_collection.count_documents({"actor_id": actor_id})
    
    def actor_movie_exists(self, actor_id: str, movie_id: str) -> bool:
        """Check if actor-movie relationship exists."""
        return self.movies_collection.count_documents({
            "actor_id": actor_id,
            "movie_id": movie_id
        }, limit=1) > 0
    
    # ==================== ANALYTICS QUERIES ====================
    
    def get_actor_career_stats(self, actor_id: str) -> Dict[str, Any]:
        """Get career statistics for an actor."""
        movies = self.get_actor_movies(actor_id)
        
        if not movies:
            return {
                "total_movies": 0,
                "avg_rating": 0,
                "career_span": [],
                "highest_rated": None,
                "most_recent": None
            }
        
        # Calculate stats
        ratings = [m.get('vote_average', 0) for m in movies if m.get('vote_average')]
        years = [m.get('release_date', '')[:4] for m in movies if m.get('release_date')]
        
        sorted_by_rating = sorted(movies, key=lambda x: x.get('vote_average', 0), reverse=True)
        sorted_by_date = sorted(movies, key=lambda x: x.get('release_date', ''), reverse=True)
        
        return {
            "total_movies": len(movies),
            "avg_rating": round(sum(ratings) / len(ratings), 2) if ratings else 0,
            "career_span": [min(years), max(years)] if years else [],
            "highest_rated": sorted_by_rating[0] if sorted_by_rating else None,
            "most_recent": sorted_by_date[0] if sorted_by_date else None
        }
    
    def get_genre_distribution(self, actor_id: str) -> Dict[str, int]:
        """Get genre distribution for actor's movies (placeholder - needs movie genre data)."""
        # This would require movie collection with genre data
        # For now, return empty dict
        return {}
    
    def find_collaborators(self, actor_id: str, limit: int = 5) -> List[Dict[str, Any]]:
        """Find actors who appeared in the same movies (placeholder)."""
        # This would require more complex aggregation
        # Across actor_movies to find common movie_ids
        return []
