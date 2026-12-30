"""Composite native pixel cels into direction-specific clips and horizontal sheets."""

import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]


def export_clip(target, name, frames, durations, loop=True):
    folder = target / name
    folder.mkdir(parents=True, exist_ok=True)
    for index, frame in enumerate(frames):
        frame.save(folder / f"{index}.png")
    timing = {"name": name, "durationsMs": durations, "loop": loop}
    (folder / "timing.json").write_text(json.dumps(timing, indent=2) + "\n", encoding="utf8")


def export_model(source, target):
    from animate import gif_preview

    model = json.loads((source / "model.json").read_text(encoding="utf8"))
    width, height = model["frameSize"]
    directions = model["rows"]
    count = len(model["columns"])
    sheet = Image.new("RGBA", (width * count, height * len(directions)))
    for layer in model["layers"]:
        with Image.open(source / (layer + ".png")) as part:
            if part.size != sheet.size:
                raise ValueError(f"Unexpected cel grid for {layer}")
            sheet.alpha_composite(part.convert("RGBA"))
    target.mkdir(parents=True, exist_ok=True)
    (target / "facing").mkdir(exist_ok=True)
    sheet.save(target / "walk-sheet.png")
    with Image.open(source / model["facingSource"]) as rests:
        for row, direction in enumerate(directions):
            rest = rests.crop((row * width, 0, (row + 1) * width, height))
            rest.save(target / "facing" / (direction + ".png"))
            frames = [sheet.crop((n * width, row * height, (n + 1) * width, (row + 1) * height))
                      for n in range(count)]
            export_clip(target, "walk-" + direction, frames, model["walkDurationsMs"])
    with Image.open(source / model["idleSource"]) as idle:
        idle.save(target / "sheet.png")
        frames = [idle.crop((n * width, 0, (n + 1) * width, height)).convert("RGBA")
                  for n in range(idle.width // width)]
        frames[0].save(target / "base.png")
        export_clip(target, "idle", frames, model["idleDurationsMs"])
        gif_preview(frames, model["idleDurationsMs"], target / "idle.gif")


def build(style):
    export_model(ROOT / "source" / "editable" / style / "human" / "locomotion",
                 ROOT / "assets" / style / "human")
    source = ROOT / "source" / "editable" / style / "human" / "actions"
    target = ROOT / "assets" / style / "human"
    for spec in sorted(source.glob("*/model.json")):
        action = json.loads(spec.read_text(encoding="utf8"))
        w, h = action["frameSize"]
        cell_count = len(action["durationsMs"])
        strip = Image.new("RGBA", (w * cell_count, h))
        for layer in action["layers"]:
            with Image.open(spec.parent / (layer + ".png")) as cel:
                strip.alpha_composite(cel.convert("RGBA"))
        name = action["name"]
        strip.save(target / (name + "-sheet.png"))
        frames = [strip.crop((n * w, 0, (n + 1) * w, h)) for n in range(cell_count)]
        export_clip(target, name, frames, action["durationsMs"], action["loop"])


def build_workshop():
    herbalist = ROOT / "library" / "herbalist"
    if (herbalist / "source" / "model.json").is_file():
        export_model(herbalist / "source", herbalist)
    portrait = ROOT / "library" / "herbalist-portrait"
    config = portrait / "source" / "layers.json"
    if config.is_file():
        variants = json.loads(config.read_text(encoding="utf8"))
        for name, layer_names in variants["expressions"].items():
            cel = Image.new("RGBA", tuple(variants["size"]))
            for layer_name in layer_names:
                with Image.open(config.parent / layer_name) as part:
                    cel.alpha_composite(part.convert("RGBA"))
            cel.save(portrait / (name + ".png"))


if __name__ == "__main__":
    for style in ("A", "B", "C"):
        build(style)
    build_workshop()
