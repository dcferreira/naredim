"""Scale check for tile.tile. Run: uv run --no-project --with numpy --with pillow python -m unittest test_tile -v"""
import unittest
import numpy as np
from PIL import Image
from tile import tile, match_mean


class TileScale(unittest.TestCase):
    def test_size_and_real_world_period(self):
        # 100 px texture with a single bright column at x=0 -> one stripe per tile period
        t = np.zeros((100, 100, 3), np.uint8); t[:, 0:4] = 255
        out = np.asarray(tile(Image.fromarray(t), 400, 380, 100, 2048))
        self.assertEqual(out.shape[:2], (1946, 2048))
        bright = np.where(out[10, :, 0] > 128)[0]
        starts = bright[np.insert(np.diff(bright) > 1, 0, True)]
        self.assertEqual(len(starts), 4)                      # 400 cm / 100 cm tiles
        self.assertAlmostEqual(np.diff(starts).mean(), 512, delta=1)

    def test_rotate_turns_columns_into_rows(self):
        t = np.zeros((100, 100, 3), np.uint8); t[:, 48:52] = 255  # mid stripe: stays inside the 2:3 crop
        out = np.asarray(tile(Image.fromarray(t), 120, 80, 120, 600, rotate=True))
        self.assertEqual(out.shape[:2], (400, 600))
        self.assertGreater(out[:, 300, 0].max(), 128)         # a bright row crosses the middle column
        self.assertLess(out[200, :, 0].max(), 128)            # mid row has no bright column

    def test_match_mean_hits_reference_colour(self):
        img = Image.fromarray(np.full((50, 50, 3), 100, np.uint8))
        ref = np.zeros((40, 40, 3), np.uint8); ref[10:20, 10:20] = (170, 145, 120)
        out, _ = match_mean(img, Image.fromarray(ref), (10, 10, 20, 20))
        np.testing.assert_allclose(np.asarray(out).reshape(-1, 3).mean(0), (170, 145, 120), atol=1)


if __name__ == "__main__":
    unittest.main()
