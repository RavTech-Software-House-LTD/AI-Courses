"""Caching layer — a Graphify "god node" (imported across the whole app).

ponytail: a trivial dict memoizer stands in for a real cache client; like db.py
its value here is the fan-IN that makes it a hub in the graph.
"""
from __future__ import annotations

import functools


def cached(fn):
    """Tiny memoizing decorator (stand-in for a real cache client)."""
    store: dict = {}

    @functools.wraps(fn)
    def wrapper(*args):
        key = repr(args)
        if key not in store:
            store[key] = fn(*args)
        return store[key]

    return wrapper
