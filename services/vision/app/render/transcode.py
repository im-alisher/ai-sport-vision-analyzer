from __future__ import annotations

import shutil
import subprocess
from pathlib import Path


def reencode_for_browsers(video_path: Path, timeout_seconds: int) -> bool:
    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg is None:
        return False

    target = video_path.with_name(f"{video_path.stem}-web.mp4")
    command = [
        ffmpeg,
        "-y",
        "-loglevel",
        "error",
        "-i",
        str(video_path),
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "-an",
        str(target),
    ]

    try:
        subprocess.run(command, timeout=timeout_seconds, check=True)
    except (OSError, subprocess.TimeoutExpired, subprocess.CalledProcessError):
        target.unlink(missing_ok=True)
        return False

    video_path.unlink(missing_ok=True)
    target.rename(video_path)
    return True
