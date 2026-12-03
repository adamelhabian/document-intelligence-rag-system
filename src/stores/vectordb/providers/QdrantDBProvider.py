from qdrant_client import models, QdrantClient
from ..VectorDBInterface import VectorDBInterface
from ..VectorDBEnums import DistanceMethodEnums
import logging
from typing import List
from uuid import uuid4

from models.db_shemes import RetrievedDocument


class QdrantDBProvider(VectorDBInterface):

    def __init__(
        self,
        db_client: str,
        default_vector_size: int = 786,
        distance_method: str = None,
        index_threshold: int = 100,
    ):

        self.client = None
        self.db_client = db_client
        self.default_vector_size = default_vector_size

        if distance_method == DistanceMethodEnums.COSINE.value:
            self.distance_method = models.Distance.COSINE
        elif distance_method == DistanceMethodEnums.DOT.value:
            self.distance_method = models.Distance.DOT
        else:
            self.distance_method = models.Distance.COSINE

        self.logger = logging.getLogger("uvicorn")

    async def connect(self):
        self.client = QdrantClient(path=self.db_client)

    async def disconnect(self):
        if self.client:
            self.client.close()
            self.client = None

    async def is_collection_existed(self, collection_name: str) -> bool:
        return self.client.collection_exists(
            collection_name=collection_name
        )

    async def list_all_collections(self) -> List:
        return self.client.get_collections()

    async def get_collection_info(self, collection_name: str):
        return self.client.get_collection(
            collection_name=collection_name
        )

    async def delete_collection(self, collection_name: str):

        if await self.is_collection_existed(collection_name):

            self.logger.info(f"Deleting collection: {collection_name}")

            return self.client.delete_collection(
                collection_name=collection_name
            )

        return False

    async def create_collection(
        self,
        collection_name: str,
        embedding_size: int,
        do_reset: bool = False,
    ):

        if do_reset:
            await self.delete_collection(collection_name)

        if not await self.is_collection_existed(collection_name):

            self.logger.info(
                f"Creating new Qdrant collection: {collection_name}"
            )

            self.client.create_collection(
                collection_name=collection_name,
                vectors_config=models.VectorParams(
                    size=embedding_size,
                    distance=self.distance_method,
                ),
            )

            return True

        return False

    async def insert_one(
        self,
        collection_name: str,
        text: str,
        vector: list,
        metadata: dict = None,
        record_id: str = None,
    ):

        if not await self.is_collection_existed(collection_name):
            self.logger.error(
                f"Collection does not exist: {collection_name}"
            )
            return False

        try:

            point = models.PointStruct(
                id=record_id or str(uuid4()),
                vector=vector,
                payload={
                    "text": text,
                    "metadata": metadata or {},
                },
            )

            self.client.upsert(
                collection_name=collection_name,
                points=[point],
                wait=True,
            )

            return True

        except Exception as e:
            self.logger.error(f"Error inserting record: {e}")
            return False

    async def insert_many(
        self,
        collection_name: str,
        texts: list,
        vectors: list,
        metadata: list = None,
        record_ids: list = None,
        batch_size: int = 50,
    ):

        if not await self.is_collection_existed(collection_name):
            self.logger.error(
                f"Collection does not exist: {collection_name}"
            )
            return False

        if len(texts) != len(vectors):
            self.logger.error("Texts and vectors lengths do not match")
            return False

        if metadata is None:
            metadata = [{} for _ in texts]

        if record_ids is None:
            record_ids = list(range(len(texts)))

        if not (
            len(texts) == len(metadata) == len(record_ids)
        ):
            self.logger.error("Input lists have different lengths")
            return False

        for i in range(0, len(texts), batch_size):

            batch_end = i + batch_size

            try:

                points = [
                    models.PointStruct(
                        id=record_ids[j],
                        vector=vectors[j],
                        payload={
                            "text": texts[j],
                            "metadata": metadata[j] or {},
                        },
                    )
                    for j in range(i, min(batch_end, len(texts)))
                ]

                self.client.upsert(
                    collection_name=collection_name,
                    points=points,
                    wait=True,
                )

            except Exception as e:
                self.logger.error(f"Error while inserting batch: {e}")
                return False

        return True

    async def search_by_vector(
        self,
        collection_name: str,
        vector: list,
        limit: int = 5,
    ):

        results = self.client.search(
            collection_name=collection_name,
            query_vector=vector,
            limit=limit,
        )

        if not results:
            return None

        return [
            RetrievedDocument(
                score=result.score,
                text=result.payload["text"],
            )
            for result in results
        ]