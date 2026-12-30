"""Bake the pond willow and three oak designs from their native masters and branch guides."""
from pathlib import Path
import argparse
import json
import math

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]

# Each guide follows a supporting limb from the attachment to the free end.
# Its polygon encloses the spray and the air it can move into. Travel is in native pixels.
WILLOW = [
    ((47, 25), (28, 6), (1.05, -.40), .03,
     [(10,31),(18,12),(32,0),(46,0),(51,13),(47,29),(34,39),(12,42)]),
    ((48, 19), (71, 42), (1.75, .40), .09,
     [(46,6),(60,3),(70,12),(85,23),(84,40),(71,55),(52,47),(45,33)]),
    ((30, 27), (6, 49), (2.00, .25), .05,
     [(-4,34),(14,25),(29,21),(39,25),(40,38),(26,42),(22,59),(0,60)]),
    ((32, 44), (8, 97), (3.55, -.30), .16,
     [(13,38),(30,39),(31,47),(24,57),(20,70),(15,83),(14,103),(1,104),(-3,81),(2,60)]),
    ((33, 46), (20, 103), (4.10, -.16), .20,
     [(27,37),(40,40),(39,53),(29,58),(29,75),(24,91),(25,110),(15,109),(16,89),(18,73),(19,60)]),
    ((40, 48), (33, 78), (2.80, .15), .13,
     [(28,43),(39,39),(46,45),(45,58),(39,75),(37,87),(27,86),(27,71),(28,57)]),
    ((42, 31), (43, 62), (1.60, .10), .11,
     [(38,23),(46,24),(53,31),(51,50),(47,66),(41,67),(40,50),(36,41)]),
    ((54, 24), (54, 57), (2.20, -.12), .15,
     [(48,16),(60,17),(66,29),(65,43),(58,59),(51,64),(48,51),(49,36)]),
    ((81, 48), (67, 72), (2.10, .12), .12,
     [(64,43),(76,36),(85,41),(88,49),(83,58),(71,74),(62,76),(62,58)]),
    ((91, 56), (84, 84), (2.50, -.20), .18,
     [(76,51),(92,46),(98,54),(94,70),(88,91),(77,90),(77,68)]),
    ((99, 56), (96, 96), (3.20, -.25), .19,
     [(86,46),(100,45),(106,52),(107,66),(102,82),(101,101),(90,102),(90,82),(88,70)]),
    ((106, 43), (108, 89), (3.25, -.20), .15,
     [(96,35),(106,32),(114,41),(115,53),(111,69),(113,90),(105,94),(101,82),(103,64),(97,52)]),
    ((111, 54), (115, 95), (3.35, -.18), .20,
     [(108,42),(121,44),(126,55),(126,73),(123,84),(121,101),(111,102),(109,85),(111,69)]),
    ((96, 42), (102, 32), (1.15, -.35), .04,
     [(85,40),(89,32),(96,27),(105,27),(110,31),(114,43),(106,47),(93,50)]),
]
OAK = [
    ((55, 40), (47, 13), (1.40, -.60), .03,
     [(27,24),(41,9),(48,4),(62,4),(70,10),(70,23),(61,34),(53,40),(39,42),(28,36)]),
    ((63, 41), (74, 19), (1.25, -.75), .06,
     [(55,29),(62,13),(70,9),(85,14),(95,22),(92,32),(78,38),(63,43)]),
    ((46, 40), (20, 33), (.90, 1.55), .09,
     [(14,25),(31,21),(40,16),(49,16),(51,31),(45,41),(32,44),(18,44),(12,37)]),
    ((37, 51), (5, 47), (.55, 2.30), .13,
     [(-1,39),(13,34),(28,34),(43,39),(41,51),(30,57),(18,61),(4,57),(-1,52)]),
    ((80, 46), (110, 33), (1.05, -1.75), .10,
     [(74,33),(86,22),(94,18),(105,18),(117,26),(120,34),(116,43),(99,48),(80,50)]),
    ((88, 54), (117, 58), (.90, -1.80), .13,
     [(86,43),(96,39),(111,41),(124,50),(126,61),(123,67),(110,69),(97,64),(88,61)]),
    ((69, 59), (42, 60), (.65, 1.55), .10,
     [(37,54),(48,49),(59,47),(71,50),(78,59),(76,65),(67,69),(52,69),(40,67),(35,61)]),
    ((45, 79), (7, 73), (.70, 2.25), .14,
     [(2,64),(14,61),(29,58),(41,62),(46,68),(43,77),(33,80),(20,83),(8,85),(1,80)]),
    ((40, 85), (11, 91), (.70, 1.95), .19,
     [(5,83),(18,78),(30,78),(43,83),(41,88),(30,94),(15,98),(4,97)]),
    ((89, 76), (119, 79), (.80, -2.05), .16,
     [(88,70),(100,65),(113,63),(124,66),(128,75),(128,87),(121,89),(105,88),(89,82)]),
    ((89, 88), (110, 96), (1.10, -1.50), .19,
     [(85,84),(94,79),(106,81),(116,85),(118,94),(116,104),(102,105),(94,99),(88,96)]),
]

