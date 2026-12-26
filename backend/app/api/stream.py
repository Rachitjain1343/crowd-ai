import logging
import time
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool

from app.config import Config
from app.analytics.density_analyzer import counts
from app.analytics.risk_analyzer import Risk
from app.database.history import history
from app.utils.simulation import simulate

router = APIRouter()


@router.get("/api/alerts")
def alerts(mode: str = "simulation"):
    return history(mode)


def load_tracker():
    from app.detection.tracker import Tracker
    return Tracker()


@router.websocket("/ws")
async def stream(ws: WebSocket):
    await ws.accept()
    try:
        cfg = Config.model_validate(await ws.receive_json())
        risk = Risk(cfg)
        tracker = None if cfg.mode == "simulation" else await run_in_threadpool(load_tracker)
        start = time.monotonic()
        session = uuid4().hex
        while True:
            data = await ws.receive_bytes()
            boxes = (await run_in_threadpool(tracker.process, data) if tracker
                     else simulate(time.monotonic() - start))
            values = counts(boxes, cfg)
            levels, events = risk.update(time.monotonic(), values)
            stamp = datetime.now(timezone.utc).isoformat()
            for event in events:
                event.update(time=stamp, session=session, **cfg.model_dump())
            if events:
                await run_in_threadpool(history, cfg.mode, events)
            await ws.send_json(dict(time=stamp, mode=cfg.mode, boxes=boxes, counts=values,
                                    levels=levels, alerts=events, total=len(boxes)))
    except WebSocketDisconnect:
        return
    except Exception:
        logging.exception("Stream failed")
        await ws.close(code=1011, reason="Check settings, model and backend log")
