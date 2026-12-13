"""uv run --python 3.12 --with numpy --with pillow python -B scripts/build-depth-assets.test.py"""

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main
from unittest.mock import Mock, patch

import numpy as np
from PIL import Image

spec = spec_from_file_location("depth", Path(__file__).with_name("build-depth-assets.py"))
depth = module_from_spec(spec)
spec.loader.exec_module(depth)


class DepthTest(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        self.media = self.root / "public/media/demo"
        self.media.mkdir(parents=True)
        self.src = self.media / "photo.jpg"
        self.dst = self.media / "photo.depth.png"
        self.load = Mock(return_value=Mock(side_effect=lambda im: np.array(im)[:, :, 0].astype("float32")))

    def build(self, force=False):
        depth.build(self.root, "demo", force, self.load)

    def test_directory_input_and_output_stay_in_the_episode(self):
        for slug in ("", "../demo", "/tmp", ".", "demo/x", "a\nb"):
            with self.assertRaisesRegex(ValueError, "episode ID"):
                depth.targets(self.root, slug)
        (self.media.parent / "alias").symlink_to(self.media, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "local directory"):
            depth.targets(self.root, "alias")
        self.src.symlink_to(self.root / "missing")
        with self.assertRaisesRegex(ValueError, "regular file"):
            self.build()
        self.src.unlink()
        self.src.touch()
        self.dst.symlink_to(self.src)
        with self.assertRaisesRegex(ValueError, "regular file"):
            self.build(force=True)
        self.load.assert_not_called()

    def test_collision_and_malformed_image_fail_before_loading(self):
        self.src.touch()
        alias = self.media / "Photo.PNG"
        alias.touch()
        with self.assertRaisesRegex(ValueError, "Rename one"):
            self.build()
        alias.unlink()
        with self.assertRaisesRegex(ValueError, "Cannot decode photo.jpg"):
            self.build()
        self.load.assert_not_called()

    def test_reuse_tracks_image_bytes_and_recipe_and_skips_the_model(self):
        portrait = Image.new("RGB", (16, 32), "white")
        exif = portrait.getexif()
        exif[274] = 6  # The browser rotates this image clockwise.
        portrait.save(self.src, exif=exif)
        portrait.save(self.media / "other.png")
        self.build()
        self.load.assert_called_once()
        self.assertEqual(self.load.return_value.call_count, 2)
        with Image.open(self.dst) as plate:
            self.assertEqual((plate.size, plate.mode, plate.getextrema()), ((32, 16), "L", (115, 115)))
        self.load.reset_mock()
        self.src.touch()
        self.build()
        self.load.assert_not_called()
        portrait.save(self.src)
        self.build()
        self.load.return_value.assert_called_once()
        with Image.open(self.dst) as plate:
            self.assertEqual(plate.size, (16, 32))
        with patch.object(depth, "RECIPE", "changed"):
            self.build()
        self.assertEqual(self.load.return_value.call_count, 3)

    def test_preserve_unmarked_maps_and_failed_rebuilds(self):
        Image.new("RGB", (16, 32)).save(self.src)
        Image.new("L", (16, 32), 42).save(self.dst)
        initial = self.dst.read_bytes()
        with self.assertRaisesRegex(ValueError, "--force"):
            self.build()
        self.load.assert_not_called()
        self.assertEqual(initial, self.dst.read_bytes())
        self.build(force=True)
        generated = self.dst.read_bytes()
        self.assertNotEqual(generated, initial)
        with patch.object(Image.Image, "save", side_effect=OSError("write failed")):
            with self.assertRaisesRegex(OSError, "write failed"):
                self.build(force=True)
        self.assertEqual(self.dst.read_bytes(), generated)
        self.assertEqual(set(self.media.iterdir()), {self.src, self.dst})
        self.dst.write_bytes(generated[:40])
        with self.assertRaisesRegex(ValueError, "--force"):
            self.build()

    def test_normalize_before_quantizing_and_reject_nonfinite_or_misaligned_depth(self):
        values = np.tile(np.linspace(0.1, 0.10001, 120), (80, 1))
        plate = depth.depth_plate(values, (120, 80))
        self.assertEqual(plate.mode, "L")
        self.assertGreater(len(plate.getcolors()), 100)
        with self.assertRaises(ValueError):
            depth.depth_plate(values.T, (120, 80))
        values[5, 1] = np.nan
        with self.assertRaises(ValueError):
            depth.depth_plate(values, (120, 80))


if __name__ == "__main__":
    main()
