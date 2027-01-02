"""The free preview still: the photo look of the site, a safe camera, a watermark that cannot be cropped off."""
import inspect
import unittest
from PIL import Image, ImageChops
import free_still
import make_order


class FreeStill(unittest.TestCase):
    def test_flat_or_unknown_ground_is_filmed_steeply(self):
        # a low camera shows houses as flat smears (Jarne, 25 Dec: "GTA 5"); only clear relief may be seen from the side
        self.assertGreaterEqual(free_still.camera({'radius_m': 135, 'zmin_m': 134, 'zmax_m': 139}, False)['pitch'], 55)

    def test_open_hills_may_be_seen_lower(self):
        p = free_still.camera({'radius_m': 200, 'zmin_m': 300, 'zmax_m': 360}, False)['pitch']
        self.assertTrue(30 <= p <= 42, p)

    def test_built_up_ground_is_steep_even_on_a_hill(self):
        self.assertGreaterEqual(free_still.camera({'radius_m': 200, 'zmin_m': 300, 'zmax_m': 360}, True)['pitch'], 60)

    def test_a_small_lot_is_seen_from_further_away(self):
        self.assertGreater(free_still.camera({'radius_m': 35, 'zmin_m': 26, 'zmax_m': 29}, True)['r'], 9)
        self.assertEqual(free_still.camera({'radius_m': 200, 'zmin_m': 300, 'zmax_m': 360})['r'], 7)

    def test_watermark_covers_every_quarter(self):
        im = Image.new('RGB', (1920, 1080), (90, 110, 80))
        box = ImageChops.difference(im, free_still.watermark(im))
        for x in (0, 960):
            for y in (0, 540):
                self.assertIsNotNone(box.crop((x, y, x + 960, y + 540)).getbbox(), (x, y))

    def test_the_clip_carries_the_mark_and_fits_in_the_form_s_promise(self):
        layer = free_still.mark_layer(free_still.CLIP_SIZE)
        for box in ((0, 0, 640, 360), (640, 0, 1280, 360), (0, 360, 640, 720), (640, 360, 1280, 720)):
            self.assertIsNotNone(layer.crop(box).getbbox(), box)
        src = inspect.getsource(free_still.clip)
        self.assertIn('mark_layer', src)                # graded and marked frame by frame
        self.assertEqual((free_still.CLIP_S, free_still.CLIP_SIZE), (6, (1280, 720)))       # what /free-preview promises
        self.assertIn('free_still.clip', inspect.getsource(make_order.main))

    def test_still_only_uses_the_photo_look(self):
        src = inspect.getsource(make_order.main)
        self.assertIn('free_still', src)
        self.assertNotIn('wm=1', src)


if __name__ == '__main__':
    unittest.main()
