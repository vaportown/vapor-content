"""Run with ffmpeg and uv run --python 3.12 --with numpy --with scipy --with soundfile python -B scripts/test_narrate.py."""

import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from hashlib import sha256
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, patch

import numpy as np
import soundfile as sf

# Only the voice model and recognizer use synthetic responses. The tests
# run the audio processing, timestamp alignment, and cache without MLX.
mlx = Mock()
with patch.dict(sys.modules, {
    "mlx": mlx, "mlx.core": mlx.core, "mlx_whisper": Mock(), "mlx_audio.tts.utils": Mock(),
}):
    if __package__:
        from . import narrate
    else:
        import narrate


class NarrationTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(dir=Path(__file__).parent)
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.episode = self.root / "src/episodes/test"
        self.episode.mkdir(parents=True)
        self.ref = self.root / "voice.wav"
        samples = np.sin(2 * np.pi * 330 * np.arange(24000) / 24000).astype("float32") * 0.2
        sf.write(self.ref, samples, 24000)
        self.model = Mock(sample_rate=24000)
        self.model.generate.return_value = [SimpleNamespace(audio=samples)]
        self.enterContext(patch.object(narrate, "__file__", str(self.root / "scripts/narrate.py")))
        self.enterContext(patch.object(narrate, "load_model", return_value=self.model))
        self.enterContext(patch.object(narrate, "resolve_model", side_effect=lambda name, rev: name))
        imports = self.enterContext(patch.object(narrate, "importlib"))
        imports.metadata.version.return_value = "test"
        self.asr = self.enterContext(patch.object(narrate.mlx_whisper, "transcribe"))
        self.asr.return_value = {"segments": [{"words": [
            {"word": "one", "start": 0.0, "end": 0.4},
            {"word": "two", "start": 0.5, "end": 0.9},
        ]}]}

    def record(self, *cues, episode="test", flags=()):
        script = {"stations": [{"id": "count", "pause_before": 0.25, "cues": cues}]}
        source = self.episode / "script.json"
        source.write_text(json.dumps(script))
        args = ["narrate", "--episode", episode, "--ref-audio", str(self.ref), *flags]
        with patch.object(sys, "argv", args), redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            narrate.main()
        if "--audition" in flags:
            return
        result = json.loads((self.episode / "narration.generated.json").read_text())
        audio = self.root / "public" / result["audioFile"]
        self.assertAlmostEqual(sf.info(audio).duration, result["totalDurationSec"], delta=.0005)
        if "id" in cues[0]:
            self.assertEqual(result["scriptSha256"], sha256(source.read_bytes()).hexdigest())
            self.assertEqual(result["audioSha256"], sha256(audio.read_bytes()).hexdigest())
        return result["phrases"]

    def test_last_sample_keeps_its_frame_inside_the_last_station(self):
        # A take ending one sample past a frame would round down to the
        # previous boundary at millisecond precision.
        for extra in [0, 1, 12, 13]:
            samples = np.sin(2 * np.pi * 330 * np.arange(24000 + extra) / 24000).astype("float32") * 0.2
            self.model.generate.return_value = [SimpleNamespace(audio=samples)]
            self.record({"id": "cue", "display": "One two.", "pause_after": .75, "take": extra + 1})
            data = json.loads((self.episode / "narration.generated.json").read_text())
            self.assertEqual(data["totalFrames"], 61 if extra else 60)
            self.assertEqual(data["totalDurationSec"], data["stations"][-1]["endSec"])
            self.assertGreater(data["totalDurationSec"], (data["totalFrames"] - 1) / data["fps"])

    def test_exact_frame_count_does_not_gain_an_extra_frame_from_float_error(self):
        # 24800 / 24000 * 30 is 31.000000000000004 in binary floating point.
        samples = np.sin(2 * np.pi * 330 * np.arange(18800) / 24000).astype("float32") * 0.2
        self.model.generate.return_value = [SimpleNamespace(audio=samples)]
        self.record({"id": "cue", "display": "One two.", "pause_after": 0})
        data = json.loads((self.episode / "narration.generated.json").read_text())
        self.assertEqual(data["totalFrames"], 31)

    def test_script_edit_during_recording_keeps_the_previous_master(self):
        cue = {"id": "a", "display": "One two."}
        self.record(cue)
        files = [self.root / "out/takes/test/index.json", self.episode / "narration.generated.json",
                 self.root / "public/audio/test-narration.wav"]
        before = [f.read_bytes() for f in files]

        def edit(**kwargs):
            path = self.episode / "script.json"
            cfg = json.loads(path.read_text())
            cfg["stations"][0]["cues"][0]["pause_after"] = 2
            path.write_text(json.dumps(cfg))
            return self.model.generate.return_value

        self.model.generate.side_effect = edit
        with self.assertRaisesRegex(ValueError, "script changed"):
            self.record(dict(cue, take=2))
        self.assertEqual(before, [f.read_bytes() for f in files])

    def test_reordering_and_caption_edits_keep_takes(self):
        a = {"id": "a", "display": "One two."}
        b = {"id": "b", "display": "One two."}
        self.record(a, b)
        self.assertEqual(self.model.generate.call_count, 2)
        first, second = self.record(b, dict(a, display="1 2.", speak="One two."))
        self.assertEqual(first["id"], "b")
        self.assertEqual([w["text"] for w in second["words"]], ["1", "2."])
        self.assertEqual(self.asr.call_count, 2)
        caption, = self.record(dict(a, display="One\ntwo."))
        self.assertEqual(self.model.generate.call_count, 2)
        self.assertEqual(caption["text"], "One\ntwo.")
        self.record(dict(b, speak="One and two."), a)
        self.assertEqual(self.model.generate.call_count, 3)
        sf.write(self.ref, np.zeros(24000), 24000)
        self.record(a, b)
        self.assertEqual(self.asr.call_count, 5)

    def test_audition_keeps_master_and_reuses_the_chosen_take(self):
        a = {"id": "a", "display": "One two."}
        b = {"id": "b", "display": "One two."}
        self.record(a, b)
        cache = self.root / "out/takes/test"
        files = [cache / "index.json", self.episode / "narration.generated.json",
                 self.root / "public/audio/test-narration.wav"]
        originals = [f.read_bytes() for f in files]
        self.record(a, b, flags=["--audition", "a", "--take", "2"])
        self.assertEqual(originals, [f.read_bytes() for f in files])
        audition, = cache.glob("*.wav")
        self.assertTrue(audition.name.startswith("a-2-"))
        self.record(dict(a, take=2), b)
        self.assertEqual(self.model.generate.call_count, 3)

    def test_speed_changes_the_clock_without_recording_again(self):
        cue = {"id": "slow", "display": "One two."}
        self.record(cue)
        line, = self.record(dict(cue, speed=1.1))
        duration = line["clipEndSec"] - line["clipStartSec"]
        self.assertLess(duration, 1)
        self.assertAlmostEqual(line["words"][1]["startSec"], 0.25 + duration / 2, delta=0.001)
        self.assertEqual(self.model.generate.call_count, 1)
        with self.assertRaises(SystemExit):
            self.record(dict(cue, speed=1.5))

    def test_silent_or_nonfinite_take_never_reaches_the_cache(self):
        for invalid in [0.0, np.nan]:
            self.model.generate.return_value = [SimpleNamespace(audio=np.full(24000, invalid))]
            with self.assertRaises(ValueError):
                self.record({"id": "a", "display": "One two."})
        self.asr.assert_not_called()
        self.assertFalse(list((self.root / "out/takes/test").glob("*.npz")))

    def test_legacy_script_keeps_its_phrase_shape(self):
        line, = self.record({"display": "One two."})
        self.assertEqual(set(line), {"stationId", "text", "startSec", "endSec", "words"})
        self.assertEqual((line["startSec"], line["endSec"]), (0.25, 1.15))

    def test_invalid_ids_stop_before_generation(self):
        cue = {"id": "first", "display": "One two."}
        for other in [cue, {"display": "One two."}, dict(cue, id="../outside"), dict(cue, id=1)]:
            with self.assertRaises(SystemExit):
                self.record(cue, other)
        with self.assertRaises(SystemExit):
            self.record(cue, episode="../test")
        for flags in [["--take", "2"], ["--audition", "missing"], ["--audition", "first", "--take", "0"]]:
            with self.assertRaises(SystemExit):
                self.record(cue, flags=flags)
        self.model.generate.assert_not_called()

    def test_spoken_acronym_uses_display_spelling_and_tone(self):
        words = [(w, i / 10, (i + 1) / 10) for i, w in enumerate("T L A plus model".split())]
        acronym, model = narrate.align_whisper_to_display("TLA+ model.", words, 0.5, {"tla+": "accent"})
        self.assertEqual(acronym, {"text": "TLA+", "startSec": 0, "endSec": 0.4, "tone": "accent"})
        self.assertEqual(model["startSec"], 0.4)

    def test_short_words_cannot_overlap_or_run_past_the_clip(self):
        heard = [("a", 0.0, 0.06), ("way", 0.06, 0.21), ("out", 0.5, 0.7)]
        words = narrate.align_whisper_to_display("a way out", heard, 0.4, {})
        self.assertEqual(words[1]["startSec"], 0.06)
        for i, word in enumerate(words):
            limit = words[i + 1]["startSec"] if i + 1 < len(words) else 0.4
            self.assertLess(word["startSec"], word["endSec"])
            self.assertLessEqual(word["endSec"], limit)

    def test_default_speaker_and_script_match_the_recorded_reference(self):
        folder = self.root / "voice"
        folder.mkdir()
        (folder / "ref-uk-4310.wav").write_bytes(b"unrelated audio")
        (folder / "ref-uk-4310.txt").write_text("different transcript")
        with self.assertRaisesRegex(ValueError, "4310"):
            narrate.ensure_default_uk_reference(folder)

    def test_an_unexpected_dataset_row_is_never_cached(self):
        folder = self.root / "voice"
        row = {"speaker_id": 52, "audio": [{"src": "https://example.org/wrong"}], "text": "Wrong"}
        doc = {"rows": [{"row": row}] * 70}
        with patch.object(narrate.urllib.request, "urlopen", return_value=io.BytesIO(json.dumps(doc).encode())) as fetch, \
                self.assertRaisesRegex(ValueError, "4310"):
            narrate.ensure_default_uk_reference(folder)
        fetch.assert_called_once()
        self.assertFalse(list(folder.glob("ref-*")))

    def test_word_end_rounding_stays_inside_absolute_clip_boundary(self):
        # Two clips of 24014 samples each round to 1.001s individually.
        # Added at full precision, they last 2.001s.
        samples = np.sin(2 * np.pi * 330 * np.arange(24014) / 24000).astype("float32") * 0.2
        self.model.generate.return_value = [SimpleNamespace(audio=samples)]
        self.asr.return_value["segments"][0]["words"][-1]["end"] = 1.1
        _, second = self.record({"id": "a", "display": "One two.", "pause_after": 0},
                                {"id": "b", "display": "One two."})
        self.assertEqual(second["words"][-1]["endSec"], second["clipEndSec"])


if __name__ == "__main__":
    unittest.main()
