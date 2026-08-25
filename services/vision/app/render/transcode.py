from __future__ import annotations

import logging
import os
import shutil
import subprocess
from pathlib import Path


def resolve_ffmpeg() -> str | None:
    found = shutil.which("ffmpeg")
    if found:
        return found

    # winget's Gyan.FFmpeg portable installs live under
    # %LOCALAPPDATA%\Microsoft\WinGet\Packages\Gyan.FFmpeg*\...\bin\ffmpeg.exe
    local_app_data = os.environ.get("LOCALAPPDATA")
    if not local_app_data:
        return None

    packages_dir = Path(local_app_data) / "Microsoft" / "WinGet" / "Packages"
    try:
        for package_dir in sorted(packages_dir.glob("Gyan.FFmpeg*"), reverse=True):
            for candidate in sorted(package_dir.rglob("bin/ffmpeg.exe"), reverse=True):
                return str(candidate)
    except OSError:
        return None
    return None


def reencode_for_browsers(video_path: Path, timeout_seconds: int) -> bool:
    ffmpeg = resolve_ffmpeg()
    if ffmpeg is None:
        logging.getLogger(__name__).warning(
            "FFmpeg not found (checked PATH and winget install folders); "
            "skipping browser re-encode."
        )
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
