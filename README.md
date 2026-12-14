# Document Intelligence RAG System

## Overview

This project lets you upload PDF documents, split their text into chunks, and search those chunks by meaning. You can also ask questions and receive answers generated from the indexed documents.

## Key Features

- Upload PDF files to a project and process them into text chunks.
- Create a vector index for semantic search and question answering.
- Search indexed text and inspect retrieved passages and scores.
- View chunks and their metadata in the browser interface.
- Monitor the API and database with Prometheus and Grafana.

The browser frontend keeps its document list in local storage. The API does not provide a document-list endpoint, so this list only includes files uploaded in that browser.

## Technology Stack

- Python, FastAPI, and Uvicorn
- PostgreSQL with pgvector
- Gemini for text generation and Cohere for embeddings by default
- Docker Compose and Nginx
- Plain HTML, CSS, and JavaScript frontend
- Prometheus and Grafana monitoring

## Project Structure

```text
.
├── docker/
│   ├── DocumentIntelligenceRag/  # Dockerfile and startup script
│   ├── env/                      # Environment examples and local env files
│   ├── nginx/                    # Nginx reverse proxy configuration
│   ├── prometheus/               # Prometheus scrape configuration
│   └── docker-compose.yml
└── src/
    ├── controllers/              # Document processing and RAG logic
    ├── routes/                   # FastAPI routes and request schemas
    ├── stores/                   # LLM and vector database providers
    ├── view/                     # Browser frontend
    ├── helpers/config.py         # Application settings
    ├── main.py                   # FastAPI application
    └── requirements.txt
```

## Prerequisites

- Git
- Docker Desktop with Docker Compose, running Linux containers
- API keys for the configured Gemini and Cohere providers
- Python 3 to run the frontend's local static web server

## Configuration

Docker Compose reads four files from `docker/env/`. Create them from the checked-in examples, then edit the local copies:

```powershell
Copy-Item docker/env/.env.example.app docker/env/.env.app
Copy-Item docker/env/.env.example.postgres docker/env/.env.postgres
Copy-Item docker/env/.env.example.postgres-exporter docker/env/.env.postgres-exporter
Copy-Item docker/env/.env.example.grafana docker/env/.env.grafana
Copy-Item docker/DocumentIntelligenceRag/alembic.example.ini docker/DocumentIntelligenceRag/alembic.ini
```

Set values before starting the services:

- In `.env.postgres`, set `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB`.
- In `.env.app`, set matching PostgreSQL credentials and `POSTGRES_HOST=pgvector`. Add `GEMINI_API_KEY` and `COHERE_API_KEY`; the example selects Gemini for generation and Cohere for embeddings.
- In `.env.postgres-exporter`, set the same database name, user, and password. Keep the database host in `DATA_SOURCE_URI` as `pgvector:5432`.
- In `.env.grafana`, change the Grafana admin password.
- In `docker/DocumentIntelligenceRag/alembic.ini`, update `sqlalchemy.url` to use the same PostgreSQL username, password, and database, with host `pgvector` and port `5432`. Docker needs this file to run database migrations at startup.

The Compose file supplies the database service hostname `pgvector`; inside Docker, PostgreSQL uses port `5432`. The host machine can reach the database on port `5433`. `src/.env.example` documents application settings for non-Docker use; Docker uses `docker/env/.env.app` instead.

Keep these local environment files private. Do not commit API keys or passwords.

## How to Run the Project

From Windows PowerShell, clone the repository and enter its folder:

```powershell
git clone https://github.com/adamelhabian/document-intelligence-rag-system.git
Set-Location document-intelligence-rag-system
```

Create and fill in the environment files as described above. Then start the Compose services from the repository root:

```powershell
docker compose -f docker/docker-compose.yml up --build -d
```

Check that the containers are running and inspect logs if a service does not start:

```powershell
docker compose -f docker/docker-compose.yml ps
docker compose -f docker/docker-compose.yml logs --tail 100 fastapi
```

Docker starts the API, database, Nginx, and monitoring services. It does **not** serve the browser frontend. In a second PowerShell window, from the repository root, run:

```powershell
python -m http.server 5500 --directory src/view
```

Open the frontend at `http://localhost:5500`. In its settings, set the FastAPI base URL to `http://localhost:8000/api/v1`. The API allows browser requests from `localhost:5500` and `127.0.0.1:5500`.

To stop the Compose services while preserving database and other named volumes:

```powershell
docker compose -f docker/docker-compose.yml down
```

## Access the Application

- Frontend: `http://localhost:5500` (start the separate Python command above)
- FastAPI: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- Nginx proxy to FastAPI: `http://localhost` (port 80)
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000` (use the credentials set in `.env.grafana`)

Grafana starts without a provisioned Prometheus data source or dashboards. Add Prometheus in Grafana using `http://prometheus:9090` as its URL from within the Docker network.

## API Overview

All application API routes use the `/api/v1` prefix. The main routes are:

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/v1/` | Return application name and version |
| `POST` | `/api/v1/data/upload/{project_id}` | Upload a file to a project |
| `POST` | `/api/v1/data/process/{project_id}` | Process uploaded files into chunks |
| `GET` | `/api/v1/data/chunks/{project_id}` | Return project chunks; supports `page_no` and `page_size` query parameters |
| `GET` | `/api/v1/nlp/index/info/{project_id}` | Return vector collection information |
| `POST` | `/api/v1/nlp/index/push/{project_id}` | Build the vector index from processed chunks |
| `POST` | `/api/v1/nlp/index/search/{project_id}` | Search the index using JSON fields `text` and optional `limit` |
| `POST` | `/api/v1/nlp/index/answer/{project_id}` | Generate an answer using JSON fields `text` and optional `limit` |

## Troubleshooting

- **FastAPI cannot connect to PostgreSQL:** In `.env.app`, confirm `POSTGRES_HOST=pgvector` and that the database name, user, and password match `.env.postgres`. Check `docker compose -f docker/docker-compose.yml logs pgvector fastapi`.
- **Document upload or answers fail:** Confirm the Gemini and Cohere API keys in `.env.app` are valid, then restart the API with `docker compose -f docker/docker-compose.yml up --build -d fastapi`.
- **Frontend cannot reach the API:** Confirm the API is running on port `8000` and the frontend's API base URL is `http://localhost:8000/api/v1`.
- **Port is already in use:** Stop the program using that port or change the corresponding host-side port mapping in Compose before starting the services.
