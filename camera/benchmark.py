"""Evaluate locally consented clips. Report aggregate counts without plate identifiers."""
import csv
import json
import re
import sys
from pathlib import Path
from scan import frames, recognize


def evaluate(manifest, predict):
    counts = dict(total=0, correct=0, rejected=0, incorrect=0)
    with manifest.open(newline="", encoding="utf-8") as source:
        for row in csv.DictReader(source):
            path = (manifest.parent / row["file"]).resolve()
            if not path.is_relative_to(manifest.parent.resolve()) or not path.is_file():
                raise ValueError("Invalid fixture path")
            if not re.fullmatch("[A-Z0-9]{3,10}", row["plate"]):
                raise ValueError("Expected normalized plate")
            counts["total"] += 1
            candidate = predict(path)
            outcome = "rejected" if candidate is None else "correct" if candidate == row["plate"] else "incorrect"
            counts[outcome] += 1
    if not counts["total"]:
        raise ValueError("No clips")
    return counts


if __name__ == "__main__":
    import cv2
    from fast_alpr import ALPR
    model = ALPR()

    def predict(path):
        video = cv2.VideoCapture(str(path))
        try:
            if not video.isOpened():
                raise ValueError("Unreadable clip")
            return recognize(frames(video), model)
        except SystemExit:
            return None
        finally:
            video.release()

    print(json.dumps(evaluate(Path(sys.argv[1]), predict)))
