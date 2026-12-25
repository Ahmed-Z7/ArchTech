"""ArchTech Python engine.

Sends hand landmarks to the site over a WebSocket. Gestures are recognised in
the site itself, so the camera, Python and demo engines all behave the same.

    python gesture_server.py            use the default camera
    ARCHTECH_SOURCE=1                   use another camera
    ARCHTECH_SOURCE=path/to/video.mp4   use a video file, for testing
"""
import asyncio
import json
import os

from fastapi import FastAPI, WebSocket, WebSocketDisconnect

from tracker import MODEL, Tracker

app = FastAPI(title="ArchTech hand tracking")
tracker = Tracker()

# Only pages from these addresses may read your hand positions.
ALLOWED = set(os.environ.get("ARCHTECH_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000,https://archtech-eg.vercel.app").split(","))


@app.get("/health")
def health():
    return {"ok": MODEL.exists(), "model": MODEL.exists()}


@app.websocket("/ws")
async def hands(socket: WebSocket):
    origin = socket.headers.get("origin")
    if origin and origin not in ALLOWED:
        await socket.close(code=1008)
        return
    await socket.accept()
    tracker.join()
    gone = asyncio.create_task(socket.receive())  # finishes when the client leaves
    seen = tracker.latest["seq"]
    try:
        while not gone.done():
            data = tracker.latest
            if data["seq"] != seen:
                seen = data["seq"]
                await socket.send_text(json.dumps(data))
            await asyncio.sleep(0.005)
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        gone.cancel()
        tracker.leave()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
