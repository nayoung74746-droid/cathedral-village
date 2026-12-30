"""Rebuild character idle loops from editable RGBA layers and pose tracks."""

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]


def pose_part(layer, motion, amount):
    """Deform one cel in native pixels. 'fixed' is the unmoving joint."""
    if not amount or not motion:
        return layer
    size = layer.size
    coord = 0 if motion["axis"] == "x" else 1
    fixed, tip = motion["fixed"], motion["tip"]
    dst = Image.new("RGBA", size)
    # Work with complete strips so adjacent opaque pixels stay connected.
    for line in range(size[coord]):
        t = min(1.0, max(0.0, (line - fixed) / (tip - fixed)))
        dx = round(amount[0] * t)
        dy = round(amount[1] * t)
        if coord == 0:
            strip = layer.crop((line, 0, line + 1, size[1]))
            dst.alpha_composite(strip, (line + dx, dy))
        else:
            strip = layer.crop((0, line, size[0], line + 1))
            dst.alpha_composite(strip, (dx, line + dy))
    return dst


def breathe(image, fixed_y, upper_y, rise):
    """Resample the upper body by rows with the lower thorax pinned in place."""
    if not rise:
        return image
    w, h = image.size
    posed = Image.new("RGBA", (w, h))
    for y in range(h):
        t = min(1.0, max(0.0, (fixed_y - y) / (fixed_y - upper_y)))
        source_y = y + round(rise * t)
        if 0 <= source_y < h:
            posed.paste(image.crop((0, source_y, w, source_y + 1)), (0, y))
    return posed


def gif_preview(frames, durations, path):
    colors = sorted({rgba[:3] for image in frames for rgba in image.getdata() if rgba[3]})
    if len(colors) > 255:
        raise ValueError(f"{path.name} exceeds the transparent GIF palette")
    ids = {rgb: i + 1 for i, rgb in enumerate(colors)}
    palette = [0, 0, 0] + [channel for rgb in colors for channel in rgb]
    cels = []
    for frame in frames:
        cel = Image.new("P", frame.size)
        cel.putpalette(palette)
        cel.putdata([ids[rgba[:3]] if rgba[3] else 0 for rgba in frame.getdata()])
        cels.append(cel)
    cels[0].save(path, save_all=True, append_images=cels[1:], transparency=0,
                 duration=durations, loop=0, disposal=2, optimize=False)


def build(style, kind):
    if kind == "cat" and (ROOT / "source" / "editable" / style / kind / "locomotion" / "gait.json").exists():
        from cat_walk import build as build_cat
        return build_cat(style)
    if kind == "human" and (ROOT / "source" / "editable" / style / kind / "locomotion" / "model.json").exists():
        from human_walk import build as build_human
        return build_human(style)
    source = ROOT / "source" / "editable" / style / kind
    output = ROOT / "assets" / style / kind
    poses = json.loads((source / "poses.json").read_text(encoding="utf8"))
    layers = {name: Image.open(source / filename).convert("RGBA")
              for name, filename in poses["layers"].items()}
    frames = []
    for frame in poses["frames"]:
        image = Image.new("RGBA", layers["body"].size)
        for name in poses["stack"]:
            layer = layers[name]
            if name == "face":
                layer = layers[frame["face"]]
            posed = pose_part(layer, poses["joints"].get(name), frame.get(name))
            image.alpha_composite(posed)
        if "breath" in frame:
            image = breathe(image, *poses["breathPivot"], frame["breath"])
        frames.append(image)

    (output / "idle").mkdir(parents=True, exist_ok=True)
    durations = [frame["ms"] for frame in poses["frames"]]
    timing = {"name": "idle", "durationsMs": durations, "loop": True}
    for i, image in enumerate(frames):
        image.save(output / "idle" / f"{i}.png")
    frames[0].save(output / "base.png")
    sheet = Image.new("RGBA", (frames[0].width * len(frames), frames[0].height))
    for i, image in enumerate(frames):
        sheet.paste(image, (i * image.width, 0))
    sheet.save(output / "sheet.png")
    gif_preview(frames, durations, output / "idle.gif")
    (output / "idle" / "timing.json").write_text(json.dumps(timing, indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    for style in ("A", "B", "C"):
        for kind in ("human", "cat"):
            if (ROOT / "source" / "editable" / style / kind / "poses.json").is_file():
                build(style, kind)
