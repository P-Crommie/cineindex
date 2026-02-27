"""Redis caching service with connection pooling and decorators."""
import redis
from redis.exceptions import RedisError
import json
import hashlib
from opentelemetry import trace
import logging
from typing import Optional, Any, Callable
from functools import wraps
from config import config

logger = logging.getLogger(__name__)


class CacheService:
    """Service for Redis caching operations."""

    def __init__(self):
        """Initialize Redis connection pool."""
        pool_kwargs = {
            'host': config.REDIS_HOST,
            'port': config.REDIS_PORT,
            'db': config.REDIS_DB,
            'decode_responses': True,
            'max_connections': config.REDIS_MAX_CONNECTIONS,
            'socket_connect_timeout': 5,
            'socket_timeout': 5
        }

        if config.REDIS_PASSWORD:
            pool_kwargs['password'] = config.REDIS_PASSWORD

        try:
            self.pool = redis.ConnectionPool(**pool_kwargs)
            self.client = redis.Redis(connection_pool=self.pool)

            # Test connection
            self.client.ping()
            logger.info("Redis connection established successfully")

        except RedisError as e:
            logger.error(f"Failed to connect to Redis: {e}")
            # Continue without Redis - graceful degradation
            self.client = None

    def is_available(self) -> bool:
        """Check if Redis is available."""
        if self.client is None:
            return False

        try:
            return self.client.ping()
        except RedisError:
            return False

    # ==================== BASIC OPERATIONS ====================

    def get(self, key: str) -> Optional[Any]:
        """
        Get value from cache.

        Args:
            key: Cache key

        Returns:
            Cached value (deserialized from JSON) or None
        """
        if not self.is_available():
            return None

        try:
            value = self.client.get(key)
            result = json.loads(value) if value else None

            span = trace.get_current_span()
            if span.is_recording():
                span.set_attribute("cache.hit", result is not None)

            return result
        except (RedisError, json.JSONDecodeError) as e:
            logger.error(f"Cache get error for key {key}: {e}")
            return None

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> bool:
        """
        Set value in cache with optional TTL.

        Args:
            key: Cache key
            value: Value to cache (will be JSON serialized)
            ttl: Time to live in seconds

        Returns:
            True if successful, False otherwise
        """
        if not self.is_available():
            return False

        try:
            serialized = json.dumps(value)
            if ttl:
                return self.client.setex(key, ttl, serialized)
            else:
                return self.client.set(key, serialized)
        except (RedisError, TypeError) as e:
            logger.error(f"Cache set error for key {key}: {e}")
            return False

    def delete(self, key: str) -> bool:
        """
        Delete key from cache.

        Args:
            key: Cache key

        Returns:
            True if deleted, False otherwise
        """
        if not self.is_available():
            return False

        try:
            return bool(self.client.delete(key))
        except RedisError as e:
            logger.error(f"Cache delete error for key {key}: {e}")
            return False

    def exists(self, key: str) -> bool:
        """Check if key exists in cache."""
        if not self.is_available():
            return False

        try:
            return bool(self.client.exists(key))
        except RedisError:
            return False

    def expire(self, key: str, ttl: int) -> bool:
        """Set expiration time for a key."""
        if not self.is_available():
            return False

        try:
            return self.client.expire(key, ttl)
        except RedisError as e:
            logger.error(f"Cache expire error for key {key}: {e}")
            return False

    # ==================== COUNTER OPERATIONS ====================

    def increment(self, key: str, amount: int = 1) -> Optional[int]:
        """
        Increment counter.

        Args:
            key: Counter key
            amount: Amount to increment

        Returns:
            New value or None
        """
        if not self.is_available():
            return None

        try:
            return self.client.incrby(key, amount)
        except RedisError as e:
            logger.error(f"Cache increment error for key {key}: {e}")
            return None

    def decrement(self, key: str, amount: int = 1) -> Optional[int]:
        """Decrement counter."""
        if not self.is_available():
            return None

        try:
            return self.client.decrby(key, amount)
        except RedisError as e:
            logger.error(f"Cache decrement error for key {key}: {e}")
            return None

    def get_counter(self, key: str) -> int:
        """Get counter value (returns 0 if not exists)."""
        value = self.get(key)
        if value is None:
            return 0

        try:
            return int(value)
        except (ValueError, TypeError):
            return 0

    # ==================== SORTED SET OPERATIONS ====================

    def zadd(self, key: str, mapping: dict, nx: bool = False) -> int:
        """
        Add members to sorted set.

        Args:
            key: Sorted set key
            mapping: Dict of {member: score}
            nx: Only add new elements (don't update existing)

        Returns:
            Number of elements added
        """
        if not self.is_available():
            return 0

        try:
            return self.client.zadd(key, mapping, nx=nx)
        except RedisError as e:
            logger.error(f"Cache zadd error for key {key}: {e}")
            return 0

    def zincrby(self, key: str, amount: float, member: str) -> Optional[float]:
        """Increment score of member in sorted set."""
        if not self.is_available():
            return None

        try:
            return self.client.zincrby(key, amount, member)
        except RedisError as e:
            logger.error(f"Cache zincrby error for key {key}: {e}")
            return None

    def zrevrange(self, key: str, start: int, end: int, withscores: bool = False) -> list:
        """Get members from sorted set in descending order."""
        if not self.is_available():
            return []

        try:
            return self.client.zrevrange(key, start, end, withscores=withscores)
        except RedisError as e:
            logger.error(f"Cache zrevrange error for key {key}: {e}")
            return []

    def zrange(self, key: str, start: int, end: int, withscores: bool = False) -> list:
        """Get members from sorted set in ascending order."""
        if not self.is_available():
            return []

        try:
            return self.client.zrange(key, start, end, withscores=withscores)
        except RedisError as e:
            logger.error(f"Cache zrange error for key {key}: {e}")
            return []

    # ==================== APPLICATION-SPECIFIC METHODS ====================

    def cache_search_result(self, query: str, data: Any, ttl: Optional[int] = None) -> bool:
        """Cache actor search results."""
        key = self._search_key(query)
        return self.set(key, data, ttl or config.CACHE_TTL_SEARCH)

    def get_cached_search(self, query: str) -> Optional[Any]:
        """Get cached search results."""
        key = self._search_key(query)
        return self.get(key)

    def cache_actor_details(self, actor_id: int, data: Any, ttl: Optional[int] = None) -> bool:
        """Cache actor details."""
        key = f"actor:details:{actor_id}"
        return self.set(key, data, ttl or config.CACHE_TTL_ACTOR_DETAILS)

    def get_cached_actor_details(self, actor_id: int) -> Optional[Any]:
        """Get cached actor details."""
        key = f"actor:details:{actor_id}"
        return self.get(key)

    def cache_actor_credits(self, actor_id: int, data: Any, ttl: Optional[int] = None) -> bool:
        """Cache actor movie/TV credits."""
        key = f"actor:credits:{actor_id}"
        return self.set(key, data, ttl or config.CACHE_TTL_ACTOR_DETAILS)

    def get_cached_actor_credits(self, actor_id: int) -> Optional[Any]:
        """Get cached actor credits."""
        key = f"actor:credits:{actor_id}"
        return self.get(key)

    def increment_search_count(self, actor_id: int) -> Optional[int]:
        """Increment search counter for an actor."""
        key = f"stats:searches:actor:{actor_id}"
        return self.increment(key)

    def increment_favorite_count(self, actor_id: int) -> Optional[int]:
        """Increment favorite counter for an actor."""
        key = f"stats:favorites:actor:{actor_id}"
        return self.increment(key)

    def add_to_popular_actors(self, actor_id: int, score: float = 1.0):
        """Add actor to popular actors sorted set."""
        key = "stats:popular_actors"
        self.zincrby(key, score, str(actor_id))

    def get_popular_actors(self, limit: int = 10) -> list:
        """Get most popular actors."""
        key = "stats:popular_actors"
        return self.zrevrange(key, 0, limit - 1, withscores=True)

    def track_api_call(self):
        """Track TMDB API call count."""
        from datetime import datetime
        key = f"metrics:api_calls:tmdb:{datetime.utcnow().strftime('%Y-%m-%d')}"
        self.increment(key)
        self.expire(key, 86400 * 7)  # Keep for 7 days

    def get_cache_stats(self) -> dict:
        """Get cache statistics."""
        if not self.is_available():
            return {
                "available": False,
                "info": "Redis not available"
            }

        try:
            info = self.client.info('stats')
            return {
                "available": True,
                "keyspace_hits": info.get('keyspace_hits', 0),
                "keyspace_misses": info.get('keyspace_misses', 0),
                "hit_rate": self._calculate_hit_rate(
                    info.get('keyspace_hits', 0),
                    info.get('keyspace_misses', 0)
                )
            }
        except RedisError as e:
            logger.error(f"Error getting cache stats: {e}")
            return {"available": False, "error": str(e)}

    # ==================== HELPER METHODS ====================

    @staticmethod
    def _search_key(query: str) -> str:
        """Generate cache key for search query."""
        query_hash = hashlib.md5(query.lower().encode()).hexdigest()
        return f"search:{query_hash}"

    @staticmethod
    def _calculate_hit_rate(hits: int, misses: int) -> float:
        """Calculate cache hit rate percentage."""
        total = hits + misses
        if total == 0:
            return 0.0
        return round((hits / total) * 100, 2)

    def flush_pattern(self, pattern: str) -> int:
        """Delete all keys matching pattern (use carefully!)."""
        if not self.is_available():
            return 0

        try:
            keys = self.client.keys(pattern)
            if keys:
                return self.client.delete(*keys)
            return 0
        except RedisError as e:
            logger.error(f"Error flushing pattern {pattern}: {e}")
            return 0


