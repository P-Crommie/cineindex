"""Base repository for common database operations."""
from pymongo import MongoClient
from pymongo.collection import Collection
from pymongo.database import Database
from typing import Optional, Dict, Any, List
import logging

logger = logging.getLogger(__name__)


class BaseRepository:
    """Base repository with common database operations."""
    
    def __init__(self, db: Database, collection_name: str):
        """
        Initialize repository.
        
        Args:
            db: MongoDB database instance
            collection_name: Name of the collection
        """
        self.db = db
        self.collection_name = collection_name
        self.collection: Collection = db[collection_name]
    
    def find_by_id(self, doc_id: Any) -> Optional[Dict[str, Any]]:
        """Find document by ID."""
        return self.collection.find_one({"_id": doc_id})
    
    def find_one(self, query: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Find single document matching query."""
        return self.collection.find_one(query)
    
    def find_many(self, query: Dict[str, Any], limit: Optional[int] = None, 
                  sort: Optional[List] = None) -> List[Dict[str, Any]]:
        """
        Find multiple documents.
        
        Args:
            query: MongoDB query
            limit: Maximum number of results
            sort: Sort specification
            
        Returns:
            List of documents
        """
        cursor = self.collection.find(query)
        
        if sort:
            cursor = cursor.sort(sort)
        
        if limit:
            cursor = cursor.limit(limit)
        
        return list(cursor)
    
    def insert_one(self, document: Dict[str, Any]) -> Any:
        """
        Insert single document.
        
        Returns:
            Inserted document ID
        """
        result = self.collection.insert_one(document)
        return result.inserted_id
    
    def insert_many(self, documents: List[Dict[str, Any]]) -> List[Any]:
        """Insert multiple documents."""
        result = self.collection.insert_many(documents)
        return result.inserted_ids
    
    def update_one(self, query: Dict[str, Any], update: Dict[str, Any], 
                   upsert: bool = False) -> int:
        """
        Update single document.
        
        Returns:
            Number of modified documents
        """
        result = self.collection.update_one(query, update, upsert=upsert)
        return result.modified_count
    
    def update_many(self, query: Dict[str, Any], update: Dict[str, Any]) -> int:
        """Update multiple documents."""
        result = self.collection.update_many(query, update)
        return result.modified_count
    
    def delete_one(self, query: Dict[str, Any]) -> int:
        """
        Delete single document.
        
        Returns:
            Number of deleted documents
        """
        result = self.collection.delete_one(query)
        return result.deleted_count
    
    def delete_many(self, query: Dict[str, Any]) -> int:
        """Delete multiple documents."""
        result = self.collection.delete_many(query)
        return result.deleted_count
    
    def count(self, query: Optional[Dict[str, Any]] = None) -> int:
        """Count documents matching query."""
        if query is None:
            query = {}
        return self.collection.count_documents(query)
    
    def exists(self, query: Dict[str, Any]) -> bool:
        """Check if document exists."""
        return self.collection.count_documents(query, limit=1) > 0
    
    def aggregate(self, pipeline: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Run aggregation pipeline."""
        return list(self.collection.aggregate(pipeline))
    
    def create_index(self, keys, **kwargs):
        """Create index on collection."""
        return self.collection.create_index(keys, **kwargs)
    
    def create_indexes(self, indexes):
        """Create multiple indexes."""
        return self.collection.create_indexes(indexes)
