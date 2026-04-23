from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import health, categories, stores, products, builds, sync, compatibility


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="PCStore API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(categories.router)
app.include_router(stores.router)
app.include_router(products.router)
app.include_router(builds.router)
app.include_router(sync.router)
app.include_router(compatibility.router)
