from .ragdb_base import SQLAlchemyBase
from sqlalchemy import Column,Integer,DateTime,func,String,ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy import Index

class Asset(SQLAlchemyBase):

    __tablename__="assets"

    # uniqe or primarykey is autoindexed
    asset_id=Column(Integer,primary_key=True,autoincrement=True)
    asset_type = Column(String, nullable=False)
    asset_name = Column(String, nullable=False)
    asset_size = Column(Integer, nullable=False)
    # dict for metadata about file
    # JSONB >(speed) JSON in reading 
    ## JSON stores data as plain text, preserving its original formatting and key order,
    #  while JSONB stores it in a decomposed binary format, making querying and indexing more efficient. 
    # JSONB is generally preferred for frequently queried data.
    asset_config = Column(JSONB, nullable=True)

    asset_project_id = Column(Integer, ForeignKey("projects.project_id"), nullable=False)


    # set timezone=true to identify your time related to which zone 
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)


    # chunks = relationship("DataChunk", back_populates="project")
    # assets = relationship("Asset", back_populates="project")


    project = relationship("Project", back_populates="assets")
    chunks = relationship("DataChunk", back_populates="asset")


    # USUALLY we make for foreign keys
    __table_args__ = (
        Index('ix_asset_project_id', asset_project_id),
        Index('ix_asset_type', asset_type),
    )