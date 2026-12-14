
# Application
APP_NAME="document-intelligence"
APP_VERSION="0.1"

# File Configuration
FILE_ALLOWED_EXTENSIONS=["text/plain","application/pdf"]
FILE_MAX_SIZE=10
FILE_DEFAULT_CHUNK_SIZE=512000

# Database Configuration (Local Development)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_postgres_password
POSTGRES_DB=rag_db
POSTGRES_HOST=localhost
POSTGRES_PORT=5433

# LLM Configuration
GENERATION_BACKEND=GEMINI
EMBEDDING_BACKEND=COHERE

# API Keys
GEMINI_API_KEY=your_gemini_api_key
COHERE_API_KEY=your_cohere_api_key

# Optional OpenAI Configuration
OPENAI_API_KEY=""
OPENAI_API_URL=""

# Models
GENERATION_MODEL_ID=gemini-3.5-flash-lite
EMBEDDING_MODEL_ID=embed-multilingual-v3.0
EMBEDDING_MODEL_SIZE=1024

# Generation Parameters
INPUT_DAFAULT_MAX_CHARACTERS=1024
GENERATION_DAFAULT_MAX_TOKENS=200
GENERATION_DAFAULT_TEMPERATURE=0.1

# Vector Database Configuration
VECTOR_DB_BACKEND_LITERAL=["QDRANT","PGVECTOR"]
VECTOR_DB_BACKEND=PGVECTOR
VECTOR_DB_PATH=qdrant_db
VECTOR_DB_DISTANCE_METHOD=cosine

# Optional: Configure only if required by your application
# VECTOR_DB_PGVEC_INDEX_THRESHOLD=...

# Language Configuration
PRIMARY_LANG=en
DEFAULT_LANG=en
