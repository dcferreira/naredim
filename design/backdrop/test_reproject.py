"""Geometry check for reproject.view on a synthetic panorama.
Run: uv run --no-project --with numpy --with pillow python -m unittest test_reproject -v"""
import unittest
import numpy as np
from reproject import view


class ReprojectGeometry(unittest.TestCase):
    def setUp(self):
        self.pw, self.ph = 2048, 1024
        p = np.zeros((self.ph, self.pw, 3), np.uint8)
        p[self.ph // 2 - 1: self.ph // 2 + 1, :, 0] = 255          # horizon (lat 0) in red
        p[:, int(0.25 * self.pw) - 1: int(0.25 * self.pw) + 1, 1] = 255  # column at yaw 0.25 in green
        self.pano = p
        self.out = view(p, 400, 270, 0.25, 400, 270, 330, 120, 1.0)

    def test_horizon_at_eye_height(self):
        rows = np.where(self.out[:, :, 0].mean(axis=1) > 128)[0]
        centre_from_bottom = 1 - (rows.mean() + 0.5) / 270
        self.assertAlmostEqual(centre_from_bottom, 120 / 270, delta=0.01)

    def test_horizon_holds_at_shipped_zoom(self):
        out = view(self.pano, 400, 270, 0.25, 400, 270, 330, 120, 0.8)
        rows = np.where(out[:, :, 0].mean(axis=1) > 128)[0]
        self.assertAlmostEqual(1 - (rows.mean() + 0.5) / 270, 120 / 270, delta=0.01)

    def test_lowered_horizon_is_a_shift(self):
        # --eye-cm 93 on a 170 cm card distance (the earlier back wall, now the colour reference): horizon row at 93/270
        out = view(self.pano, 400, 270, 0.25, 400, 270, 170, 93, 1.0)
        rows = np.where(out[:, :, 0].mean(axis=1) > 128)[0]
        self.assertAlmostEqual(1 - (rows.mean() + 0.5) / 270, 93 / 270, delta=0.01)
        cols = [np.where(out[r, :, 1] > 128)[0].mean() for r in (5, 265)]
        self.assertAlmostEqual(cols[0], cols[1], delta=1.5)   # verticals stay vertical

    def test_yaw_column_is_centred_and_vertical(self):
        cols_top = np.where(self.out[5, :, 1] > 128)[0]
        cols_bot = np.where(self.out[-5, :, 1] > 128)[0]
        self.assertAlmostEqual(cols_top.mean(), 199.5, delta=1.5)
        self.assertAlmostEqual(cols_bot.mean(), 199.5, delta=1.5)

    def test_field_of_view_matches_card(self):
        # card edge at 200 cm right, 330 cm ahead -> 31.2 deg; sample there must come from yaw + 31.2/360
        p = np.zeros_like(self.pano)
        c = int((0.25 + np.degrees(np.arctan2(200, 330)) / 360) * self.pw)
        p[:, c - 2: c + 2, 2] = 255
        out = view(p, 400, 270, 0.25, 400, 270, 330, 120, 1.0)
        cols = np.where(out[135, :, 2] > 100)[0]
        self.assertGreaterEqual(cols.min(), 395)

    def test_zoom_shows_the_panorama_at_real_size(self):
        # A ring of latitude at tan = 0.375 below the horizon is a floor line 455 cm away seen
        # from 170.5 cm up. At zoom 455/170 on a card 170 cm away (1 px = 1 cm, horizon 170.5 cm
        # above the bottom), it must land on the card's bottom row: 0 cm above the floor.
        p = np.zeros_like(self.pano)
        lat = np.arctan(170.5 / 455)
        r = int((0.5 + lat / np.pi) * self.ph)
        p[r - 1: r + 1, :, 2] = 255
        out = view(p, 400, 270, 0.25, 400, 270, 170, 170.5, 455 / 170)
        rows = np.where(out[:, 200, 2] > 100)[0]
        self.assertAlmostEqual(270 - (rows.mean() + 0.5), 0, delta=4)
        # and the same line at zoom 1 sits far up the card: the old, undersized look
        out1 = view(p, 400, 270, 0.25, 400, 270, 170, 170.5, 1.0)
        rows1 = np.where(out1[:, 200, 2] > 100)[0]
        self.assertGreater(270 - (rows1.mean() + 0.5), 100)


if __name__ == "__main__":
    unittest.main()
