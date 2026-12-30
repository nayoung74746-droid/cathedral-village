"""Build engine-neutral atlases and a Tiled workshop from the native artwork.

Run with Python 3.10+ and Pillow. All image coordinates use top-left pixel edges.
"""

import argparse
import json
import os
import tempfile
from pathlib import Path

from PIL import Image
from release_info import rights


PAGE = 1024
BORDER = 2


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def rgba(path):
    with Image.open(path) as image:
        return image.convert("RGBA")


def sources(root):
    library = read(root / "metadata/library.json")["assets"]
    pilots = read(root / "metadata/manifest.json")["assets"]
    owners = library + [a for a in pilots if a["image"] not in {row["image"] for row in library}]
    assets, sprites, clips, sheets = [], {}, [], []
    for owner in owners:
        asset_id = owner["id"]
        directory = (root / owner["image"]).parent
        pivot = owner["pivot"]
        equipped = owner.get("equipped", {})
        row = {"id": asset_id, "style": owner["style"], "image": owner["image"], "pivot": pivot, **rights()}
        if "motionProfile" in owner:
            row["motionProfile"] = owner["motionProfile"]
        assets.append(row)
        for file in sorted(directory.rglob("*.png")):
            parts = file.relative_to(directory).parts
            if {"source", "sheets", "editable"}.intersection(parts) or file.name.endswith("sheet.png"):
                continue
            key = file.relative_to(root).as_posix()
            with Image.open(file) as image:
                w, h = image.size
            if key == equipped.get("image"):
                anchor = equipped["grip"]
            elif key in owner.get("fieldCrop", {}).get("stages", []):
                anchor = owner["fieldCrop"]["pivot"]
            elif key in owner.get("imagePivots", {}):
                anchor = owner["imagePivots"][key]
            elif (w, h) != (owner["width"], owner["height"]) and not file.name.endswith("shadow.png"):
                anchor = [round(pivot[0]*w/owner["width"]), round(pivot[1]*h/owner["height"])]
            else:
                anchor = pivot
            if not (0 <= anchor[0] <= w and 0 <= anchor[1] <= h):
                raise ValueError(f"Pivot outside {key}: {anchor} for {(w,h)}")
            sprites[key] = (w, h, anchor)
        by_name = {}
        for item in owner.get("animations", []):
            clip = {k: item[k] for k in ("name", "frames", "durationsMs", "loop")}
            if "motionProfile" in item:
                clip["motionProfile"] = item["motionProfile"]
            if len(clip["frames"]) != len(clip["durationsMs"]) or not clip["frames"]:
                raise ValueError(f"Invalid frame count: {asset_id} {clip['name']}")
            if any(t <= 0 for t in clip["durationsMs"]) or any(k not in sprites for k in clip["frames"]):
                raise ValueError(f"Invalid animation: {asset_id} {clip['name']}")
            clip["owner"] = asset_id
            clips.append(clip)
            by_name[clip["name"]] = clip
        if owner.get("walkSheet"):
            w, h, _ = sprites[owner["image"]]
            rows = [{"direction": face, "clip": "walk-" + face, "durationsMs": by_name["walk-" + face]["durationsMs"]}
                    for face in owner["walkDirections"]]
            sheet = rgba(root / owner["walkSheet"])
            columns = owner["walkFrameCount"]
            if sheet.size != (columns * w, len(rows) * h):
                raise ValueError(f"Invalid sheet size: {owner['walkSheet']}")
            for y, entry in enumerate(rows):
                for x, key in enumerate(by_name[entry["clip"]]["frames"]):
                    native = rgba(root / key)
                    cell = sheet.crop((x * w, y * h, (x + 1) * w, (y + 1) * h))
                    if cell.tobytes() != native.tobytes():
                        raise ValueError(f"Walk sheet cell differs: {key}")
            sheets.append({"owner": asset_id, "image": "../" + owner["walkSheet"], "cell": [w, h],
                           "pivot": pivot, "columns": columns, "rows": rows, "stridePixels": owner["stridePixels"]})
    return assets, sprites, clips, sheets


