from fastapi.testclient import TestClient
import pytest
from app.main import app
from app.config import Config
from app.analytics.density_analyzer import counts
from app.analytics.risk_analyzer import Risk
from app.database import history


def test_grid():
    assert counts([[0, 0, .2, .5, 1], [.9, .4, 1, 1, 2]], Config()) == [0,0,0,1,0,1]


def test_thresholds():
    with pytest.raises(ValueError):
        Config(thresholds=[9, 3, 1])
    assert Risk(Config()).update(0, [4,5,9,14])[0] == [0,1,2,3]


def test_events():
    risk = Risk(Config(duration=3))
    risk.update(0, [2])
    assert len(risk.update(1, [14])[1]) == 2
    assert not risk.update(2, [14])[1]
    assert risk.update(4, [14])[1][0]["kind"] == "Possible bottleneck"
    risk.update(5, [0])
    assert len(risk.update(6, [15])[1]) == 2


def test_socket(tmp_path, monkeypatch):
    monkeypatch.setattr(history, "DB", tmp_path / "test.db")
    client = TestClient(app)
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"rows":1,"cols":1})
        ws.send_bytes(b"")
        msg = ws.receive_json()
        assert msg["total"] == sum(msg["counts"]) >= 14
        assert msg["levels"] == [3]
    assert client.get("/api/alerts").json() == msg["alerts"]
    assert client.get("/api/alerts?mode=file").json() == []
