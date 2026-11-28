"""Tests for the tunnel status and control endpoints."""

import pytest
from starlette.testclient import TestClient

import tunnel
from api import create_app


class FakeProvider:
    def __init__(self, name: str, installed: bool = True):
        self.name = name
        self.installed = installed
        self.url = None

    def get_url(self):
        return self.url

    def is_installed(self):
        return self.installed

    def start(self, port=8000):
        self.url = f"https://{self.name}.example"
        return self.url

    def stop(self):
        self.url = None


@pytest.fixture(scope="module")
def client():
    with TestClient(create_app()) as test_client:
        yield test_client


@pytest.fixture(autouse=True)
def providers(monkeypatch):
    fake = {"tailscale": FakeProvider("tailscale"), "ngrok": FakeProvider("ngrok", False)}
    monkeypatch.setattr(tunnel, "PROVIDERS", fake)
    return fake


def test_tunnel_status(client):
    res = client.get("/api/tunnel")
    assert res.status_code == 200
    rows = res.json()["data"]["providers"]
    assert [row["provider"] for row in rows] == ["tailscale", "ngrok"]
    assert rows[0]["running"] is False
    assert rows[1]["installed"] is False


def test_tunnel_start_stop_restart(client, providers):
    start = client.post("/api/tunnel/start", json={"provider": "tailscale"})
    assert start.status_code == 200
    assert start.json()["data"]["ok"] is True
    assert start.json()["data"]["url"] == "https://tailscale.example"

    stop = client.post("/api/tunnel/stop", json={"provider": "tailscale"})
    assert stop.json()["data"]["ok"] is True
    assert providers["tailscale"].url is None

    restart = client.post("/api/tunnel/restart", json={"provider": "tailscale"})
    assert restart.json()["data"]["ok"] is True
    assert providers["tailscale"].url == "https://tailscale.example"


def test_tunnel_action_validation(client):
    assert client.post("/api/tunnel/unknown", json={"provider": "tailscale"}).status_code == 400
    assert client.post("/api/tunnel/start", json={"provider": "other"}).status_code == 400
    assert client.post("/api/tunnel/start", content="bad").status_code == 400
