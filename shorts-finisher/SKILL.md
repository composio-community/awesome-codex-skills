---
name: shorts-finisher
description: Turn a raw AI-generated video into a publish-ready vertical Short in one command — 9:16 reframe, -14 LUFS loudness normalization, word-by-word karaoke captions, sharpen upscale, cover frame. Use when the user wants to finish, polish, or prepare a short video for YouTube Shorts / TikTok / Reels, add captions, fix quiet audio, or convert landscape AI video to vertical.
---

# ShortsFinisher

One-command finishing for AI-generated short videos. Local, free, no API keys.
Requires Python 3.10+ and ffmpeg (with libass).

## When to use

- User has a raw clip from an AI video generator and wants it publish-ready
- "Make this vertical / add captions / fix the volume / sharpen this 720p clip"
- Preparing Shorts / TikTok / Reels uploads in batch

## How to run

From this skill's directory:

```bash
python3 shorts-finisher.py <input.mp4> [--srt <subs.srt>] [--fit crop|pad]
```

- If the user has an SRT, pass `--srt`. Word timings are split evenly across each cue.
- If `faster-whisper` is installed, omitting `--srt` auto-transcribes with real word timestamps (`--model small` for better quality, `--lang zh` etc. to force language).
- If neither is available, captions are skipped with a note — everything else still runs. Tell the user they can `pip install faster-whisper` or provide an SRT.
- Use `--fit pad` when cropping would cut off the subject (wide scenes, gameplay HUD); default `crop` for talking heads / centered subjects.
- `--target-lufs -14` is the Shorts/TikTok/Reels standard; don't change unless asked.

## Reporting back

The CLI prints a measured report (resolution, loudness before → after in LUFS, caption word count, cover path). Relay those exact numbers to the user — they are measured with ffmpeg loudnorm before and after, not estimates. Mention the output file and cover image paths.

## Notes

- Output defaults to `<input>.shorts.mp4` plus `<input>.cover.jpg` next to the input.
- A 10s clip takes ~40s on CPU (two loudness measurement passes + encode). Warn the user for long inputs.
- Do not re-run on an already-processed `.shorts.mp4` unless asked; loudness/captions would double-apply.

## v0.2 flags
- `--hook` Hook Finder: best 3s by motion+audio energy, energy sparkline, cover from peak. Use by default and report the hook line.
- `--style karaoke|hormozi|neon|minimal` caption preset. CLI default is karaoke; pass `--style hormozi` for Shorts/TikTok-style bold captions.
- `--compare` emit shareable before/after GIF next to output.