# Exposed structural wood stays registered, including the two forks below the willow crown.
WILLOW_WOOD = [
    [(-3,109),(31,109),(38,98),(45,89),(49,78),(46,68),(40,60),(41,54),(48,58),
     (56,70),(58,79),(70,73),(76,65),(82,62),(86,63),(77,76),(68,83),(60,92),
     (56,103),(69,109),(85,117),(126,117),(126,140),(-3,140)],
    [(24,51),(31,49),(39,50),(45,53),(51,62),(49,66),(42,57),(36,53),(28,53)],
    [(77,63),(84,60),(93,58),(100,57),(103,59),(93,61),(82,66),(76,69)],
]
OAK_WOOD = [
    [(-2,107),(44,106),(48,96),(56,88),(52,85),(43,82),(38,79),(43,78),(53,81),
     (62,83),(68,76),(70,67),(69,60),(72,60),(78,65),(81,73),(86,72),(94,68),
     (97,68),(95,71),(83,78),(80,87),(77,97),(82,99),(93,96),(94,97),(84,102),
     (76,103),(83,112),(131,111),(131,148),(-2,148)],
]

# The grey oak has a rigid bare spur on the right. Its windward sprays form flat shelves.
WINDWORN = [
    ((56,30),(70,7),(1.5,-.65),.05,[(39,25),(40,9),(57,7),(65,1),(80,1),(83,16),(73,27),(59,34),(45,34)]),
    ((47,29),(23,27),(.8,1.65),.07,[(17,23),(29,15),(43,15),(52,20),(52,30),(44,35),(29,36),(16,37)]),
    ((62,30),(85,20),(.9,-1.4),.10,[(55,17),(71,13),(86,13),(89,19),(86,26),(72,32),(58,33)]),
    ((47,41),(27,38),(1,1.55),.09,[(25,30),(40,27),(54,29),(63,33),(61,39),(47,46),(29,46),(23,42)]),
    ((41,50),(9,44),(.85,2.20),.13,[(4,37),(20,35),(30,35),(41,40),(47,48),(37,54),(23,56),(7,58),(3,53)]),
    ((27,68),(8,67),(.65,1.8),.14,[(3,63),(14,57),(24,57),(28,63),(29,69),(20,72),(6,73),(2,70)]),
    ((78,44),(103,40),(1.35,-1.45),.13,[(77,37),(94,31),(108,33),(112,38),(109,45),(93,50),(78,50)]),
    ((63,59),(52,60),(.85,1.45),.06,[(44,52),(54,50),(63,52),(68,56),(68,64),(58,68),(47,67)]),
    ((75,62),(114,58),(1.3,-1.85),.15,[(66,52),(81,48),(95,50),(106,46),(122,51),(123,61),(108,65),(83,69),(72,68)]),
    ((79,73),(117,79),(1.3,-2.2),.16,[(75,68),(86,62),(102,64),(123,66),(127,74),(124,86),(109,89),(94,81),(78,79)]),
    ((68,80),(94,91),(1.1,-1.65),.18,[(66,78),(72,77),(81,80),(93,84),(101,91),(98,96),(83,95),(71,87)]),
]
WINDWORN_WOOD = [
    [(-3,97),(38,97),(39,86),(37,83),(29,79),(20,71),(17,64),(20,62),(26,70),(35,75),(43,77),
     (44,70),(48,61),(50,61),(48,77),(55,73),(61,69),(69,64),(73,67),(68,74),(58,81),(56,88),
     (69,96),(131,97),(131,148),(-3,148)],
    [(62,58),(66,50),(69,39),(73,34),(76,37),(81,33),(88,22),(90,15),(94,11),(99,11),
     (93,19),(92,24),(97,22),(103,20),(103,23),(96,25),(87,34),(82,41),(77,47),(72,51),(67,56)],
]

