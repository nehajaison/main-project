from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
import os
from dotenv import load_dotenv
load_dotenv()

# =============================================================
# DATABASE URL
# Format: postgresql+asyncpg://user:password@host:port/dbname
# Set via environment variable or fallback to local default
# =============================================================
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:admin123@localhost:5432/proctoring_db"
)

# =============================================================
# ASYNC ENGINE
# pool_size     → keep 10 connections warm
# max_overflow  → allow 20 extra under burst load
# pool_pre_ping → drop stale connections automatically
# =============================================================
engine = create_async_engine(
    DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
    echo=False,
    connect_args={"server_settings": {"search_path": "public"}},  # set True during development to see SQL
)

# =============================================================
# SESSION FACTORY
# expire_on_commit=False keeps objects usable after commit
# =============================================================
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

# =============================================================
# BASE CLASS for all ORM models
# =============================================================
class Base(DeclarativeBase):
    pass


# =============================================================
# DEPENDENCY → used in FastAPI route handlers
# =============================================================
async def get_db() -> AsyncSession:
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# =============================================================
# CREATE ALL TABLES (dev only — use Alembic in production)
# =============================================================
async def init_db():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)