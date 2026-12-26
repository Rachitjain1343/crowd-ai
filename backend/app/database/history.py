import json
import sqlite3
from contextlib import closing
from app.config import DB


def history(mode, events=()):
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("CREATE TABLE IF NOT EXISTS alerts(mode TEXT, event TEXT)")
        if events:
            db.executemany("INSERT INTO alerts VALUES (?,?)",
                           [(mode, json.dumps(e)) for e in events])
        else:
            return [json.loads(row[0]) for row in db.execute(
                "SELECT event FROM alerts WHERE mode=? ORDER BY rowid DESC LIMIT 50",
                (mode,))]
