#!/usr/bin/env python3
"""
Generalized on-device British male narration + exact word-level timestamp generator
for vapor-content episodes.

Usage:
  npm run narrate -- --episode=ocean-sim
  npm run narrate -- --episode=tla101 --ref-audio /path/to/voice.wav --ref-text "..."

Reads:
  src/episodes/<episode>/script.json

Writes:
  public/audio/<episode>-narration.wav
  src/episodes/<episode>/narration.generated.json
"""
from __future__ import annotations

import argparse
import difflib
import json
import math
import re
import urllib.request
from pathlib import Path
from typing import Any

import mlx.core as mx
import mlx_whisper
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

VOICE_CLONE_MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"
WHISPER_MODEL = "mlx-community/whisper-large-v3-turbo"
OPENSLR_UK_URL = (
    "https://datasets-server.huggingface.co/first-rows"
    "?dataset=ylacombe/english_dialects&config=southern_male&split=train"
)
OPENSLR_UK_ROW_IDX = 68  # Crisp, young Southern British male studio speaker (4310)


def ensure_default_uk_reference(audio_dir: Path) -> tuple[Path, str]:
    ref_wav = audio_dir / "ref-uk-4310.wav"
    ref_txt = audio_dir / "ref-uk-4310.txt"
    if ref_wav.exists() and ref_txt.exists():
        return ref_wav, ref_txt.read_text(encoding="utf-8").strip()

    print("[narrate] Downloading OpenSLR 83 Southern British male studio reference (speaker 4310)...")
    with urllib.request.urlopen(OPENSLR_UK_URL) as resp:
        data = json.load(resp)
    row = data["rows"][OPENSLR_UK_ROW_IDX]["row"]
    src = row["audio"][0]["src"]
    txt = str(row["text"]).strip()
    audio_dir.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(src, ref_wav)
    ref_txt.write_text(txt + "\n", encoding="utf-8")
    print(f"[narrate] Cached {ref_wav}")
    return ref_wav, txt


def to_numpy_1d(arr: Any) -> np.ndarray:
    return np.asarray(arr, dtype=np.float32).reshape(-1)


def trim_edge_silence(
    audio: np.ndarray, sample_rate: int, threshold: float = 0.006
) -> np.ndarray:
    abs_a = np.abs(audio)
    nz = np.where(abs_a > threshold)[0]
    if len(nz) == 0:
        return audio
    pad_lead = int(0.035 * sample_rate)
    pad_tail = int(0.085 * sample_rate)
    start = max(0, int(nz[0]) - pad_lead)
    end = min(len(audio), int(nz[-1]) + pad_tail)
    return audio[start:end]


