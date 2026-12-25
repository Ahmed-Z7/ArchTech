"""Camera and hand tracking on one background thread, shared by every client."""
import os
import threading
import time
from pathlib import Path

import cv2
import mediapipe as mp
from mediapipe.tasks.python import BaseOptions, vision

MODEL = Path(__file__).resolve().parent.parent / "frontend" / "public" / "mediapipe" / "hand_landmarker.task"


class Tracker:
    """Opens the camera when the first client joins and closes it when the last one leaves."""

    def __init__(self, source=None):
        source = source if source is not None else os.environ.get("ARCHTECH_SOURCE", "0")
        self.source = int(source) if str(source).isdigit() else source
        self.latest = {"seq": 0, "hands": []}
        self._clients = 0
        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._thread = None

    def join(self):
        with self._lock:
            self._clients += 1
            if self._clients == 1:
                self._stop = threading.Event()
                self._thread = threading.Thread(target=self._run, args=(self._stop,), daemon=True)
                self._thread.start()

    def leave(self):
        with self._lock:
            self._clients -= 1
            if self._clients == 0:
                self._stop.set()

    def _publish(self, **data):
        self.latest = {"seq": self.latest["seq"] + 1, **data}

    def _run(self, stop):
        try:
            self._track(stop)
        except Exception as e:  # tell the page why, instead of leaving it waiting
            print(f"Hand tracking stopped: {e}")
            self._publish(hands=[], error="The Python engine stopped. The reason is printed in its window.")

    def _track(self, stop):
        # MediaPipe is given the file's bytes, because it cannot open some non-English Windows paths.
        options = vision.HandLandmarkerOptions(
            base_options=BaseOptions(model_asset_buffer=MODEL.read_bytes()),
            running_mode=vision.RunningMode.VIDEO,
            num_hands=2,
            min_hand_detection_confidence=0.6,
            min_hand_presence_confidence=0.6,
            min_tracking_confidence=0.6,
        )
        is_file = isinstance(self.source, str)
        camera = cv2.VideoCapture(self.source)
        camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
        camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        try:
            if not camera.isOpened():
                self._publish(hands=[], error="The Python engine could not open the camera. Close other programs that use it.")
                return
            start, last = time.monotonic(), -1
            with vision.HandLandmarker.create_from_options(options) as marker:
                while not stop.is_set():
                    ok, frame = camera.read()
                    if not ok and is_file:
                        camera.set(cv2.CAP_PROP_POS_FRAMES, 0)
                        ok, frame = camera.read()
                    if not ok:
                        self._publish(hands=[], error="The camera stopped sending pictures. Check its cable.")
                        return
                    # Timestamps must always go up, even if two frames arrive in the same millisecond.
                    last = max(last + 1, int((time.monotonic() - start) * 1000))
                    image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                    result = marker.detect_for_video(image, last)
                    self._publish(hands=[
                        {
                            "label": side[0].category_name or "Hand",
                            # Mirrored, so moving your right hand right moves things right.
                            "landmarks": [{"x": 1 - p.x, "y": p.y, "z": p.z} for p in points],
                        }
                        for points, side in zip(result.hand_landmarks, result.handedness)
                    ])
                    if is_file:
                        time.sleep(1 / 30)
        finally:
            camera.release()
