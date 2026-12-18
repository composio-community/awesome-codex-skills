#!/usr/bin/env python3
"""ShortsFinisher - one-command finishing for AI-generated short videos."""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any, List, Optional, Tuple


# ---------------------------------------------------------------------------
# Errors
# ---------------------------------------------------------------------------

class FatalError(Exception):
    """Raised for unrecoverable conditions (missing binaries, bad input, etc.)."""

    def __init__(self, message: str, exit_code: int = 1) -> None:
        super().__init__(message)
        self.exit_code = exit_code


# ---------------------------------------------------------------------------
# Subprocess helpers
# ---------------------------------------------------------------------------

def _which(name: str) -> Optional[str]:
    return shutil.which(name)


def _require_binaries() -> Tuple[str, str]:
    ffmpeg = _which("ffmpeg")
    ffprobe = _which("ffprobe")
    if not ffmpeg or not ffprobe:
        missing = [n for n, p in (("ffmpeg", ffmpeg), ("ffprobe", ffprobe)) if not p]
        raise FatalError(
            f"Required binary not found on PATH: {', '.join(missing)}. "
            "Please install FFmpeg (with libass, loudnorm, unsharp).",
            exit_code=2,
        )
    return ffmpeg, ffprobe


def _run(cmd: List[str], cwd: Optional[str] = None, timeout: Optional[int] = None) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        cwd=cwd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        timeout=timeout,
    )


def _tail(text: str, lines: int = 12) -> str:
    parts = [ln for ln in text.strip().splitlines() if ln.strip()]
    return "\n".join(parts[-lines:])


# ---------------------------------------------------------------------------
# Probing
# ---------------------------------------------------------------------------

def probe(path: Path, ffprobe: str) -> dict:
    """Return {'width','height','duration','has_audio'} via ffprobe JSON."""
    if not path.exists():
        raise FatalError(f"Input file not found: {path}", exit_code=2)
    cmd = [
        ffprobe, "-v", "error", "-print_format", "json",
        "-show_streams", "-show_format", str(path),
    ]
    res = _run(cmd)
    if res.returncode != 0:
        raise FatalError(
            f"ffprobe failed on {path}:\n{_tail(res.stderr)}", exit_code=2
        )
    data = json.loads(res.stdout or "{}")
    streams = data.get("streams", [])
    fmt = data.get("format", {})

    vstream = next((s for s in streams if s.get("codec_type") == "video"), None)
    astream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    if not vstream:
        raise FatalError(f"No video stream found in {path}", exit_code=2)

    width = int(vstream.get("width") or 0)
    height = int(vstream.get("height") or 0)
    # handle rotation metadata (phone videos)
    if (vstream.get("side_data_list") or []) or vstream.get("tags", {}).get("rotate"):
        rotate = 0
        try:
            for sd in vstream.get("side_data_list", []) or []:
                if "rotation" in sd:
                    rotate = int(sd["rotation"])
        except Exception:
            rotate = 0
        if rotate in (90, -90, 270, -270):
            width, height = height, width

    duration = 0.0
    for candidate in (fmt.get("duration"), vstream.get("duration")):
        try:
            if candidate is not None:
                duration = float(candidate)
                break
        except (TypeError, ValueError):
            continue

    return {
        "width": width,
        "height": height,
        "duration": duration,
        "has_audio": astream is not None,
    }


# ---------------------------------------------------------------------------
# Loudness measurement
# ---------------------------------------------------------------------------

def measure_loudness(path: Path, ffmpeg: str) -> dict:
    """Run loudnorm measurement pass; return parsed JSON block."""
    cmd = [
        ffmpeg, "-hide_banner", "-nostats", "-i", str(path),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
        "-f", "null", "-",
    ]
    res = _run(cmd)
    if res.returncode != 0:
        raise FatalError(
            f"ffmpeg loudness measurement failed:\n{_tail(res.stderr)}"
        )
    stderr = res.stderr or ""
    # Find last JSON object containing input_i
    match = None
    for m in re.finditer(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr, re.DOTALL):
        match = m
    if not match:
        raise FatalError(
            "Could not parse loudnorm measurement JSON from ffmpeg stderr."
        )
    return json.loads(match.group(0))


# ---------------------------------------------------------------------------
# Subtitles
# ---------------------------------------------------------------------------

Word = Tuple[str, float, float, int]  # text, start, end, segment id


