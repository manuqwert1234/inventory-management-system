# This file makes Python treat the directory as a package
# Import key components to make them available when importing the package

from .database import Base, engine, get_db
from . import models, schemas, security

# Create database tables
Base.metadata.create_all(bind=engine)
