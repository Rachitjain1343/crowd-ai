from fastapi import FastAPI
from app.api.stream import router

app = FastAPI(title="Crowd AI")
app.include_router(router)


@app.get("/api/health")
def health():
    return {"status": "ok"}
