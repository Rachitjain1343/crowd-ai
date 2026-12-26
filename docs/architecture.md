# Monitoring session

Each browser opens one WebSocket. A real source loads its own YOLOv8n model with the person class and ByteTrack. Inference runs in a worker thread. The client draws the submitted frame with its matching reply. Playback can advance between samples. Timers use elapsed processing time, independent of video timestamps. The synthetic generator bypasses inference and shares the analytics code.

The bottom centre of each box selects a cell, numbered left to right then top to bottom from Z1. Each detection contributes to exactly one cell. Counts measure current occupancy. Track IDs have no cross-session meaning.

The risk engine compares each count with the minimum in a rolling five-second window. It emits one event per condition on activation. A gap longer than five seconds resets continuity. Reconnecting starts fresh rules and charts. SQLite retains event time, mode, session ID, settings, zone, condition and suggested action until manually cleared. History groups different cameras and files by mode.

The Vite development proxy forwards /api and /ws to FastAPI. Compose publishes both ports on loopback. Each inference connection consumes model memory. There is no authentication, automatic retention policy or high availability.
