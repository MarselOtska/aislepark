"""One local video per gate event. No images are persisted."""
import argparse
import os
from collections import Counter
import json
from pathlib import Path
import re
import statistics
from urllib.request import Request, build_opener, ProxyHandler
from gate import NoRedirect
from urllib.error import HTTPError


def recognize(frames, model):
    votes = Counter()
    for frame in frames:
        results = model.predict(frame)
        if len(results) != 1 or not results[0].ocr:
            continue
        ocr = results[0].ocr
        score = ocr.confidence
        if not score:
            continue
        if isinstance(score, list):
            score = statistics.mean(score)
        plate = re.sub(r"[ -]", "", (ocr.text or "").upper())
        if score >= 0.9 and re.fullmatch("[A-Z0-9]{3,10}", plate):
            votes[plate] += 1
    if len(votes) == 1 and sum(votes.values()) >= 3:
        return next(iter(votes))
    raise SystemExit("Uncertain plate. Review manually.")


def frames(video):
    for _ in range(24):
        ok, image = video.read()
        if not ok:
            break
        yield image


if __name__ == "__main__":
    import cv2
    from fast_alpr import ALPR

    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["enter", "exit"])
    parser.add_argument("video", type=Path)
    parser.add_argument("--bay", type=int, choices=range(1, 25))
    parser.add_argument("--port", type=int, default=3000)
    parser.add_argument("--submit", action="store_true")
    args = parser.parse_args()
    if not args.video.is_file() or (args.action == "enter" and not args.bay):
        parser.error("Provide a local video and a bay for entry")
    video = cv2.VideoCapture(str(args.video.resolve()))
    try:
        plate = recognize(frames(video), ALPR())
    finally:
        video.release()
    if args.submit:
        payload = dict(action=args.action, plate=plate, bay=args.bay)
        request = Request(f"http://127.0.0.1:{args.port}/api/lot",
                          json.dumps(payload).encode(), {"Content-Type": "application/json", "Authorization": "Bearer " + os.getenv("CAMERA_TOKEN", "")})
        try:
            with build_opener(ProxyHandler({}), NoRedirect).open(request, timeout=10) as response:
                print("Recorded", response.status, json.load(response).get("id", ""))
        except HTTPError as error:
            raise SystemExit(f"Rejected ({error.code}). Check console.") from None
    else:
        print("Dry run:", plate)