# In the moonleaf design the purple shoots hang below three separate woody junctions.
MOONLEAF = [
    ((59,41),(57,7),(1.60,-.35),.05,[(35,22),(41,12),(49,10),(53,1),(66,0),(75,7),(77,20),(66,28),(57,36),(43,38)]),
    ((50,38),(27,30),(1.1,1.5),.06,[(18,26),(26,20),(40,17),(51,20),(56,31),(48,41),(32,44),(17,38)]),
    ((73,39),(81,19),(1.30,-1.15),.09,[(63,22),(70,15),(78,8),(86,9),(94,19),(92,30),(83,33),(71,32)]),
    ((46,53),(10,57),(.7,2.15),.12,[(2,47),(14,42),(28,37),(47,39),(54,46),(49,55),(35,62),(21,69),(6,65),(0,59)]),
    ((78,48),(108,43),(1.10,-1.95),.13,[(72,40),(84,33),(94,27),(104,29),(116,36),(119,44),(113,51),(95,55),(77,53)]),
    ((86,58),(119,62),(.90,-1.85),.15,[(84,52),(96,50),(111,47),(120,53),(126,60),(128,69),(114,73),(94,65),(86,65)]),
    ((60,67),(72,61),(1.35,-.8),.10,[(49,59),(58,53),(68,51),(79,55),(82,62),(74,69),(59,74),(49,70)]),
    ((81,79),(96,80),(1.20,-1.10),.12,[(72,71),(79,64),(89,64),(99,69),(104,76),(102,85),(92,91),(80,85)]),
    ((28,62),(18,97),(3.0,.15),.19,[(15,65),(26,60),(34,61),(38,69),(31,75),(26,88),(22,100),(13,102),(9,85),(11,73)]),
    ((77,85),(74,113),(2.9,-.10),.21,[(67,88),(74,82),(81,83),(86,88),(87,99),(82,109),(78,117),(68,117),(66,107),(65,98)]),
    ((100,68),(107,111),(3.05,-.18),.20,[(96,67),(103,65),(113,69),(119,74),(120,94),(114,105),(111,115),(102,115),(99,102),(99,91)]),
]
MOONLEAF_WOOD = [
    [(-3,115),(37,114),(39,101),(39,94),(34,88),(31,85),(33,79),(38,74),(46,68),(47,62),(42,57),
     (40,51),(43,50),(49,56),(51,52),(59,49),(61,51),(53,58),(51,66),(43,76),(40,82),(45,90),
     (50,93),(57,85),(60,79),(61,72),(64,72),(64,80),(70,78),(73,79),(65,84),(56,93),(55,100),
     (62,110),(65,114),(131,115),(131,147),(-3,147)],
    [(59,50),(62,44),(66,40),(74,39),(79,35),(79,28),(81,27),(83,32),(81,38),(74,42),(68,44),(64,50)],
]