def parse_srt(path: Path) -> List[Tuple[float, float, str]]:
    """Parse SRT into [(start, end, text)] cues."""
    raw = path.read_text(encoding="utf-8", errors="replace")
    raw = raw.replace("\r\n", "\n").replace("\r", "\n")
    blocks = re.split(r"\n\s*\n", raw.strip())
    cues: List[Tuple[float, float, str]] = []

    time_re = re.compile(
        r"(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})\s*-->\s*"
        r"(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})"
    )

    for block in blocks:
        lines = [ln for ln in block.split("\n") if ln.strip()]
        if not lines:
            continue
        ts_idx = None
        for i, ln in enumerate(lines):
            if time_re.search(ln):
                ts_idx = i
                break
        if ts_idx is None:
            continue
        m = time_re.search(lines[ts_idx])
        assert m is not None
        h1, m1, s1, ms1, h2, m2, s2, ms2 = m.groups()
        start = int(h1) * 3600 + int(m1) * 60 + int(s1) + int(ms1.ljust(3, "0")) / 1000.0
        end = int(h2) * 3600 + int(m2) * 60 + int(s2) + int(ms2.ljust(3, "0")) / 1000.0
        text = " ".join(lines[ts_idx + 1:]).strip()
        # strip SRT formatting tags
        text = re.sub(r"<[^>]+>", "", text)
        if text and end > start:
            cues.append((start, end, text))
    return cues


def split_words_evenly(cues: List[Tuple[float, float, str]]) -> List[Word]:
    """Turn SRT cues into word timings by splitting words evenly over the cue."""
    words: List[Word] = []
    for seg_id, (start, end, text) in enumerate(cues):
        tokens = [t for t in re.split(r"\s+", text.strip()) if t]
        if not tokens:
            continue
        dur = max(end - start, 0.001)
        step = dur / len(tokens)
        for i, tok in enumerate(tokens):
            ws = start + i * step
            we = start + (i + 1) * step
            words.append((tok, ws, we, seg_id))
    words.sort(key=lambda w: w[1])
    return words


def transcribe_words(audio_path: Path, model: str) -> List[Word]:
    """Transcribe using faster-whisper with word timestamps."""
    try:
        from faster_whisper import WhisperModel  # type: ignore
    except ImportError as exc:
        raise RuntimeError("faster-whisper not installed") from exc

    wm = WhisperModel(model, device="cpu", compute_type="int8")
    segments, _info = wm.transcribe(
        str(audio_path), word_timestamps=True, vad_filter=False,
    )
    words: List[Word] = []
    for seg_id, seg in enumerate(segments):
        for w in (seg.words or []):
            text = (w.word or "").strip()
            if text:
                words.append((text, float(w.start), float(w.end), seg_id))
    words.sort(key=lambda w: w[1])
    return words


ASS_ESCAPE_RE = re.compile(r"([\\{}])")


def _ass_escape(text: str) -> str:
    """Escape ASS override-significant characters in a text run."""
    text = text.replace("\n", " ")
    # Braces start override blocks; backslash starts an escape.
    text = text.replace("\\", "\\\\")
    text = text.replace("{", "\\{").replace("}", "\\}")
    return text


def group_words_into_lines(
    words: List[Word], max_words: int = 4, max_duration: float = 2.5
) -> List[List[Word]]:
    """Group words into lines of max_words and max_duration."""
    lines: List[List[Word]] = []
    cur: List[Word] = []
    for w in words:
        if not cur:
            cur = [w]
            continue
        spans = w[2] - cur[0][1]
        gap = w[1] - cur[-1][2]
        if len(cur) >= max_words or spans > max_duration or gap > 0.35 or w[3] != cur[-1][3]:
            lines.append(cur)
            cur = [w]
        else:
            cur.append(w)
    if cur:
        lines.append(cur)
    return lines


