import os
import psycopg
from dotenv import load_dotenv,dotenv_values
from pathlib import Path

env_path = Path(__file__).parent / "src" / ".env"
load_dotenv(env_path, override=True)

print("Expected .env path:", env_path)
print("File exists:", env_path.exists())
print("Password loaded:", bool(os.getenv("POSTGRES_PASSWORD")))

config = dotenv_values(env_path)

print("Variables found:", list(config.keys()))
print("POSTGRES_PASSWORD exists:", "POSTGRES_PASSWORD" in config)

try:
    with psycopg.connect(
        host=os.getenv("POSTGRES_HOST"),
        port=os.getenv("POSTGRES_PORT"),
        dbname=os.getenv("POSTGRES_DB"),
        user=os.getenv("POSTGRES_USER"),
        password=os.getenv("POSTGRES_PASSWORD")
    ) as conn:
        print("PostgreSQL connected successfully!")

except Exception as e:
    print("Connection failed:", e)