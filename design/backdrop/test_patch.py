"""Run: uv run --no-project --with numpy --with pillow python -m unittest test_patch -v"""
import unittest
import numpy as np
from patch import clone_patch


class ClonePatch(unittest.TestCase):
    def test_sign_replaced_by_wall(self):
        a = np.full((200, 200, 3), 170, np.uint8)
        a[120:160, 60:140] = 20                       # dark "sign"
        out = clone_patch(a, (55, 115, 145, 165), 0, -90, 4)   # feather must not exceed the 5 px margin
        self.assertGreater(out[120:160, 60:140].min(), 160)   # no dark pixels left
        self.assertTrue((out[:100] == a[:100]).all())          # source area untouched

    def test_outside_box_untouched(self):
        a = np.random.default_rng(0).integers(0, 255, (100, 100, 3), dtype=np.uint8)
        out = clone_patch(a, (40, 60, 70, 90), 0, -50, 5)
        m = np.ones((100, 100), bool); m[60:90, 40:70] = False
        self.assertTrue((out[m] == a[m]).all())

    def test_fill_follows_wall_gradient(self):
        # like the photo: the wall is flat up high (where the clean source is) and darkens
        # through the box; a gain-matched flat copy would leave steps at the box's top and bottom
        g = np.concatenate([np.full(150, 220.0), np.linspace(220, 120, 150)])[:, None, None]
        a = np.broadcast_to(g, (300, 200, 3)).astype(np.uint8).copy()
        a[170:230, 60:140] = 20
        out = clone_patch(a, (50, 160, 150, 240), 0, -120, 4).astype(float)
        rows = out[150:250, 100, 0]
        np.testing.assert_allclose(rows, g[150:250, 0, 0], atol=4)


if __name__ == "__main__":
    unittest.main()
