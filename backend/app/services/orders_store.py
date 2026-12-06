"""Order store for the mock checkout (stdlib sqlite3).

Checkout is a demonstration flow: it records a real order server-side (so the
admin can list orders) but takes NO payment and processes nothing. Card details
are never collected.
"""

from __future__ import annotations

import json
import sqlite3
import threading
import time
import uuid
from pathlib import Path

_DB = Path(__file__).resolve().parents[1] / "data" / "orders.db"
_LOCK = threading.Lock()


def _connect() -> sqlite3.Connection:
    _DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(_DB)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            customer_name TEXT,
            email TEXT,
            address TEXT,
            items TEXT,          -- JSON array of {productId, name, size, colorName, qty, priceUsd}
            subtotal REAL,
            shipping REAL,
            total REAL,
            status TEXT,
            created_at INTEGER
        )
        """
    )
    return conn


def _row_to_order(row: sqlite3.Row) -> dict:
    try:
        items = json.loads(row["items"]) if row["items"] else []
    except (ValueError, TypeError):
        items = []
    return {
        "id": row["id"],
        "customerName": row["customer_name"],
        "email": row["email"],
        "address": row["address"],
        "items": items,
        "subtotal": row["subtotal"],
        "shipping": row["shipping"],
        "total": row["total"],
        "status": row["status"],
        "createdAt": row["created_at"],
    }


def create(payload: dict) -> dict:
    items = payload.get("items") or []
    subtotal = round(sum(float(i.get("priceUsd", 0)) * int(i.get("qty", 1)) for i in items), 2)
    shipping = 0.0 if subtotal >= 150 or subtotal == 0 else 12.0
    total = round(subtotal + shipping, 2)
    order = {
        "id": f"SELLA-{uuid.uuid4().hex[:8].upper()}",
        "customer_name": str(payload.get("customerName", "")).strip() or "Guest",
        "email": str(payload.get("email", "")).strip(),
        "address": str(payload.get("address", "")).strip(),
        "items": json.dumps(items),
        "subtotal": subtotal,
        "shipping": shipping,
        "total": total,
        "status": "received",
        "created_at": int(time.time() * 1000),
    }
    with _LOCK, _connect() as conn:
        conn.execute(
            "INSERT INTO orders (id, customer_name, email, address, items, subtotal, shipping, total, status, created_at) "
            "VALUES (:id, :customer_name, :email, :address, :items, :subtotal, :shipping, :total, :status, :created_at)",
            order,
        )
        row = conn.execute("SELECT * FROM orders WHERE id = ?", (order["id"],)).fetchone()
    return _row_to_order(row)


def list_all(limit: int = 100) -> list[dict]:
    with _LOCK, _connect() as conn:
        rows = conn.execute(
            "SELECT * FROM orders ORDER BY created_at DESC LIMIT ?", (int(limit),)
        ).fetchall()
    return [_row_to_order(r) for r in rows]
