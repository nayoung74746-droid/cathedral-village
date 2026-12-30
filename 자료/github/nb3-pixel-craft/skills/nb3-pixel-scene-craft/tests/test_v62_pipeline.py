import json
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SCRIPTS_DIR = Path(__file__).resolve().parent.parent / "scripts"
sys.path.insert(0, str(SCRIPTS_DIR))

import audit_map_completeness as amc
import domino_v52 as dv


class TestDominoV52Reliability(unittest.TestCase):
    def test_nonzero_shift_commit_never_injects_pure_black(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            rng = np.random.default_rng(42)
            base = rng.integers(45, 220, size=(360, 640, 3), dtype=np.uint8)
            guide_p = root / "guide.png"
            Image.fromarray(base, "RGB").save(guide_p)

            work = root / "work"
            dv.cmd_init(type("A", (), {
                "guide": str(guide_p),
                "out": str(work),
                "hard_mask": None,
                "double_key": False,
                "blur": 2.2,
                "erode_margin": 12,
            })())

            c0_raw = root / "c0.png"
            Image.fromarray(base[108:252, 192:448], "RGB").resize(
                (dv.SCALE_W, dv.SCALE_H), Image.Resampling.NEAREST
            ).save(c0_raw)
            dv.cmd_commit(type("A", (), {
                "work": str(work),
                "tile": "C0",
                "raw": str(c0_raw),
                "max_shift": 3,
                "extract": "box",
            })())

            # Shift T1 by 2px horizontally so commit must apply a non-zero correction
            t1_shifted = np.roll(base[0:144, 192:448], shift=-2, axis=1)
            t1_raw = root / "t1.png"
            Image.fromarray(t1_shifted, "RGB").resize(
                (dv.SCALE_W, dv.SCALE_H), Image.Resampling.NEAREST
            ).save(t1_raw)
            dv.cmd_commit(type("A", (), {
                "work": str(work),
                "tile": "T1",
                "raw": str(t1_raw),
                "max_shift": 3,
                "extract": "box",
            })())

            aligned = np.array(Image.open(work / "T1" / "aligned_256x144.png").convert("RGB"))
            pure_black = int(np.sum((aligned[:, :, 0] == 0) & (aligned[:, :, 1] == 0) & (aligned[:, :, 2] == 0)))
            self.assertEqual(pure_black, 0)

            plan = json.loads((work / "plan.json").read_text())
            t1_meta = next(t for t in plan["tiles"] if t["name"] == "T1")
            self.assertEqual(t1_meta["shift"], [2, 0])
            self.assertEqual(t1_meta["pure_black_px"], 0)

    def test_median_extract_beats_box_on_jpeg_pixel_grid(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            # High-contrast 1px structural ink checkerboard/grid on 256x144 logical canvas
            grid = np.full((dv.TILE_H, dv.TILE_W, 3), (176, 174, 170), dtype=np.uint8)
            grid[:, ::4] = (36, 29, 34)
            grid[::4, :] = (36, 29, 34)
            grid[40:100, 60:180] = (196, 118, 72)
            grid[40:100, 60] = (36, 29, 34)
            grid[40:100, 179] = (36, 29, 34)

            # Simulate realistic NB3 5.25x output: subtle ~0.9px diffusion edge softness + JPEG compression
            raw_jpg = root / "tile_525x.jpg"
            Image.fromarray(grid, "RGB").resize(
                (dv.SCALE_W, dv.SCALE_H), Image.Resampling.NEAREST
            ).filter(ImageFilter.GaussianBlur(radius=0.9)).save(raw_jpg, quality=85)

            box_im, box_mad = dv.extract_tile_256x144(raw_jpg, method="box")
            med_im, med_mad = dv.extract_tile_256x144(raw_jpg, method="median")
            self.assertIsNone(box_mad)
            self.assertIsNotNone(med_mad)

            # Check 1px dark structural outline fidelity (where non-integer 5.25x box averaging
            # softens crisp 1px ink lines and picks up JPEG ringing at block boundaries).
            ink_mask = (grid[:, :, 0] == 36) & (grid[:, :, 1] == 29) & (grid[:, :, 2] == 34)
            box_ink_mae = float(np.mean(np.abs(np.array(box_im, dtype=np.float32)[ink_mask] - grid.astype(np.float32)[ink_mask])))
            med_ink_mae = float(np.mean(np.abs(np.array(med_im, dtype=np.float32)[ink_mask] - grid.astype(np.float32)[ink_mask])))
            self.assertLess(med_ink_mae, box_ink_mae)


class TestAuditMapCompleteness(unittest.TestCase):
    def _make_scene(self) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
        h, w = 120, 160
        col3d = np.full((h, w, 3), (178, 175, 170), dtype=np.uint8)
        nav = np.zeros((h, w, 3), dtype=np.uint8)
        nav[:, :, 2] = 200
        dep = np.zeros((h, w, 3), dtype=np.uint8)
        # Add a standalone 3D signpost prop at x=70..78, y=40..64 (8x24 = 192px)
        col3d[40:64, 70:78] = (48, 128, 134)
        dep[40:64, 70:78, 2] = 80
        master = col3d.copy()
        return master, col3d, nav, dep

    def test_clean_scene_passes(self) -> None:
        master, col3d, nav, dep = self._make_scene()
        with tempfile.TemporaryDirectory() as td:
            res = amc.check_3d_completeness(master, col3d, nav, dep, None, Path(td))
            self.assertTrue(res["pass"])
            self.assertEqual(res["ghost_remnant_blobs"], [])
            self.assertEqual(res["missing_prop_blobs"], [])

    def test_detects_missing_3d_prop_and_ghost_remnant(self) -> None:
        master, col3d, nav, dep = self._make_scene()
        # Erase the 3D prop from master (flatten back to stone ground color)
        master[40:64, 70:78] = (178, 175, 170)
        # Leave a dark ghost remnant far from D>0
        master[90:98, 20:28] = (32, 24, 28)
        with tempfile.TemporaryDirectory() as td:
            res = amc.check_3d_completeness(master, col3d, nav, dep, None, Path(td))
            self.assertFalse(res["pass"])
            self.assertEqual(len(res["ghost_remnant_blobs"]), 1)
            self.assertEqual(len(res["missing_prop_blobs"]), 1)


if __name__ == "__main__":
    unittest.main()