def layouts(sprites):
    pages, page = [], []
    x = y = row_height = 0
    for key, (w, h, pivot) in sorted(sprites.items(), key=lambda pair: (-pair[1][1], -pair[1][0], pair[0])):
        outer_w, outer_h = w + BORDER * 2, h + BORDER * 2
        if max(outer_w, outer_h) > PAGE:
            raise ValueError(f"Sprite exceeds {PAGE}px: {key}")
        if x + outer_w > PAGE:
            x, y, row_height = 0, y + row_height, 0
        if y + outer_h > PAGE:
            pages.append(page)
            page, x, y, row_height = [], 0, 0, 0
        page.append({"key": key, "rect": [x + BORDER, y + BORDER, w, h], "pivot": pivot})
        x += outer_w
        row_height = max(row_height, outer_h)
    if page:
        pages.append(page)
    return pages


def extrude(page, image, x, y):
    w, h = image.size
    page.paste(image, (x, y))
    for source, target in [
        ((0, 0, 1, h), (x - 1, y)), ((w - 1, 0, w, h), (x + w, y)),
        ((0, 0, w, 1), (x, y - 1)), ((0, h - 1, w, h), (x, y + h)),
    ]:
        page.paste(image.crop(source), target)
    for src_x, dst_x in [(0, x - 1), (w - 1, x + w)]:
        for src_y, dst_y in [(0, y - 1), (h - 1, y + h)]:
            page.putpixel((dst_x, dst_y), image.getpixel((src_x, src_y)))


def build_atlases(root, output, sprites):
    entries = []
    for i, rows in enumerate(layouts(sprites), 1):
        stem = f"atlas-{i:02d}"
        used_h = max(r["rect"][1] + r["rect"][3] + BORDER for r in rows)
        height = 1 << (used_h - 1).bit_length()
        page = Image.new("RGBA", (PAGE, height))
        frames = {}
        for row in rows:
            x, y, w, h = row["rect"]
            px, py = row["pivot"]
            image = rgba(root / row["key"])
            extrude(page, image, x, y)
            frames[row["key"]] = {
                "frame": {"x": x, "y": y, "w": w, "h": h},
                "rotated": False, "trimmed": False, "spriteSourceSize": {"x": 0, "y": 0, "w": w, "h": h},
                "sourceSize": {"w": w, "h": h}, "pivot": {"x": px / w, "y": py / h},
            }
        page.save(output / (stem + ".png"))
        write(output / (stem + ".json"), {"frames": frames, "meta": {"app": "PixelFoundry", "version": "1.0",
              "image": stem + ".png", "format": "RGBA8888", "size": {"w": PAGE, "h": height}, "scale": "1"}})
        stored = rgba(output / (stem + ".png"))
        for row in rows:
            x, y, w, h = row["rect"]
            if stored.crop((x, y, x + w, y + h)).tobytes() != rgba(root / row["key"]).tobytes():
                raise ValueError("Atlas pixel mismatch: " + row["key"])
        entries.append({"image": stem + ".png", "data": stem + ".json", "width": PAGE, "height": height, "sprites": rows})
    return entries


def image_refs(data):
    if isinstance(data, str) and data.endswith(".png"):
        yield data
    elif isinstance(data, dict):
        for value in data.values():
            yield from image_refs(value)
    elif isinstance(data, list):
        for value in data:
            yield from image_refs(value)