PROFILES = {
    "river-willow": (WILLOW, WILLOW_WOOD, 32, 123),
    "oak": (OAK, OAK_WOOD, 24, 180),
    "windworn-oak": (WINDWORN, WINDWORN_WOOD, 24, 191),
    "moonleaf-oak": (MOONLEAF, MOONLEAF_WOOD, 32, 144),
}


def mask(size, polygons, feather):
    field = Image.new("L", size, 0)
    draw = ImageDraw.Draw(field)
    for polygon in polygons:
        draw.polygon(polygon, fill=255)
    if feather:
        field = field.filter(ImageFilter.GaussianBlur(feather))
    return np.asarray(field, dtype=float) / 255


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def breeze(t):
    return np.sin(t) + .10 * (1 - np.cos(2 * t)) + .10 * np.sin(2 * t + .20)


def motion_fields(size, guides, wood):
    width, height = size
    y, x = np.mgrid[:height, :width]
    pinned = mask(size, wood, 0)
    mobility = (1 - pinned) * (1 - mask(size, wood, 1.8))
    fields = []
    cover = np.zeros((height, width))
    for anchor, tip, travel, lag, envelope in guides:
        bx, by = tip[0] - anchor[0], tip[1] - anchor[1]
        along = np.clip(((x - anchor[0]) * bx + (y - anchor[1]) * by) / (bx*bx + by*by), 0, 1)
        influence = mask(size, [envelope], 2)
        cover += influence
        # The second joint carries the tip through the reversal after its supporting branch.
        stem = .49 * smooth(along / .85)
        tip_bend = .51 * smooth((along - .25) / .75)
        arrival = lag + .46 * (anchor[0] / width - .65)
        fields.append((influence, stem, tip_bend, arrival, travel))
    denom = np.maximum(cover, 1)
    return x, y, mobility / denom, fields


def narrow_links(source):
    occupied = source[:, :, 3] != 0
    height, width = occupied.shape
    around = np.pad(occupied, 1)
    degree = np.zeros_like(occupied, dtype=int)
    for oy in (-1, 0, 1):
        for ox in (-1, 0, 1):
            if ox or oy:
                degree += around[1+oy:1+oy+height, 1+ox:1+ox+width]
    links = []
    for ox, oy in ((1, 0), (0, 1), (1, 1), (-1, 1)):
        neighbour = around[1+oy:1+oy+height, 1+ox:1+ox+width]
        ay, ax = np.nonzero(occupied & neighbour)
        by, bx = ay+oy, ax+ox
        thin = (degree[ay, ax] <= 4) | (degree[by, bx] <= 4)
        links.append((ay[thin], ax[thin], by[thin], bx[thin]))
    return links


def neighbours(mask):
    height, width = mask.shape
    padded = np.pad(mask, 1)
    return np.logical_or.reduce([padded[y:y+height, x:x+width] for y in range(3) for x in range(3)])


def detached(frame, root):
    occupied = frame[:, :, 3] != 0
    reached = np.zeros_like(occupied)
    reached[root] = True
    while True:
        grown = neighbours(reached) & occupied
        if np.array_equal(reached, grown):
            return occupied & ~reached
        reached = grown


def carry_twigs(frame, source, links, dx, dy, root):
    # Follow existing pixel-to-pixel strands. At a diagonal bend a one-cell
    # strand may lie between two inverse samples. Restore only an empty cell.
    broken = detached(frame, root)
    if not broken.any():
        return
    repair_zone = neighbours(neighbours(neighbours(broken)))
    for ay, ax, by, bx in links:
        x0, y0 = ax + dx[ay, ax], ay + dy[ay, ax]
        x1, y1 = bx + dx[by, bx], by + dy[by, bx]
        gap = np.maximum(abs(np.rint(x1)-np.rint(x0)), abs(np.rint(y1)-np.rint(y0))) > 1
        for t in (0, .5, 1):
            xx = np.rint(x0 + t * (x1-x0)).astype(int)
            yy = np.rint(y0 + t * (y1-y0)).astype(int)
            vacant = (frame[yy, xx, 3] == 0) & repair_zone[yy, xx]
            if t == .5:
                vacant &= gap
            sy, sx = (ay, ax) if t < 1 else (by, bx)
            frame[yy[vacant], xx[vacant]] = source[sy[vacant], sx[vacant]]


