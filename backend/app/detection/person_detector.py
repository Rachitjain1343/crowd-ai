from ultralytics import YOLO
from app.config import MODEL


def detector():
    return YOLO(MODEL)
