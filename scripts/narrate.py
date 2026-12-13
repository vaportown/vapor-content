#!/usr/bin/env python3
"""
Generate narration and align display words to the local recording.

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
import hashlib
import importlib.metadata
import json
import math
import re
import subprocess
import tempfile
import urllib.request
from urllib.parse import urlsplit
from pathlib import Path
from typing import Any

import mlx.core as mx
import mlx_whisper
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

VOICE_CLONE_MODEL = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"
VOICE_REV = "a6eb4f68e4b056f1215157bb696209bc82a6db48"
WHISPER_MODEL = "mlx-community/whisper-large-v3-turbo"
WHISPER_REV = "a4aaeec0636e6fef84abdcbe3544cb2bf7e9f6fb"
OPENSLR_UK_URL = (
    "https://datasets-server.huggingface.co/first-rows"
    "?dataset=ylacombe/english_dialects&config=southern_male&split=train"
)
OPENSLR_UK_ROW_IDX = 68
OPENSLR_UK_WAV_SHA = "cd342945e515520a9416025f29f129fec7c733a32255a5327c244e55bbb0e570"
OPENSLR_UK_TEXT_SHA = "8753c5a09a831539499ec75171acbf25578ca87ee99a23b3a8702860e9a7ab05"


def resolve_model(name: str, revision: str) -> str:
    from huggingface_hub import snapshot_download

    return snapshot_download(name, revision=revision, allow_patterns=["*.json", "*.safetensors", "*.txt"])


def ensure_default_uk_reference(audio_dir: Path) -> tuple[Path, str]:
    ref_wav = audio_dir / "ref-uk-4310.wav"
    ref_txt = audio_dir / "ref-uk-4310.txt"

    def verify(wav: Path, text: str) -> None:
        if (hashlib.sha256(wav.read_bytes()).hexdigest() != OPENSLR_UK_WAV_SHA or
                hashlib.sha256((text + "\n").encode()).hexdigest() != OPENSLR_UK_TEXT_SHA):
            raise ValueError("The OpenSLR 4310 reference changed. Check the source or supply --ref-audio and --ref-text.")

    if ref_wav.exists() and ref_txt.exists():
        text = ref_txt.read_text(encoding="utf-8").strip()
        verify(ref_wav, text)
        return ref_wav, text

    print("[narrate] Downloading OpenSLR 83 Southern British male studio reference (speaker 4310)...")
    with urllib.request.urlopen(OPENSLR_UK_URL, timeout=30) as resp:
        data = json.load(resp)
    row = data["rows"][OPENSLR_UK_ROW_IDX]["row"]
    src = row["audio"][0]["src"]
    if (str(row.get("speaker_id")) != "4310" or urlsplit(src).scheme != "https" or
            urlsplit(src).hostname != urlsplit(OPENSLR_UK_URL).hostname):
        raise ValueError("Expected OpenSLR 4310 from the Southern English dataset.")
    txt = str(row["text"]).strip()
    audio_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=audio_dir) as tmp:
        wav = Path(tmp) / ref_wav.name
        transcript = Path(tmp) / ref_txt.name
        with urllib.request.urlopen(src, timeout=30) as resp:
            wav.write_bytes(resp.read(2 * 1024 * 1024))
        verify(wav, txt)
        transcript.write_text(txt + "\n", encoding="utf-8")
        wav.replace(ref_wav)
        transcript.replace(ref_txt)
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

    # Reserve a little time for every remaining word. Whisper can align
    # several syllables to a single instant or past the last audio sample.
    step = min(0.03, clip_dur / n)
    starts: list[float] = []
    for i, match in enumerate(matched):
        lower = starts[-1] + step if starts else 0.0
        upper = clip_dur - (n - i) * step
        starts.append(max(lower, min(upper, match[0] if match else 0)))
    out: list[dict[str, Any]] = []
    for i, dw in enumerate(display_words):
        s = starts[i]
        end = starts[i + 1] if i + 1 < n else clip_dur
        e = min(end, max(s + 0.07, (matched[i] or (0.0, 0.1))[1]))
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


def level_voice(samples: np.ndarray, rate: int) -> np.ndarray:
    # Ride the whole line, preserving stress and pauses inside it. Estimate
    # level from active windows so a long hesitation cannot boost the gain.
    from scipy.signal import butter, sosfilt

    x = sosfilt(butter(2, 68, "highpass", fs=rate, output="sos"), samples)
    block = int(rate * 0.08)
    windows = np.pad(x, (0, -len(x) % block)).reshape(-1, block)
    power = np.mean(windows ** 2, axis=1)
    active = power[power > np.max(power) * 0.01]
    target = 0.118 / math.sqrt(np.mean(active))
    # Round isolated peaks before normalizing the assembled programme.
    return (0.72 * np.tanh(x * target / 0.72)).astype(np.float32)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--episode", required=True, help="Episode directory name under src/episodes/")
    parser.add_argument("--ref-audio", default=None, help="Optional custom WAV voice reference")
    parser.add_argument("--ref-text", default=None, help="Transcript for custom WAV reference")
    parser.add_argument("--seed", type=int, default=200, help="Base deterministic PRNG seed")
    parser.add_argument("--audition", action="append", default=[], metavar="ID",
                        help="Save a cue WAV without changing the master. Repeat to hear several cues.")
    parser.add_argument("--take", type=int, help="Try another positive take number with --audition.")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", args.episode):
        parser.error("Use the episode directory name.")

    repo_root = Path(__file__).resolve().parent.parent
    ep_dir = repo_root / "src" / "episodes" / args.episode
    script_path = ep_dir / "script.json"
    if not script_path.exists():
        raise SystemExit(f"Missing episode script: {script_path}")

    script_bytes = script_path.read_bytes()
    script_cfg = json.loads(script_bytes)
    fps = script_cfg.get("fps", 30)
    if type(fps) is not int or fps <= 0:
        parser.error("Choose a positive integer frame rate.")
    stations: list[dict[str, Any]] = script_cfg["stations"]
    semantic_tones: dict[str, str] = {
        k.lower(): v for k, v in script_cfg.get("semanticTones", {}).items()
    }

    audio_dir = repo_root / "public" / "audio"
    audio_dir.mkdir(parents=True, exist_ok=True)
    out_wav = audio_dir / f"{args.episode}-narration.wav"
    out_json = ep_dir / "narration.generated.json"
    cache = repo_root / "out" / "takes" / args.episode
    cache.mkdir(parents=True, exist_ok=True)
    ids = [cue.get("id") for st in stations for cue in st["cues"]]
    directed = any(item is not None for item in ids)
    if directed and (any(not isinstance(k, str) or not re.fullmatch(r"[a-z][a-z0-9-]*", k)
                         for k in ids) or len(set(ids)) != len(ids)):
        parser.error("Give every cue a unique lowercase id.")
    if set(args.audition) - set(ids):
        parser.error("Use --audition with a cue ID from the script.")
    if args.take is not None and (not args.audition or args.take < 1):
        parser.error("Use --take with a positive number and --audition.")
    for st in stations:
        for cue in st["cues"]:
            if not cue["display"].strip() or not cue.get("speak", cue["display"]).strip():
                parser.error("Write a caption and a spoken line for every cue.")
            if type(cue.get("take", 1)) is not int or cue.get("take", 1) < 1:
                parser.error("Choose a positive integer take number.")
            if not 0.85 <= cue.get("speed", 1) <= 1.15:
                parser.error("Choose a speed between 0.85 and 1.15 or record another take.")

    if args.ref_audio:
        vp_path = Path(args.ref_audio).resolve()
        ref_text = args.ref_text or ""
        voice_label = vp_path.stem
    else:
        vp_path, ref_text = ensure_default_uk_reference(audio_dir)
        voice_label = "openslr83-uk-southern-male-4310"

    print(f"[narrate] Episode '{args.episode}' | model={VOICE_CLONE_MODEL} | voice={voice_label}")
    clone_model = None
    sample_rate = 24000  # Output rate of the pinned Qwen checkpoint.

    voice_hash = hashlib.sha256(vp_path.read_bytes()).hexdigest()
    versions = [importlib.metadata.version(m) for m in ("mlx", "mlx-audio", "mlx-whisper")]
    audio_chunks: list[np.ndarray] = []
    takes = []
    cursor_sec = 0.0
    stations_meta: list[dict[str, Any]] = []
    phrases_meta: list[dict[str, Any]] = []

    for st in stations:
        st_id = st["id"]
        st_start = cursor_sec

        lead_pause = float(st.get("pause_before", 0.35))
        if lead_pause > 0:
            audio_chunks.append(np.zeros(int(lead_pause * sample_rate), dtype=np.float32))
            cursor_sec += len(audio_chunks[-1]) / sample_rate

        for cue in st["cues"]:
            if args.audition and cue.get("id") not in args.audition:
                continue
            display_text: str = cue["display"]
            # An authored line break changes subtitle layout only.
            speak_text: str = cue.get("speak", " ".join(display_text.split()))
            pause_after = float(cue.get("pause_after", 0.42))

            # Cue identity keeps the chosen performance when another line moves.
            cue_id = cue.get("id")
            seed = args.seed + len(phrases_meta)
            if cue_id:
                take_no = args.take or cue.get("take", 1)
                material = f"{args.seed}/{cue_id}/{take_no}"
                seed = int(hashlib.sha256(material.encode()).hexdigest()[:8], 16)
            inputs = [VOICE_CLONE_MODEL, VOICE_REV, WHISPER_MODEL, WHISPER_REV, versions, voice_hash, ref_text,
                      sample_rate, seed, speak_text, "en-0.55-0.9-v1"]
            key = hashlib.sha256(json.dumps(inputs).encode()).hexdigest()
            path = cache / f"{key}.npz"
            if not path.exists():
                if clone_model is None:
                    clone_model = load_model(resolve_model(VOICE_CLONE_MODEL, VOICE_REV))
                    if clone_model.sample_rate != sample_rate:
                        raise ValueError("The speech model sample rate changed.")
                    recognizer = resolve_model(WHISPER_MODEL, WHISPER_REV)
                mx.random.seed(seed)
                results = clone_model.generate(
                    text=speak_text, lang_code="english", ref_audio=str(vp_path),
                    ref_text=ref_text, temperature=0.55, top_p=0.9,
                )
                raw = np.concatenate([to_numpy_1d(r.audio) for r in results])
                clip = trim_edge_silence(raw, sample_rate)
                if not np.isfinite(clip).all() or np.max(np.abs(clip)) < 0.01:
                    raise ValueError(f"Empty or invalid take for {cue_id or st_id}")
                fade_n = min(int(0.01 * sample_rate), len(clip) // 4)
                if fade_n > 1:
                    ramp = np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
                    clip[:fade_n] *= ramp
                    clip[-fade_n:] *= ramp[::-1]

                with tempfile.TemporaryDirectory(dir=cache) as tmp:
                    wav = Path(tmp) / "take.wav"
                    sf.write(str(wav), clip, sample_rate, subtype="PCM_16")
                    result = mlx_whisper.transcribe(
                        str(wav), path_or_hf_repo=recognizer, language="en",
                        word_timestamps=True, condition_on_previous_text=False,
                    )
                    words = [(w["word"].strip(), float(w["start"]), float(w["end"]))
                             for seg in result["segments"] for w in seg.get("words", [])
                             if w["word"].strip()]
                    save = Path(tmp) / "take.npz"
                    np.savez(save, audio=clip, words=json.dumps(words))
                    save.replace(path)
            with np.load(path, allow_pickle=False) as take:
                trimmed = take["audio"]
                whisper_words = json.loads(str(take["words"]))
            speed = cue.get("speed", 1)
            if speed != 1:
                # Preserve pitch. Scale word times by the measured sample count
                # because atempo rounds the last analysis window.
                original_size = len(trimmed)
                pcm = subprocess.check_output([
                    "ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sample_rate), "-ac", "1",
                    "-i", "-", "-af", f"atempo={speed}", "-f", "f32le", "-",
                ], input=trimmed.tobytes())
                trimmed = np.frombuffer(pcm, dtype=np.float32)
                factor = len(trimmed) / original_size
                whisper_words = [(word, start * factor, end * factor) for word, start, end in whisper_words]
            clip_dur = len(trimmed) / sample_rate
            heard = " ".join(w[0] for w in whisper_words)
            takes.append({"id": cue_id, "file": path.name, "expected": speak_text, "heard": heard})
            print(f"  [{cue_id or st_id}] ASR: {heard}", flush=True)
            if directed:
                trimmed = level_voice(trimmed, sample_rate)
            if args.audition:
                audition = cache / f"{cue_id}-{take_no}-{key[:10]}.wav"
                sf.write(str(audition), trimmed, sample_rate, subtype="PCM_16")
                print(f"[narrate] Audition {audition}")
                continue

            local_words = align_whisper_to_display(
                display_text, whisper_words, clip_dur, semantic_tones
            )
            # Relative word offsets have already been rounded to milliseconds.
            # Round the boundary from the unrounded recording clock.
            clip_end = round(cursor_sec + clip_dur, 3)
            global_words = [
                {
                    **w,
                    "startSec": round(cursor_sec + w["startSec"], 3),
                    "endSec": min(clip_end, round(cursor_sec + w["endSec"], 3)),
                }
                for w in local_words
            ]

            phrase_start = global_words[0]["startSec"] if global_words else round(cursor_sec, 3)
            phrase_end = global_words[-1]["endSec"] if global_words else round(cursor_sec + clip_dur, 3)

            phrases_meta.append(
                {
                    "stationId": st_id,
                    **({"id": cue_id, "clipStartSec": round(cursor_sec, 3),
                        "clipEndSec": clip_end} if directed else {}),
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
                cursor_sec += len(audio_chunks[-1]) / sample_rate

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

    if args.audition:
        return

    master = np.concatenate(audio_chunks)
    peak = float(np.max(np.abs(master))) or 1.0
    target_peak = 10 ** ((-3 if directed else -1.2) / 20.0)
    master = (master / peak) * target_peak

    # Count whole frames using integer samples. Rounding the exclusive
    # end to milliseconds can put the last frame outside the last station.
    total_frames = (len(master) * fps + sample_rate - 1) // sample_rate
    total_sec = len(master) / sample_rate
    boundary = round(total_sec, 3)
    if boundary <= (total_frames - 1) / fps:
        boundary = total_sec
    stations_meta[-1]["endSec"] = boundary

    # Publish only the script we performed. A direction may change
    # during a long session even if every displayed word stays the same.
    with tempfile.TemporaryDirectory(dir=audio_dir) as tmp:
        wav = Path(tmp) / out_wav.name
        sf.write(str(wav), master, sample_rate, subtype="PCM_16")
        manifest = {
            "engine": "qwen3-tts-1.7b-mlx",
            **({"scriptSha256": hashlib.sha256(script_bytes).hexdigest(),
                "audioSha256": hashlib.sha256(wav.read_bytes()).hexdigest(),
                "modelRevision": VOICE_REV, "alignmentRevision": WHISPER_REV} if directed else {}),
            "voice": voice_label,
            "sampleRate": sample_rate,
            "fps": fps,
            "totalDurationSec": boundary,
            "totalFrames": total_frames,
            "audioFile": f"audio/{args.episode}-narration.wav",
            "stations": stations_meta,
            "phrases": phrases_meta,
        }
        if script_path.read_bytes() != script_bytes:
            raise ValueError("The script changed during recording. Rerun narration to use the new directions.")
        wav.replace(out_wav)
    (cache / "index.json").write_text(json.dumps(takes, indent=2) + "\n", encoding="utf-8")
    out_json.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"\n[narrate] Wrote {out_wav} ({total_sec:.2f}s, {total_frames} frames @ {fps}fps)")
    print(f"[narrate] Wrote {out_json} ({len(phrases_meta)} phrases)")


if __name__ == "__main__":
    main()
