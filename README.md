# PCStore

> **PC builder for the Chilean hardware market with a local AI assistant and real-time compatibility checking.**

PCStore lets users build a PC piece by piece using live prices from Chilean retailers. It compares parts across stores, verifies compatibility automatically, and offers a local AI assistant (Ollama + Qwen) that guides users who don't know hardware.

Built solo as a personal portfolio project. Currently in active development.

---

## Features

- **3 build modes**
  - **Free** — pick every component yourself, filter by category/price/store
  - **Budget** — give a budget, get the best balanced build for that range
  - **AI Assistant** — describe your use case (gaming, work, editing) and let the local LLM suggest components
- **Real-time compatibility verification** between selected parts
- **Multi-store price comparison** sourced from the [Solotodo](https://www.solotodo.com) public API
- **Shareable build URLs** (`/build/[token]`) for sending configurations to friends
- **AI chat, PDF export, expert mode** — currently on the roadmap

---

## Tech stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Frontend | Astro 5 + React (islands) + Tailwind + TypeScript | Static-first with interactive islands where needed |
| Backend | FastAPI (Python 3.12+, async) | REST API, async SQLAlchemy, Pydantic settings |
| Database | PostgreSQL 16 (JSONB for variable specs) | Alembic migrations |
| Cache | Redis 7 | Product/price cache + Celery broker |
| AI / LLM | [Ollama](https://ollama.com) + [Qwen 2.5 7B](https://ollama.com/library/qwen2.5) | Local inference, zero cost, full privacy |
| Vector DB | [Qdrant](https://qdrant.tech) | RAG for AI recommendations |
| Embeddings | `all-MiniLM-L6-v2` (384 dim) | Same model used in the POC |
| Async tasks | Celery + Redis | Price sync, embedding generation |
| Reverse proxy | Nginx | Routes frontend/backend |
| Container orchestration | Docker Compose | 7 containers: postgres, redis, fastapi, celery-worker, celery-beat, astro, nginx |

---

## Architecture

```
                                 ┌──────────────┐
                                 │    User      │
                                 └──────┬───────┘
                                        │
                                  ┌─────▼──────┐
                                  │   Nginx    │  :3960
                                  └─┬────────┬─┘
                          ┌─────────┘        └─────────┐
                          │                            │
                    ┌─────▼──────┐              ┌──────▼──────┐
                    │   Astro    │  :4321       │   FastAPI   │  :3961
                    │  (frontend)│              │  (backend)  │
                    └────────────┘              └──────┬──────┘
                                                       │
                          ┌────────────────┬───────────┼────────────────┐
                          │                │           │                │
                   ┌──────▼─────┐   ┌──────▼─────┐ ┌──▼──────┐  ┌──────▼──────┐
                   │ PostgreSQL │   │   Redis    │ │ Ollama  │  │   Qdrant    │
                   │ (products, │   │  (cache,   │ │ (Qwen   │  │  (RAG vec   │
                   │  builds,   │   │   broker)  │ │  2.5 7B)│  │   search)   │
                   │  prices)   │   │            │ │  local  │  │             │
                   └────────────┘   └─────┬──────┘ └─────────┘  └─────────────┘
                                          │
                              ┌───────────┴───────────┐
                              │                       │
                       ┌──────▼──────┐         ┌──────▼──────┐
                       │   Celery    │         │   Celery    │
                       │   worker    │         │    beat     │
                       │ (sync jobs) │         │ (scheduler) │
                       └─────────────┘         └─────────────┘
```

---

## Quickstart

**Requirements**: Docker, Docker Compose. (Ollama + Qdrant run separately — point at your existing instances or run them locally.)

```bash
# 1. Clone
git clone https://github.com/msedek/pcstore.git
cd pcstore

# 2. Configure environment
cp .env.example .env
# Edit .env: set Ollama/Qdrant URLs, change default DB password

# 3. Boot the stack
docker compose up -d

# 4. Initialize database
docker compose exec fastapi alembic upgrade head

# 5. Trigger initial product sync (Solotodo data)
curl -X POST http://localhost:3961/api/sync/products

# Frontend → http://localhost:3960
# Backend → http://localhost:3961
# API docs → http://localhost:3961/docs
```

### Optional: run Ollama and Qdrant locally

```bash
# Ollama (host install)
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b

# Qdrant (Docker)
docker run -d -p 6333:6333 -v $(pwd)/qdrant_data:/qdrant/storage qdrant/qdrant
```

---

## API endpoints (selected)

```
GET   /api/health                       Health check
GET   /api/categories                   Product categories
GET   /api/stores                       Available stores
GET   /api/products?category=cpu        List products by category
GET   /api/products/{id}                Product detail with all store prices
GET   /api/products/compare?ids=1,2,3   Compare multiple products
POST  /api/builds                       Create a new build
GET   /api/builds/{token}               Retrieve a shared build
POST  /api/builds/{id}/check            Run compatibility check
POST  /api/sync/products                Trigger price/catalog sync (admin)
```

Interactive Swagger docs at `http://localhost:3961/docs`.

---

## Project structure

```
pcstore/
├── backend/              FastAPI service
│   ├── api/routes/       Route handlers
│   ├── models/           SQLAlchemy ORM models
│   ├── schemas/          Pydantic schemas
│   ├── services/         Business logic
│   ├── tasks/            Celery tasks
│   ├── alembic/          DB migrations
│   ├── config.py         Settings
│   ├── main.py           FastAPI entrypoint
│   └── celery_app.py     Celery entrypoint
├── frontend/             Astro + React frontend
│   ├── src/
│   │   ├── pages/        Routes (index, configurator, build/[token])
│   │   ├── islands/      Interactive React components
│   │   ├── components/   Astro components
│   │   └── layouts/      Page layouts
│   ├── astro.config.mjs
│   └── tailwind.config.mjs
├── nginx/                Reverse proxy config
├── tests/                Pytest suite (backend integration tests)
├── docker-compose.yml    7-container orchestration
└── .env.example          Configuration template
```

---

## Roadmap

- [x] Core configurator + free build mode
- [x] Multi-store price comparison
- [x] Compatibility check engine
- [x] Shareable build URLs
- [x] Production deployment
- [ ] Local AI chat assistant (Ollama + RAG over product catalog)
- [ ] Budget-driven auto-build
- [ ] PDF export of builds with store contact info
- [ ] Expert mode (advanced filters, custom rules)
- [ ] Price-drop alerts (premium feature)
- [ ] Cart automation across retailer sites

---

## Tests

```bash
docker compose exec fastapi pytest -q
```

Configuration in `pytest.ini`. Integration tests cover the API surface and compatibility engine.

---

## License

MIT — see [LICENSE](./LICENSE).

---

## Acknowledgements

- Product price data from the [Solotodo public API](https://www.solotodo.com/api/)
- Local LLM via [Ollama](https://ollama.com)
- Vector search via [Qdrant](https://qdrant.tech)
- Astro + FastAPI for being a delight to build with
