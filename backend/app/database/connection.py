"""SQLAlchemy engine / session management.

Works with PostgreSQL (production) and SQLite (local tests) transparently.
"""

from contextlib import contextmanager
from typing import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    """Declarative base for all ORM models."""


def _build_engine():
    kwargs = {"pool_pre_ping": True}
    if settings.is_sqlite:
        kwargs["connect_args"] = {"check_same_thread": False}
    else:
        kwargs["pool_size"] = 10
        kwargs["max_overflow"] = 20
    engine = create_engine(settings.database_url, **kwargs)

    if settings.is_sqlite:
        # Enforce FK constraints on SQLite so referential integrity matches PG.
        @event.listens_for(engine, "connect")
        def _set_sqlite_pragma(dbapi_conn, _):
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


engine = _build_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def session_scope() -> Generator[Session, None, None]:
    """Transactional scope for scripts / background jobs."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def _ensure_sqlite_columns() -> None:
    """`create_all` creates missing tables but never adds columns — patch dev DBs.

    Alembic remains the real migration path; this keeps a locally created
    SQLite file usable after models gain a column (e.g. order cancellation).
    New columns must not use server defaults (SQLite can't ADD them).
    """
    from sqlalchemy import inspect, text

    inspector = inspect(engine)
    existing_tables = set(inspector.get_table_names())
    for table in Base.metadata.sorted_tables:
        if table.name not in existing_tables:
            continue
        existing = {c["name"] for c in inspector.get_columns(table.name)}
        missing = [c for c in table.columns if c.name not in existing]
        if not missing:
            continue
        with engine.begin() as conn:
            for col in missing:
                col_type = col.type.compile(dialect=engine.dialect)
                conn.execute(text(
                    f'ALTER TABLE "{table.name}" ADD COLUMN "{col.name}" {col_type}'
                ))


def init_db() -> None:
    """Create tables (development convenience; Alembic is the migration path)."""
    from app import models  # noqa: F401  (register models with the metadata)
    import app.graph.checkpointer  # noqa: F401  (register graph_checkpoints)

    if settings.is_sqlite:
        Base.metadata.create_all(bind=engine)
        _ensure_sqlite_columns()
