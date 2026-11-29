from enum import Enum


class VectorDBEnums(Enum):
    QDRANT = "QDRANT"
    PGVECTOR = "PGVECTOR"


class PgVectorTableSchemeEnums(Enum):
    ID = 'id'
    TEXT = 'text'
    VECTOR = 'vector'
    CHUNK_ID = 'chunk_id'
    METADATA = 'metadata'
    # help me distiguish between normal tables and pgvectors tables in postgress tables
    _PREFIX = 'pgvector'

class PgVectorDistanceMethodEnums(Enum):
    COSINE = "vector_cosine_ops"
    DOT = "vector_l2_ops"

class PgVectorIndexTypeEnums(Enum):
    # Hierarchical Navigable Small World
    # split all embeddings into non equal size clusters 
    HNSW = "hnsw" # this is the default way in qdrant search , while in pgvector i should specify
    IVFFLAT = "ivfflat" # go throw all embedding one by one and compare similarity with question embedding
    # pgvector work by ivfflat by default


class DistanceMethodEnums(Enum):
    COSINE = "cosine"
    DOT = "dot"
