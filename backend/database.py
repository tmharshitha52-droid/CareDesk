"""MongoDB configuration and the shared patients collection."""

import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient

# Resolve .env from this file so startup works from any working directory.
ENV_FILE = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_FILE)

MONGO_URI = os.getenv("MONGO_URI", "").strip()
DB_NAME = os.getenv("DB_NAME", "caredesk").strip() or "caredesk"

mongo_client = None


def get_patients_collection():
    """Return the patients collection, reusing one MongoClient per process."""
    global mongo_client

    if not MONGO_URI:
        raise RuntimeError(
            "MONGO_URI is missing. Add your MongoDB Atlas URI to backend/.env."
        )

    if mongo_client is None:
        mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)

    return mongo_client[DB_NAME]["patients"]