def normalize_token(word: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", word.lower())


def detect_tone(word: str, semantic_tones: dict[str, str]) -> str | None:
    cleaned = re.sub(r"^[^a-zA-Z0-9+_.\-]+|[^a-zA-Z0-9+_.\-]+$", "", word).lower()
    if cleaned in semantic_tones:
        return semantic_tones[cleaned]
    trimmed = cleaned.rstrip(".,!?:;—-")
    if trimmed in semantic_tones:
        return semantic_tones[trimmed]
    for piece in re.split(r"[—\-/]", trimmed):
        if piece in semantic_tones:
            return semantic_tones[piece]
    return None


def align_whisper_to_display(
    display_text: str,
    whisper_words: list[tuple[str, float, float]],
    clip_dur: float,
    semantic_tones: dict[str, str],
) -> list[dict[str, Any]]:
    display_words = display_text.split()
    if not display_words:
        return []

    if not whisper_words:
        step = clip_dur / len(display_words)
        return [
            {
                "text": w,
                "startSec": round(i * step, 3),
                "endSec": round((i + 1) * step, 3),
                **({"tone": t} if (t := detect_tone(w, semantic_tones)) else {}),
            }
            for i, w in enumerate(display_words)
        ]

    d_norm = [normalize_token(w) for w in display_words]
    w_norm = [normalize_token(w[0]) for w in whisper_words]

    sm = difflib.SequenceMatcher(None, d_norm, w_norm, autojunk=False)
    matched: list[tuple[float, float] | None] = [None] * len(display_words)

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                _, s, e = whisper_words[j1 + k]
                matched[i1 + k] = (s, e)
        elif tag == "replace" and (j2 - j1) > 0:
            span_start = whisper_words[j1][1]
            span_end = whisper_words[j2 - 1][2]
            span = max(0.12, span_end - span_start)
            sub_words = display_words[i1:i2]
            weights = [max(2, len(normalize_token(x))) for x in sub_words]
            tot = sum(weights)
            acc = 0.0
            for idx, wt in enumerate(weights):
                s = span_start + (acc / tot) * span
                acc += wt
                e = span_start + (acc / tot) * span
                matched[i1 + idx] = (s, e)

    n = len(display_words)
    for i in range(n):
        if matched[i] is not None:
            continue
        prev_end = matched[i - 1][1] if i > 0 and matched[i - 1] else 0.0
        next_start = clip_dur
        next_idx = n
        for j in range(i + 1, n):
            if matched[j] is not None:
                next_start = matched[j][0]
                next_idx = j
                break
        gap = max(0.08 * (next_idx - i), next_start - prev_end)
        step = gap / (next_idx - i)
        for k in range(i, next_idx):
            s = prev_end + (k - i) * step
            matched[k] = (s, s + step)

    out: list[dict[str, Any]] = []
    for i, dw in enumerate(display_words):
        s, e = matched[i] or (0.0, 0.1)
        s = max(0.0, min(clip_dur - 0.05, s))
        e = max(s + 0.07, min(clip_dur, e))
        tone = detect_tone(dw, semantic_tones)
        entry: dict[str, Any] = {
            "text": dw,
            "startSec": round(s, 3),
            "endSec": round(e, 3),
        }
        if tone:
            entry["tone"] = tone
        out.append(entry)
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", required=True, help="Episode directory name under src/episodes/")
    parser.add_argument("--ref-audio", default=None, help="Optional custom WAV voice reference")
    parser.add_argument("--ref-text", default=None, help="Transcript for custom WAV reference")
    parser.add_argument("--seed", type=int, default=200, help="Base deterministic PRNG seed")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parent.parent
    ep_dir = repo_root / "src" / "episodes" / args.episode
    script_path = ep_dir / "script.json"
    if not script_path.exists():
        raise SystemExit(f"Missing episode script: {script_path}")

    script_cfg = json.loads(script_path.read_text(encoding="utf-8"))
    stations: list[dict[str, Any]] = script_cfg["stations"]
    semantic_tones: dict[str, str] = {
        k.lower(): v for k, v in script_cfg.get("semanticTones", {}).items()
    }

    audio_dir = repo_root / "public" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    out_wav = audio_dir / f"{args.episode}-narration.wav"
    out_json = ep_dir / "narration.generated.json"
    tmp_cue_wav = audio_dir / f"_tmp_{args.episode}_cue.wav"

    if args.ref_audio:
        vp_path = Path(args.ref_audio).resolve()
        ref_text = args.ref_text or ""
        voice_label = vp_path.stem
    else:
        vp_path, ref_text = ensure_default_uk_reference(audio_dir)
        voice_label = "openslr83-uk-southern-male-4310"

    print(f"[narrate] Episode '{args.episode}' | model={VOICE_CLONE_MODEL} | voice={voice_label}")
    clone_model = load_model(VOICE_CLONE_MODEL)
    sample_rate = int(getattr(clone_model, "sample_rate", 24000))

    audio_chunks: list[np.ndarray] = []
    cursor_sec = 0.0
    stations_meta: list[dict[str, Any]] = []
    phrases_meta: list[dict[str, Any]] = []

    for st in stations:
        st_id = st["id"]
        st_start = cursor_sec

        lead_pause = float(st.get("pause_before", 0.35))
        if lead_pause > 0:
            audio_chunks.append(np.zeros(int(lead_pause * sample_rate), dtype=np.float32))
            cursor_sec += lead_pause

        for cue in st["cues"]:
            display_text: str = cue["display"]
            speak_text: str = cue.get("speak", display_text)
            pause_after = float(cue.get("pause_after", 0.42))

            mx.random.seed(args.seed + len(phrases_meta))
            results = list(
                clone_model.generate(
                    text=speak_text,
                    lang_code="english",
                    ref_audio=str(vp_path),
                    ref_text=ref_text,
                    temperature=0.55,
                    top_p=0.9,
                )
            )
            raw = np.concatenate([to_numpy_1d(r.audio) for r in results])
            trimmed = trim_edge_silence(raw, sample_rate)

            fade_n = min(int(0.01 * sample_rate), len(trimmed) // 4)
            if fade_n > 1:
                ramp = np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
                trimmed[:fade_n] *= ramp
                trimmed[-fade_n:] *= ramp[::-1]

            clip_dur = len(trimmed) / sample_rate

            sf.write(str(tmp_cue_wav), trimmed, sample_rate, subtype="PCM_16")
            w_res = mlx_whisper.transcribe(
                str(tmp_cue_wav),
                path_or_hf_repo=WHISPER_MODEL,
                language="en",
                word_timestamps=True,
                condition_on_previous_text=False,
            )
            whisper_words: list[tuple[str, float, float]] = []
            for seg in w_res.get("segments", []):
                for wd in seg.get("words", []):
                    wt = str(wd.get("word", "")).strip()
                    if wt:
                        whisper_words.append((wt, float(wd["start"]), float(wd["end"])))

            local_words = align_whisper_to_display(
                display_text, whisper_words, clip_dur, semantic_tones
            )
            global_words = [
                {
                    **w,
                    "startSec": round(cursor_sec + w["startSec"], 3),
                    "endSec": round(cursor_sec + w["endSec"], 3),
                }
                for w in local_words
            ]

            phrase_start = global_words[0]["startSec"] if global_words else round(cursor_sec, 3)
            phrase_end = global_words[-1]["endSec"] if global_words else round(cursor_sec + clip_dur, 3)

            phrases_meta.append(
                {
                    "stationId": st_id,
                    "text": display_text,
                    "startSec": phrase_start,
                    "endSec": phrase_end,
                    "words": global_words,
                }
            )

            audio_chunks.append(trimmed)
            cursor_sec += clip_dur

            if pause_after > 0:
                audio_chunks.append(np.zeros(int(pause_after * sample_rate), dtype=np.float32))
                cursor_sec += pause_after

            print(
                f"  [{st_id:14s}] {phrase_start:6.2f}s..{phrase_end:6.2f}s ({clip_dur:4.2f}s) | {display_text}"
            )

        stations_meta.append(
            {
                "id": st_id,
                "startSec": round(st_start, 3),
                "endSec": round(cursor_sec, 3),
            }
        )

    if tmp_cue_wav.exists():
        tmp_cue_wav.unlink()

    master = np.concatenate(audio_chunks)
    peak = float(np.max(np.abs(master))) or 1.0
    target_peak = 10 ** (-1.2 / 20.0)
    master = (master / peak) * target_peak

    sf.write(str(out_wav), master, sample_rate, subtype="PCM_16")

    total_sec = len(master) / sample_rate
    fps = int(script_cfg.get("fps", 30))
    total_frames = math.ceil(total_sec * fps)

    manifest = {
        "engine": "qwen3-tts-1.7b-mlx",
        "voice": voice_label,
        "sampleRate": sample_rate,
        "fps": fps,
        "totalDurationSec": round(total_sec, 3),
        "totalFrames": total_frames,
        "audioFile": f"audio/{args.episode}-narration.wav",
        "stations": stations_meta,
        "phrases": phrases_meta,
    }
    out_json.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"\n[narrate] Wrote {out_wav} ({total_sec:.2f}s, {total_frames} frames @ {fps}fps)")
    print(f"[narrate] Wrote {out_json} ({len(phrases_meta)} phrases)")


if __name__ == "__main__":
    main()