def build_ass(words: List[Word], out_path: Path, style_name: str = 'karaoke') -> None:
    """Build a karaoke ASS file with word-level \\k tags."""
    st = CAPTION_STYLES.get(style_name, CAPTION_STYLES["karaoke"])
    # ASS karaoke: PrimaryColour = sung/highlight, SecondaryColour = unsung
    style_line = (
        f"Style: Default,DejaVu Sans,{st['font_size']},{st['highlight_color']},"
        f"{st['primary_color']},&H00000000,&H80000000,{-1 if st['bold'] else 0},0,0,0,"
        f"100,100,0,0,1,{st['outline']},{st['shadow']},{st['alignment']},60,60,{st['margin_v']},1"
    )
    header = (
        "[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n"
        "WrapStyle: 2\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, "
        "BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, "
        "BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n"
        + style_line + "\n\n[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )

    def fmt_ts(t: float) -> str:
        t = max(t, 0.0)
        h = int(t // 3600)
        m = int((t % 3600) // 60)
        s = t % 60.0
        return f"{h}:{m:02d}:{s:05.2f}"

    lines = group_words_into_lines(words)
    events: List[str] = []
    for line in lines:
        if not line:
            continue
        start = line[0][1]
        end = line[-1][2]
        if end <= start:
            end = start + 0.05
        parts: List[str] = []
        for idx, (text, ws, we, _seg) in enumerate(line):
            # \k uses centiseconds; compute duration from word span
            # For the last word, extend to line end if needed.
            if idx < len(line) - 1:
                dur = max(we - ws, 0.01)
            else:
                dur = max(end - ws, 0.01)
            cs = max(int(round(dur * 100)), 1)
            disp = text.upper() if st.get("uppercase") else text
            parts.append(f"{{\\k{cs}}}{_ass_escape(disp)}")
        text_ass = " ".join(parts)
        events.append(
            f"Dialogue: 0,{fmt_ts(start)},{fmt_ts(end)},Default,,0,0,0,,{text_ass}"
        )

    out_path.write_text(header + "\n".join(events) + "\n", encoding="utf-8")


# ---------------------------------------------------------------------------
# Filtergraph construction
# ---------------------------------------------------------------------------

def build_video_filter(
    src_w: int, src_h: int, fit: str, upscale: bool, has_subs: bool, ass_name: str,
) -> str:
    """Build the video filter chain string (excluding audio)."""
    W, H = 1080, 1920

    # Determine target render size.
    if upscale:
        tw, th = W, H
    else:
        # Keep native width but enforce 9:16 aspect at that width.
        tw = src_w if src_w <= W else W
        th = int(round(tw * 16 / 9))
        # round to even
        th = th + (th % 2)

    will_upscale = src_w < tw or src_h < th

    parts: List[str] = []

    if fit == "crop":
        # scale to fill then center crop
        parts.append(
            f"scale={tw}:{th}:force_original_aspect_ratio=increase:flags=lanczos"
        )
        parts.append(f"crop={tw}:{th}")
    else:  # pad with blurred background
        # Split into bg (blurred, scaled to fill) and fg (scaled to fit width)
        parts.append(f"split=2[bg][fg]")
        parts.append(
            f"[bg]scale={tw}:{th}:force_original_aspect_ratio=increase:flags=lanczos,"
            f"crop={tw}:{th},boxblur=40:2[bgx]"
        )
        parts.append(
            f"[fg]scale={tw}:{th}:force_original_aspect_ratio=decrease:flags=lanczos[fgx]"
        )
        parts.append(
            f"[bgx][fgx]overlay=(W-w)/2:(H-h)/2:format=auto"
        )

    # unsharp when upscaling (or if we transformed dimensions upward)
    if will_upscale:
        parts.append("unsharp=5:5:0.8:5:5:0.0")

    # subtitles last (burn-in on final frames)
    if has_subs:
        parts.append(f"ass={ass_name}")

    return ",".join(parts)


# ---------------------------------------------------------------------------
# Main render
# ---------------------------------------------------------------------------

def render(
    ffmpeg: str,
    input_path: Path,
    output_path: Path,
    vfilter: str,
    has_audio: bool,
    measured: Optional[dict],
    target_lufs: float,
    tempdir: Path,
) -> None:
    """Run the final encode."""
    cmd: List[str] = [
        ffmpeg, "-hide_banner", "-y",
        "-i", str(input_path.resolve()),
    ]

    if has_audio:
        af = (
            f"loudnorm=I={target_lufs}:TP=-1.5:LRA=11:"
            f"measured_I={measured['input_i']}:"
            f"measured_LRA={measured['input_lra']}:"
            f"measured_TP={measured['input_tp']}:"
            f"measured_thresh={measured['input_thresh']}:"
            f"offset={measured['target_offset']}:"
            f"linear=true:print_format=summary"
        )
        cmd += ["-af", af]

    cmd += [
        "-vf", vfilter,
        "-c:v", "libx264", "-crf", "18", "-preset", "veryfast",
        "-pix_fmt", "yuv420p",
    ]
    if has_audio:
        cmd += ["-c:a", "aac", "-b:a", "160k"]
    cmd += [
        "-movflags", "+faststart",
        str(output_path.resolve()),
    ]

    res = _run(cmd, cwd=str(tempdir))
    if res.returncode != 0:
        raise FatalError(
            "ffmpeg render failed:\n" + _tail(res.stderr, lines=15),
            exit_code=1,
        )


def extract_cover(ffmpeg: str, video: Path, cover_path: Path, duration: float, at: float = None) -> None:
    """Extract a cover JPEG frame (at=peak time when hook analysis ran)."""
    ts = at if at is not None else min(1.0, max(duration / 2.0, 0.0))
    ts = min(max(ts, 0.0), max(duration - 0.1, 0.0))
    cmd = [
        ffmpeg, "-hide_banner", "-y",
        "-ss", f"{ts:.3f}",
        "-i", str(video),
        "-frames:v", "1",
        "-q:v", "2",
        str(cover_path),
    ]
    res = _run(cmd)
    if res.returncode != 0:
        raise FatalError(
            "ffmpeg cover extraction failed:\n" + _tail(res.stderr, lines=10)
        )


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

# --- v0.2: hook analysis, caption styles, compare GIF (DeepSeek-written, verified) ---
CAPTION_STYLES = {
    "karaoke": dict(font_size=72, primary_color="&H00FFFFFF", highlight_color="&H0000FFFF",
                    outline=3, shadow=1, bold=1, uppercase=False, margin_v=140, alignment=2),
    "hormozi": dict(font_size=92, primary_color="&H00FFFFFF", highlight_color="&H0000FF00",
                    outline=8, shadow=3, bold=1, uppercase=True, margin_v=260, alignment=2),
    "neon": dict(font_size=96, primary_color="&H00FFFF00", highlight_color="&H00FF00FF",
                 outline=4, shadow=4, bold=1, uppercase=True, margin_v=180, alignment=2),
    "minimal": dict(font_size=54, primary_color="&H00FFFFFF", highlight_color="&H00FFFFFF",
                    outline=1, shadow=0, bold=0, uppercase=False, margin_v=120, alignment=2),
}

ASS_STYLE_FORMAT = (
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, "
    "BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, "
    "BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding"
)


def style_ass_header(style: dict, width: int, height: int) -> str:
    scale = height / 1920.0
    fs = max(1, int(round(style.get("font_size", 72) * scale)))
    outline = max(0, int(round(style.get("outline", 3) * scale)))
    shadow = max(0, int(round(style.get("shadow", 1) * scale)))
    margin_v = max(0, int(round(style.get("margin_v", 140) * scale)))
    margin_h = max(0, int(round(width * 0.04)))
    bold = -1 if style.get("bold", 1) else 0
    alignment = int(style.get("alignment", 2))
    primary = style.get("primary_color", "&H00FFFFFF")
    secondary = style.get("highlight_color", "&H0000FFFF")
    outline_c = "&H00000000"
    back_c = "&H80000000"
    line = (
        f"Style: Default,Arial,{fs},{primary},{secondary},{outline_c},{back_c},"
        f"{bold},0,0,0,100,100,0,0,1,{outline},{shadow},{alignment},"
        f"{margin_h},{margin_h},{margin_v},1"
    )
    return "[V4+ Styles]\n" + ASS_STYLE_FORMAT + "\n" + line + "\n"

def analyze_hook(ffmpeg: str, video: Path, duration: float) -> dict:
    frame_size = 64 * 36

    vproc = subprocess.run(
        [
            ffmpeg, "-v", "error", "-i", str(video), "-an",
            "-vf", "fps=2,scale=64:36,format=gray",
            "-f", "rawvideo", "-pix_fmt", "gray", "pipe:1",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    if vproc.returncode != 0:
        raise FatalError("ffmpeg video decode failed")

    vraw = vproc.stdout
    motion = []
    prev = None
    for i in range(0, len(vraw) - frame_size + 1, frame_size):
        frame = vraw[i:i + frame_size]
        if prev is None:
            motion.append(0.0)
        else:
            motion.append(
                sum(abs(a - b) for a, b in zip(frame, prev)) / frame_size
            )
        prev = frame

    n_buckets = max(1, math.ceil(duration * 2), len(motion))
    motion = motion[:n_buckets] + [0.0] * max(0, n_buckets - len(motion))

    aproc = subprocess.run(
        [
            ffmpeg, "-v", "error", "-i", str(video), "-vn",
            "-ac", "1", "-ar", "8000",
            "-f", "s16le", "-acodec", "pcm_s16le", "pipe:1",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.DEVNULL,
        check=False,
    )

    audio = [0.0] * n_buckets
    if aproc.returncode == 0 and aproc.stdout:
        raw = aproc.stdout
        n_samples = len(raw) // 2
        samples = struct.unpack("<%dh" % n_samples, raw[:n_samples * 2])
        for b in range(n_buckets):
            chunk = samples[b * 4000:(b + 1) * 4000]
            if chunk:
                audio[b] = math.sqrt(sum(x * x for x in chunk) / len(chunk))

    def norm(vals):
        if not vals:
            return []
        mn = min(vals)
        mx = max(vals)
        if mx - mn < 1e-12:
            return [0.0] * len(vals)
        return [(v - mn) / (mx - mn) for v in vals]

    motion_n = norm(motion)
    audio_n = norm(audio)
    combined = [
        0.6 * motion_n[i] + 0.4 * audio_n[i]
        for i in range(n_buckets)
    ]

    if n_buckets >= 6:
        best_start_idx = 0
        best_mean = -1.0
        for i in range(n_buckets - 5):
            m = sum(combined[i:i + 6]) / 6.0
            if m > best_mean:
                best_mean = m
                best_start_idx = i
        best_start = best_start_idx * 0.5
        best_end = min(duration, best_start + 3.0)
    else:
        best_start = 0.0
        best_end = min(duration, 3.0)
        best_mean = sum(combined) / len(combined) if combined else 0.0

    overall = sum(combined) / len(combined) if combined else 0.0
    if overall <= 1e-9:
        score = 0
    else:
        score = int(round(100.0 * (best_mean - overall) / overall))
        score = max(0, min(100, score))

    if combined:
        peak_idx = max(range(len(combined)), key=combined.__getitem__)
        peak_time = min(duration, peak_idx * 0.5)
    else:
        peak_time = 0.0

    n_seconds = max(1, math.ceil(duration))
    timeline = []
    for s in range(n_seconds):
        vals = combined[s * 2:s * 2 + 2]
        timeline.append(sum(vals) / len(vals) if vals else 0.0)

    blocks = " ▁▂▃▄▅▆▇█"
    sparkline = "".join(
        blocks[max(0, min(8, int(round(v * 8))))] for v in timeline
    )

    return {
        "best_start": best_start,
        "best_end": best_end,
        "score": score,
        "peak_time": peak_time,
        "timeline": timeline,
        "sparkline": sparkline,
    }

def make_compare_gif(ffmpeg: str, before: Path, after: Path, out_gif: Path, seconds: float = 4.0) -> None:
    out_gif.parent.mkdir(parents=True, exist_ok=True)
    s = f"{seconds:.3f}"

    def build(labels: bool):
        d0 = d1 = ""
        if labels:
            style = "fontsize=28:fontcolor=white:box=1:boxcolor=black@0.7:x=10:y=10"
            d0 = f",drawtext=text='BEFORE':{style}"
            d1 = f",drawtext=text='AFTER':{style}"
        fc = (
            f"[0:v]trim=0:{s},setpts=PTS-STARTPTS,fps=8,scale=-2:270{d0}[v0];"
            f"[1:v]trim=0:{s},setpts=PTS-STARTPTS,fps=8,scale=-2:270{d1}[v1];"
            f"[v0][v1]hstack=inputs=2[st];"
            f"[st]split[pa][pb];"
            f"[pa]palettegen[p];"
            f"[pb][p]paletteuse[out]"
        )
        return [ffmpeg, "-y", "-i", str(before), "-i", str(after),
                "-filter_complex", fc, "-map", "[out]", "-t", s,
                "-loop", "0", str(out_gif)]

    last = ""
    for labels in (True, False):
        try:
            r = subprocess.run(build(labels), capture_output=True, text=True, timeout=180)
        except Exception as e:
            last = str(e)
            continue
        if r.returncode == 0:
            return
        last = (r.stderr or "")[-2000:]
    raise FatalError(f"ffmpeg compare gif failed: {last}")


def parse_args(argv: Optional[List[str]] = None) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        prog="shorts-finisher",
        description="One-command finishing for AI-generated short videos.",
    )
    p.add_argument("input", type=Path, help="Input video file")
    p.add_argument("-o", "--output", type=Path, default=None,
                   help="Output path (default: INPUT.shorts.mp4)")
    p.add_argument("--srt", type=Path, default=None,
                   help="SRT subtitle file to burn in")
    p.add_argument("--no-subs", action="store_true",
                   help="Skip subtitle burn-in entirely")
    p.add_argument("--fit", choices=["crop", "pad"], default="crop",
                   help="How to fit 9:16 (default: crop)")
    p.add_argument("--target-lufs", type=float, default=-14.0,
                   help="Target integrated loudness (default: -14)")
    p.add_argument("--no-upscale", action="store_true",
                   help="Do not upscale beyond native resolution")
    p.add_argument("--cover", type=Path, default=None,
                   help="Cover image output path (default: stem.cover.jpg)")
    p.add_argument("--model", default="base",
                   help="Whisper model name for transcription (default: base)")
    p.add_argument("--style", choices=sorted(CAPTION_STYLES), default="karaoke",
                   help="Caption style preset (default: karaoke)")
    p.add_argument("--hook", action="store_true",
                   help="Analyze motion+audio energy, report Hook Score and best 3s, cover from peak frame")
    p.add_argument("--compare", action="store_true",
                   help="Also write a shareable before/after GIF next to the output")
    p.add_argument("--lang", default="auto",
                   help="Whisper language code (default: auto)")
    return p.parse_args(argv)


def main(argv: Optional[List[str]] = None) -> int:
    t0 = time.time()
    args = parse_args(argv)

    input_path: Path = args.input
    if not input_path.exists():
        print(f"shorts-finisher: input not found: {input_path}", file=sys.stderr)
        return 2

    try:
        ffmpeg, ffprobe = _require_binaries()
    except FatalError as exc:
        print(f"shorts-finisher: {exc}", file=sys.stderr)
        return exc.exit_code

    try:
        in_info = probe(input_path, ffprobe)
    except FatalError as exc:
        print(f"shorts-finisher: {exc}", file=sys.stderr)
        return exc.exit_code

    # Defaults
    if args.output is None:
        args.output = input_path.with_name(input_path.stem + ".shorts.mp4")
    if args.cover is None:
        args.cover = input_path.with_name(input_path.stem + ".cover.jpg")

    output_path: Path = args.output
    cover_path: Path = args.cover
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cover_path.parent.mkdir(parents=True, exist_ok=True)

    # ------------------------------------------------------------------
    # Subtitles
    # ------------------------------------------------------------------
    words: Optional[List[Word]] = None
    subs_note = ""
    subs_used = False

    if args.no_subs:
        subs_note = "skipped (--no-subs)"
    elif args.srt is not None:
        if not args.srt.exists():
            print(f"shorts-finisher: SRt not found: {args.srt}", file=sys.stderr)
            return 2
        cues = parse_srt(args.srt)
        words = split_words_evenly(cues)
        if words:
            subs_used = True
        else:
            subs_note = f"skipped (no cues parsed from {args.srt.name})"
    else:
        # try faster-whisper
        if not in_info["has_audio"]:
            subs_note = "skipped (no audio stream to transcribe)"
        else:
            try:
                words = transcribe_words(input_path, args.model)
                if words:
                    subs_used = True
                else:
                    subs_note = "skipped (transcription returned no words)"
            except (ImportError, RuntimeError) as exc:
                if "not installed" in str(exc):
                    subs_note = (
                        "skipped (no --srt given and faster-whisper not installed; "
                        "pip install faster-whisper or pass --srt)"
                    )
                else:
                    subs_note = f"skipped (transcription error: {exc})"
            except Exception as exc:
                subs_note = f"skipped (transcription error: {exc})"

    # ------------------------------------------------------------------
    # Loudness measurement
    # ------------------------------------------------------------------
    measured: Optional[dict] = None
    if in_info["has_audio"]:
        try:
            measured = measure_loudness(input_path, ffmpeg)
        except FatalError as exc:
            print(f"shorts-finisher: {exc}", file=sys.stderr)
            return exc.exit_code

    # ------------------------------------------------------------------
    # Build filtergraph in temp dir (so ass= can use a relative filename)
    # ------------------------------------------------------------------
    with tempfile.TemporaryDirectory(prefix="shorts-finisher_") as td:
        tempdir = Path(td)
        ass_name = "subs.ass"
        if subs_used and words:
            build_ass(words, tempdir / ass_name, args.style)
        else:
            ass_name = ""

        vfilter = build_video_filter(
            src_w=in_info["width"],
            src_h=in_info["height"],
            fit=args.fit,
            upscale=not args.no_upscale,
            has_subs=subs_used,
            ass_name=ass_name,
        )

        try:
            render(
                ffmpeg=ffmpeg,
                input_path=input_path,
                output_path=output_path,
                vfilter=vfilter,
                has_audio=in_info["has_audio"],
                measured=measured,
                target_lufs=args.target_lufs,
                tempdir=tempdir,
            )
        except FatalError as exc:
            print(f"shorts-finisher: {exc}", file=sys.stderr)
            return exc.exit_code

    # ------------------------------------------------------------------
    # Probe output + measure loudness on output
    # ------------------------------------------------------------------
    try:
        out_info = probe(output_path, ffprobe)
    except FatalError as exc:
        print(f"shorts-finisher: {exc}", file=sys.stderr)
        return exc.exit_code

    output_lufs: Optional[float] = None
    if out_info["has_audio"]:
        try:
            out_loud = measure_loudness(output_path, ffmpeg)
            output_lufs = float(out_loud.get("input_i", "nan"))
        except FatalError:
            output_lufs = None

    # Hook analysis (motion + audio energy)
    hook = None
    if args.hook:
        try:
            hook = analyze_hook(ffmpeg, input_path, in_info["duration"])
        except Exception as exc:
            print(f"shorts-finisher: hook analysis failed: {exc}", file=sys.stderr)

    # Compare GIF (shareable before/after)
    compare_str = None
    if args.compare:
        gif_path = output_path.with_name(output_path.stem + ".compare.gif")
        try:
            make_compare_gif(ffmpeg, input_path, output_path, gif_path)
            compare_str = str(gif_path)
        except Exception as exc:
            print(f"shorts-finisher: compare GIF failed: {exc}", file=sys.stderr)

    # ------------------------------------------------------------------
    # Cover
    # ------------------------------------------------------------------
    cover_str = str(cover_path)
    try:
        extract_cover(ffmpeg, output_path, cover_path, out_info["duration"], at=(hook['peak_time'] if hook else None))
    except FatalError as exc:
        print(f"shorts-finisher: {exc}", file=sys.stderr)
        cover_str = "(failed)"

    # ------------------------------------------------------------------
    # Report
    # ------------------------------------------------------------------
    elapsed = time.time() - t0

    in_lufs_str = (
        f"{float(measured['input_i']):.1f} LUFS"
        if measured else "n/a"
    )
    if output_lufs is not None and not math.isnan(output_lufs):
        out_lufs_str = f"{output_lufs:.1f} LUFS"
        loud_line = (
            f"{in_lufs_str} -> {out_lufs_str} "
            f"(target {args.target_lufs:.0f})"
        )
    elif in_info["has_audio"]:
        loud_line = f"{in_lufs_str} -> (measurement unavailable)"
    else:
        loud_line = "skipped (no audio stream)"

    if subs_used and words:
        subs_line = f"{len(words)} words burned in ({args.style} style)"
    else:
        subs_line = subs_note if subs_note else "skipped"

    lines = [
        "ShortsFinisher report",
        f"  input: {in_info['width']}x{in_info['height']}, "
        f"{in_info['duration']:.1f}s",
        f"  output: {out_info['width']}x{out_info['height']}, "
        f"{out_info['duration']:.1f}s",
        f"  loudness: {loud_line}",
        f"  subtitles: {subs_line}",
        f"  cover: {cover_str}",
    ]
    if hook:
        lines += [
            f"  hook: best 3s is +{hook['score']}% energy vs average  "
            f"{hook['best_start']:.1f}s-{hook['best_end']:.1f}s  peak {hook['peak_time']:.1f}s",
            f"  energy: {hook['sparkline']}",
        ]
    if compare_str:
        lines.append(f"  compare GIF: {compare_str}")
    lines += [
        f"  done in {elapsed:.1f}s -> {output_path}",
    ]
    print("\n".join(lines))
    return 0


if __name__ == "__main__":
    sys.exit(main())
