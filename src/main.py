from fastapi import FastAPI
from dotenv import load_dotenv
from routes import base,data,nlp
from motor.motor_asyncio import AsyncIOMotorClient # class that allows Python to connect to MongoDB asynchronously
from helpers.config import get_settings
from stores.LLM.LLMProviderFactory import LLMProviderFactory
from stores.vectordb.VectorDBProviderFactory import VectorDBProviderFactory
from stores.LLM.templates.template_parser import TemplateParser
from sqlalchemy.ext.asyncio import create_async_engine,AsyncSession
from sqlalchemy.orm import sessionmaker
from stores.vectordb.VectorDBEnums import VectorDBEnums
from utils.mertics import setup_metrics
from fastapi.middleware.cors import CORSMiddleware

app=FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

setup_metrics(app)


# connects a FastAPI application to MongoDB when the application starts and closes
# An event is something that happens during the application's lifecycle.

@app.on_event("startup")
# FastAPI initializes the application and runs its startup handlers before serving requests
async def startup_db_client():
    settings=get_settings()
    # # creates a client object that your Python application can use to communicate with MongoDB asynchronously
    # app.mongo_conn=AsyncIOMotorClient(settings.MONGODB_URL)
    # app.db_client=app.mongo_conn[settings.MONGODB_DATABASE]

    postgres_conn = f"postgresql+asyncpg://{settings.POSTGRES_USER}:{settings.POSTGRES_PASSWORD}@{settings.POSTGRES_HOST}:{settings.POSTGRES_PORT}/{settings.POSTGRES_DB}"
    app.db_engine=create_async_engine(postgres_conn)
    app.db_client=sessionmaker(app.db_engine,class_=AsyncSession,
                            expire_on_commit=False)

    llm_provider_factory = LLMProviderFactory(settings)
    print("Selected Backend:", repr(settings.VECTOR_DB_BACKEND))
    print("PGVector Enum:", repr(VectorDBEnums.PGVECTOR.value))

    vectordb_provider_factory=VectorDBProviderFactory(settings,db_client=app.db_client)

    app.generation_client = llm_provider_factory.create(provider=settings.GENERATION_BACKEND)
    app.generation_client.set_generation_model(model_id = settings.GENERATION_MODEL_ID)


    app.embedding_client = llm_provider_factory.create(provider=settings.EMBEDDING_BACKEND)
    app.embedding_client.set_embedding_model(model_id=settings.EMBEDDING_MODEL_ID,
                                            embedding_size=settings.EMBEDDING_MODEL_SIZE)

    app.vectordb_client=vectordb_provider_factory.create(provider=settings.VECTOR_DB_BACKEND)

    await app.vectordb_client.connect()
    app.template_parser=TemplateParser(language=settings.PRIMARY_LANG,
                                       default_language=settings.DEFAULT_LANG)

    

    
@app.on_event("shutdown")
async def shutdown_db_client():
    await app.db_engine.dispose()
    await app.vectordb_client.disconnect()



app.include_router(base.base_router)
app.include_router(data.data_router)
app.include_router(nlp.nlp_router)




