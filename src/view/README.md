# Document Intelligence frontend

This is a dependency-free browser frontend. To preview it from the repository
root, run `python -m http.server 5500 --directory src\view` and open
`http://localhost:5500`. The default API URL is the current origin at
`/api/v1`; use the settings button to change it.

The interface uses the existing FastAPI contracts:

- `POST /data/upload/{project_id}`
- `POST /data/process/{project_id}`
- `GET /data/chunks/{project_id}`
- `GET /nlp/index/info/{project_id}`
- `POST /nlp/index/push/{project_id}`
- `POST /nlp/index/search/{project_id}`
- `POST /nlp/index/answer/{project_id}`

The API has no document-list endpoint. The document library therefore retains
the file IDs and names uploaded in this browser, per project, using
`localStorage`; it cannot discover uploads made elsewhere or on another device.

The FastAPI application does not currently serve these static files or enable
CORS. For browser API calls, host this directory and the API on the same origin
with `/api/v1` proxied to FastAPI, or configure the API host to allow the
frontend origin. No backend or proxy configuration is changed here.
