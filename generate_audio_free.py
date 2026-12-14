"""Generate per-line MP3 files from voice-manifest.json using edge-tts."""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")


ROOT = Path(__file__).resolve().parent
MANIFEST_PATH = ROOT / "voice-manifest.json"
SETTINGS_PATH = ROOT / "voice-settings.json"
AUDIO_DIR = ROOT / "audio"


async def generate_one(edge_tts, record: dict, settings: dict, destination: Path) -> None:
    last_error = None
    for attempt in range(1, 4):
        try:
            communicate = edge_tts.Communicate(
                text=record["tts_text"],
                voice=settings["voice"],
                rate=settings["rate"],
                pitch=settings["pitch"],
                volume="+0%",
            )
            await communicate.save(str(destination))
            if not destination.exists() or destination.stat().st_size < 1000:
                raise RuntimeError("The service returned an empty or incomplete MP3.")
            return
        except Exception as error:  # Retry transient connection/service failures.
            last_error = error
            destination.unlink(missing_ok=True)
            if attempt < 3:
                await asyncio.sleep(attempt * 2)
    raise RuntimeError(f"{record['line_id']}: {last_error}") from last_error


async def run(overwrite: bool) -> int:
    try:
        import edge_tts
    except ImportError:
        print("Thiếu edge-tts. Cài bằng: python -m pip install -r requirements-audio.txt", file=sys.stderr)
        return 2

    records = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    settings_by_voice = json.loads(SETTINGS_PATH.read_text(encoding="utf-8"))
    AUDIO_DIR.mkdir(exist_ok=True)

    failures: list[str] = []
    generated = 0
    skipped = 0
    total = len(records)
    for index, record in enumerate(records, start=1):
        voice_id = record["voice_id"]
        settings = settings_by_voice.get(voice_id)
        if settings is None:
            failures.append(f"{record['line_id']}: chưa có cấu hình cho {voice_id}")
            continue

        destination = ROOT / record["audio_path"]
        destination.parent.mkdir(parents=True, exist_ok=True)
        if destination.exists() and destination.stat().st_size >= 1000 and not overwrite:
            skipped += 1
            print(f"[{index}/{total}] Đã có, bỏ qua: {record['line_id']}")
            continue

        print(f"[{index}/{total}] Đang tạo: {record['line_id']} · {record['speaker']}", flush=True)
        try:
            await generate_one(edge_tts, record, settings, destination)
            generated += 1
        except Exception as error:
            failures.append(str(error))
            print(f"  Lỗi: {error}", file=sys.stderr, flush=True)

    print(f"Hoàn tất: tạo {generated}, giữ lại {skipped}, lỗi {len(failures)} / {total}.")
    if failures:
        (ROOT / "audio-generation-errors.txt").write_text("\n".join(failures) + "\n", encoding="utf-8")
        print("Chi tiết lỗi nằm trong audio-generation-errors.txt; chạy lại để thử các file còn thiếu.")
        return 1
    (ROOT / "audio-generation-errors.txt").unlink(missing_ok=True)
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Tạo 112 file MP3 từ manifest thoại.")
    parser.add_argument("--overwrite", action="store_true", help="Tạo lại MP3 kể cả khi file đã tồn tại.")
    args = parser.parse_args()
    return asyncio.run(run(args.overwrite))


if __name__ == "__main__":
    raise SystemExit(main())
