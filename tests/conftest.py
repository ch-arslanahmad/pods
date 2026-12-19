import sqlite3

import pytest
from starlette.testclient import TestClient

from api import create_app


@pytest.fixture(scope="session")
def client():
    """Share one app; the MCP session manager can only start once."""
    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.fixture
def conn():
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    yield conn
    conn.close()
