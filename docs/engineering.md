# Engineering guide

## From video to ticket

Use Python 3.11 and a local clip of a single synthetic plate. With the web server running on its default port, run

```sh
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install -r camera/requirements.txt
python camera/scan.py enter /path/to/clip.mp4 --bay 2
python camera/scan.py enter /path/to/clip.mp4 --bay 2 --submit
python camera/scan.py exit /path/to/clip.mp4 --submit
```

The first invocation downloads detector and OCR models from upstream. Check their licenses and provenance before use. The dry run prints the candidate locally. Submission uses the server clock. A01–A06 map to 1–6, followed by B, C and D in order. Select an available bay before submitting. One invocation represents one event.

FastALPR runs a YOLOv9 plate detector and FastPlateOCR via ONNX Runtime. OpenCV reads up to 24 frames. Only single detections with mean OCR confidence of at least 0.90 and 3–10 ASCII letters or digits qualify. Spaces and hyphens are removed. Three agreeing qualifying frames and no competing qualifying plate are required. Ambiguity requires manual review. This simple rule needs local calibration. A consistent misread can still pass.

## Boundaries and invariants

- The React console uses TanStack Query for snapshots. Selection stays in the browser. Lenis honors reduced motion.
- The Next.js route accepts GET for a snapshot and POST for enter (plate, bay), exit (plate) or pay (id). JSON mutations return the updated snapshot. Invalid state returns 409. Loopback and origin checks limit browser access. Any local process can still issue requests.
- The ticket service owns tariffs and transitions. SQLite serializes changes with BEGIN IMMEDIATE. Partial unique indexes protect active bays and plates. An exit freezes the charge. Free stays settle immediately. A paid ticket cannot settle twice.
- SQLite lives in .local/parking.sqlite. Stop the server before deleting this demo database and its sidecars to reseed. Exports are separate. No migration or archival service is included.

## Releasing changes

Use npm run dev for development. Run the tests and a production build, inspect staged files and scan the commit with Gitleaks. Capture screenshots only from a new synthetic database. The ignore file uses an allowlist. Check git status carefully when adding file types. Report vulnerabilities through GitHub private vulnerability reporting if available. Never attach real footage, tickets or credentials to a public issue.
