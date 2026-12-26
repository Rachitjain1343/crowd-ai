from collections import deque
from app.alerts.messages import ACTIONS


class Risk:
    def __init__(self, cfg):
        self.cfg = cfg
        self.history = deque()
        self.since = {}
        self.active = set()

    def update(self, now, values):
        if self.history and now - self.history[-1][0] > 5:
            self.history.clear()
            self.since.clear()
            self.active.clear()
        while self.history and self.history[0][0] < now - 5:
            self.history.popleft()
        self.history.append((now, values))
        current = set()
        levels = []
        for i, value in enumerate(values):
            level = sum(value >= t for t in self.cfg.thresholds)
            levels.append(level)
            if level == 3:
                current.add((i, "Critical count"))
            if value - min(v[i] for _, v in self.history) >= self.cfg.surge:
                current.add((i, "Rapid increase"))
            if level >= 2:
                start = self.since.setdefault(i, now)
                if now - start >= self.cfg.duration:
                    current.add((i, "Possible bottleneck"))
            else:
                self.since.pop(i, None)
        alerts = [dict(zone=i+1, kind=k, action=ACTIONS[k])
                  for i, k in sorted(current - self.active)]
        self.active = current
        return levels, alerts