def bake(image, fields, count):
    x, y, weight, branches = fields
    source = np.array(image)
    pad = np.pad(source, ((1,1),(1,1),(0,0)))
    links = narrow_links(source)
    root = np.unravel_index(np.flatnonzero(source[:, :, 3])[-1], source.shape[:2])
    frames = []
    for index in range(count):
        phase = math.tau * index / count
        dx = np.zeros_like(weight)
        dy = np.zeros_like(weight)
        for influence, stem, tip_bend, lag, (tx, ty) in branches:
            near, far = lag, lag + .38
            bend = stem * (breeze(phase-near) - breeze(-near))
            bend += tip_bend * (breeze(phase-far) - breeze(-far))
            dx += tx * influence * bend
            dy += ty * influence * bend
        dx *= weight
        dy *= weight
        # Give the outside edge one transparent texel; no wrapping or repeated border colors.
        dx = np.clip(dx, -.7*np.maximum(0, x-1), .7*np.maximum(0, image.width-2-x))
        dy = np.clip(dy, -.7*np.maximum(0, y-1), .7*np.maximum(0, image.height-2-y))
        sx = np.rint(x-dx).astype(int)
        sy = np.rint(y-dy).astype(int)
        frame = pad[np.clip(sy+1,0,image.height+1),np.clip(sx+1,0,image.width+1)]
        carry_twigs(frame, source, links, dx, dy, root)
        frame[weight == 0] = source[weight == 0]
        # Each of the four masters has one connected silhouette. Reject any
        # unsupported tip sample after restoring the trunk and its negative space.
        frame[detached(frame, root)] = 0
        frames.append(Image.fromarray(frame))
    return frames


def build(key, dest):
    branches, pins, count, milliseconds = PROFILES[key]
    image = Image.open(dest/"base.png").convert("RGBA")
    fields = motion_fields(image.size, branches, pins)
    frames = bake(image, fields, count)
    durations = [milliseconds] * len(frames)
    folder = dest/"wind"
    folder.mkdir(exist_ok=True)
    width, height = image.size
    sheet = Image.new("RGBA", (width * len(frames), height))
    for i, frame in enumerate(frames):
        frame.save(folder/f"{i}.png")
        sheet.paste(frame, (i*width, 0))
    sheet.save(dest/"wind-sheet.png")
    timing = dict(name="wind", durationsMs=durations, loop=True)
    (folder/"timing.json").write_text(json.dumps(timing)+"\n",encoding="utf8")
    if key == "river-willow":
        meta = json.loads((dest/"asset.json").read_text(encoding="utf8"))
        prefix = "library/river-willow/"
        clips = [prefix+f"wind/{i}.png" for i in range(len(frames))]
        wind = dict(timing, frames=clips, sheet=prefix+"wind-sheet.png")
        meta["animations"] = [wind if c["name"]=="wind" else c for c in meta["animations"]]
        meta["sheet"] = wind["sheet"]
        (dest/"asset.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf8")


if __name__ == "__main__":
    folders = {
        "oak": ROOT/"assets/A/tree",
        "windworn-oak": ROOT/"assets/B/tree",
        "moonleaf-oak": ROOT/"assets/C/tree",
        "river-willow": ROOT/"library/river-willow",
    }
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids", nargs="*", metavar="TREE", help="One or more trees; defaults to the trees installed in this pack.")
    requested = parser.parse_args().ids
    trees = requested or [key for key, folder in folders.items() if (folder/"base.png").is_file()]
    if not trees:
        parser.error("This pack contains none of the supported tree masters.")
    for key in trees:
        if key not in folders or not (folders[key]/"base.png").is_file():
            parser.error(f"Unknown or unavailable tree: {key}")
    for key in trees:
        build(key, folders[key])