def tiled(root, output, room, sprites, assets, map_name="workshop", wind_by_owner=None):
    grid = room["tileSize"]
    width, height = [n // grid for n in room["size"]]
    cells=[];decals=[];motion={}
    for raw in room["tiles"]:
        tile=raw.copy()
        if not tile.get("image"):
            n=tile.get("variant",0)
            tile["image"]="assets/A/terrain/"+(f"v{n}.png" if n else "base.png")
            if tile.get("worn"):
                decals.append(dict(image=f"assets/A/terrain/worn/{tile['worn']}.png",x=tile["x"],y=tile["y"]))
        if tile.get("frames"):motion[tile["image"]]=(tile["frames"],tile.get("timer",160))
        cells.append(tile)
    for obj in room.get("details",[]):
        decals.append(dict(obj,image=obj.get("image") or f"assets/A/terrain/detail/{obj.get('type')}.png"))
    ground = sorted({t["image"] for t in cells}|{f for frames,_ in motion.values() for f in frames})
    ground_ids = {key: i + 1 for i, key in enumerate(ground)}
    d = {a["image"]: a for a in assets}
    by_id={a["id"]:a for a in assets}
    actors = []
    wind_tiles = {}
    for raw in room["objects"]:
        default_image = "assets/A/" + raw["kind"] + "/base.png"
        if raw["kind"]=="human" and "playerAsset" in room:default_image=by_id[room["playerAsset"]]["image"]
        key = raw.get("image", default_image)
        owner = d.get(key) or by_id[raw["id"]]
        if wind_by_owner and key == owner["image"] and owner["id"] in wind_by_owner:
            wind_tiles[key] = wind_by_owner[owner["id"]]
        pivot = raw.get("pivot", owner["pivot"])
        actors.append((raw, key, pivot))
    images = set(obj["image"] for obj in decals)
    for raw, key, _ in actors:
        images.add(key)
        shadow = raw.get("shadow", str(Path(key).with_name("shadow.png")).replace("\\", "/"))
        if shadow in sprites:
            images.add(shadow)
    # Keep existing tile IDs stable. Append the native wind cels as animation targets.
    frame_images = {key for clip in wind_tiles.values() for key in clip["frames"]}
    objects = sorted(images) + sorted(frame_images - images)
    object_ids = {key: len(ground) + i + 1 for i, key in enumerate(objects)}
    for name, keys in [(map_name+"-ground", ground), (map_name+"-objects", objects)]:
        tiles = [{"id": i, "image": "../../" + key, "imagewidth": sprites[key][0], "imageheight": sprites[key][1]}
                 for i, key in enumerate(keys)]
        if name.endswith("-ground"):
            for entry,key in zip(tiles,keys):
                if key in motion:
                    frames,ms=motion[key]
                    entry["animation"]=[{"tileid":ground_ids[f]-1,"duration":ms} for f in frames]
        else:
            for key, clip in wind_tiles.items():
                base_id = object_ids[key] - len(ground) - 1
                tiles[base_id]["animation"] = [
                    {"tileid": object_ids[frame] - len(ground) - 1, "duration": ms}
                    for frame, ms in zip(clip["frames"], clip["durationsMs"])
                ]
        write(output / (name + ".tsj"), {"type": "tileset", "version": "1.10", "tiledversion": "1.11.0",
              "name": name, "tilewidth": max(t["imagewidth"] for t in tiles), "tileheight": max(t["imageheight"] for t in tiles),
              "tilecount": len(tiles), "columns": 0, "spacing": 0, "margin": 0, "objectalignment": "topleft",
              "grid": {"orientation": "orthogonal", "width": grid, "height": grid}, "tiles": tiles})
    data = [0] * (width * height)
    for tile in cells:
        data[(tile["y"] // grid) * width + tile["x"] // grid] = ground_ids[tile["image"]]
    layers = [{"id": 1, "name": "Floor and walls", "type": "tilelayer", "x": 0, "y": 0, "visible": True,
               "opacity": 1, "width": width, "height": height, "data": data}]
    next_id = 1

    def group(name, records, visible=True):
        nonlocal next_id
        for obj in records:
            obj.update(id=next_id, rotation=0, visible=True)
            next_id += 1
        layers.append({"id": len(layers) + 1, "name": name, "type": "objectgroup", "x": 0, "y": 0,
                       "draworder": "index", "visible": visible, "opacity": 1, "objects": records})

    def picture(key, x, y):
        w, h, _ = sprites[key]
        return {"name": key, "gid": object_ids[key], "x": x, "y": y, "width": w, "height": h}

    group("Details", [picture(obj["image"], obj["x"], obj["y"]) for obj in decals])
    shadows, figures, floor_figures, barriers = [], [], [], []
    for raw, key, (px, py) in sorted(actors, key=lambda row: row[0]["y"]):
        x, y = raw["x"], raw["y"]
        shadow = raw.get("shadow", str(Path(key).with_name("shadow.png")).replace("\\", "/"))
        if shadow in object_ids:
            shadows.append(picture(shadow, x - px, y - py))
        target=floor_figures if raw.get("drawLayer")=="ground" else figures
        target.append(picture(key, x - px, y - py))
        if "collision" in raw:
            cx, cy, w, h = raw["collision"]
            barriers.append({"name": raw.get("id", raw["kind"]), "x": x + cx, "y": y + cy, "width": w, "height": h})
    for x, y, w, h in room.get("barriers", []):
        barriers.append({"name": "Barrier", "x": x, "y": y, "width": w, "height": h})
    if floor_figures:group("Floor objects",floor_figures)
    group("Shadows", shadows)
    group("Furniture and actors", figures)
    group("Collision", barriers, False)
    group("Exits", [{"name": e["to"], "x": e["x"], "y": e["y"], "width": e["w"], "height": e["h"],
           "properties": [{"name": "destination", "type": "string", "value": e["to"]},
                          {"name": "spawnX", "type": "int", "value": e["spawn"][0]},
                          {"name": "spawnY", "type": "int", "value": e["spawn"][1]}]} for e in room["exits"]], False)
    write(output / (map_name+".tmj"), {"type": "map", "version": "1.10", "tiledversion": "1.11.0",
          "orientation": "orthogonal", "renderorder": "right-down", "infinite": False, "width": width,
          "height": height, "tilewidth": grid, "tileheight": grid, "nextlayerid": len(layers) + 1,
          "nextobjectid": next_id, "tilesets": [{"firstgid": 1, "source": map_name+"-ground.tsj"},
          {"firstgid": len(ground) + 1, "source": map_name+"-objects.tsj"}], "layers": layers})


def build(root):
    assets, sprites, clips, sheets = sources(root)
    regions = read(root / "metadata/regions.json")["maps"]
    for path in set(image_refs(regions)):
        if path.startswith("world/ground/"):
            with Image.open(root / path) as tile:
                sprites[path] = (*tile.size, [0, 0])
    missing = set(image_refs(regions)) - set(sprites)
    if missing:
        raise ValueError(f"Missing regional sprites: {sorted(missing)}")
    portable, tiled_dir = root / "portable", root / "examples/tiled"
    for directory in (portable, tiled_dir):
        directory.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=portable) as temp:
        stage = Path(temp)
        pages = build_atlases(root, stage, sprites)
        catalog = {**rights(), "schema": "PixelFoundry portable 1", "coordinates": "Top-left pixel edges, +x right, +y down.",
                   "frameKeys": "Original project-relative PNG paths. Page files are relative to this catalog.",
                   "scale": 1, "tileSize": 32, "pages": pages, "assets": assets, "clips": clips, "walkSheets": sheets}
        write(stage / "catalog.json", catalog)
        tiled_stage = stage / "tiled"
        tiled_stage.mkdir()
        wind_by_owner = {clip["owner"]: clip for clip in clips if clip["name"] == "wind"}
        for name,room in regions.items():
            tiled(root,tiled_stage,room,sprites,assets,name,wind_by_owner)
        for file in tiled_stage.iterdir():
            os.replace(file, tiled_dir / file.name)
        files = [p for p in stage.iterdir() if p.is_file()]
        for file in sorted(files, key=lambda p: p.name == "catalog.json"):
            os.replace(file, portable / file.name)
        active = {p.name for p in files}
        for file in portable.glob("atlas-[0-9][0-9].*"):
            if file.name not in active and file.suffix in (".json", ".png"):
                file.unlink()
    print(f"{len(assets)} assets, {len(sprites)} decoded sprites, {len(pages)} pages, {len(clips)} clips, {len(sheets)} walk sheets.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    build(parser.parse_args().root.resolve())
