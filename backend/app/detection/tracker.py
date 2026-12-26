import cv2
import numpy as np
from .person_detector import detector


class Tracker:
    def __init__(self):
        self.model = detector()

    def process(self, data):
        frame = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("Invalid frame")
        boxes = self.model.track(frame, persist=True, tracker="bytetrack.yaml",
                                 classes=[0], conf=0.25, verbose=False)[0].boxes
        ids = boxes.id.int().tolist() if boxes.id is not None else [None] * len(boxes)
        return [coords + [track] for coords, track in zip(boxes.xyxyn.tolist(), ids)]