def cached(key_prefix: str, ttl: Optional[int] = None, key_func: Optional[Callable] = None):
    """
    Decorator for caching function results.

    Args:
        key_prefix: Prefix for cache key
        ttl: Time to live in seconds
        key_func: Optional function to generate custom key from args

    Usage:
        @cached("actor_movies", ttl=3600)
        def get_actor_movies(actor_id):
            # Function implementation
            pass
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        def wrapper(*args, **kwargs):
            cache = CacheService()

            if not cache.is_available():
                # No cache available, call function directly
                return func(*args, **kwargs)

            # Generate cache key
            if key_func:
                cache_key = key_func(*args, **kwargs)
            else:
                # Use first argument as key (usually an ID)
                arg_key = str(args[0]) if args else "default"
                cache_key = f"{key_prefix}:{arg_key}"

            # Try to get from cache
            cached_result = cache.get(cache_key)
            if cached_result is not None:
                logger.debug(f"Cache hit for key: {cache_key}")
                return cached_result

            # Cache miss - call function
            logger.debug(f"Cache miss for key: {cache_key}")
            result = func(*args, **kwargs)

            # Store in cache
            if result is not None:
                cache.set(cache_key, result, ttl)

            return result

        return wrapper
    return decorator


# Create singleton instance
cache_service = CacheService()
