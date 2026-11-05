from .ragdb_base import SQLAlchemyBase
from sqlalchemy import Column,Integer,DateTime,func
from sqlalchemy.orm import relationship



class Project(SQLAlchemyBase):

    __tablename__="projects"

    project_id=Column(Integer,primary_key=True,autoincrement=True)
    # set timezone=true to identify your time related to which zone 
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), nullable=True)

    chunks = relationship("DataChunk", back_populates="project")
    assets = relationship("Asset", back_populates="project")


