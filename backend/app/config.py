import os
from pydantic import BaseModel, Field, model_validator
from typing import Literal

MODEL = os.getenv("MODEL_PATH", "yolov8n.pt")
DB = os.getenv("DB_PATH", "crowd.db")


class Config(BaseModel):
    mode: Literal["simulation", "webcam", "file"] = "simulation"
    rows: int = Field(2, ge=1, le=6)
    cols: int = Field(3, ge=1, le=6)
    thresholds: tuple[int, int, int] = (5, 9, 14)
    surge: int = Field(7, ge=1)
    duration: int = Field(10, ge=1)

    @model_validator(mode="after")
    def ordered(self):
        a, b, c = self.thresholds
        if not 0 < a < b < c:
            raise ValueError("Use increasing positive thresholds")
        return self
