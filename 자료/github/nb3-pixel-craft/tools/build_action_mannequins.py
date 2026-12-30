"""
Everyday-Action Mannequins (CC0): the 14 `uni_*` skeletons and their NB3 pose cards, made by code
=================================================================================================
  python3 tools/build_action_mannequins.py [OUT_DIR]        default: mannequins/actions

Same body, same camera, same grid as the `studio_64` walk: 56-58px tall, 160x90 card, feet on row 58, and a seated
hip on row 45 (as in nb3-pixel-paperdoll-craft). extract_nb3_strip.py cuts these cards pixel for pixel.
A pose is a few points in body units: x to the figure's left, y up, z forward. Change a number, run it again.
Rows of a skeleton: SE, SW (mirrored) and, where the action is needed from behind, NE, NW (mirrored).
"""
import json
import math
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_mannequin_library as bml

CFG = bml.ARCHETYPES["studio_64"]
CELL, PITCH = 64, bml.PERSPECTIVES["iso8"]["pitch_sin"]
THIGH, SHIN = 9.47, 8.76

STAND = dict(hip=(0, 20.8, 0), lean=2, nod=0.45, feet=((4.45, 3.1, 0.6), (-4.45, 3.1, -0.6)), hands=((8.8, 22, 2), (-8.8, 22, 2)))
SIT = dict(hip=(0, 17.4, 0), lean=-1, nod=0.45, feet=((3.6, 4.9, 9.4), (-3.6, 4.9, 9.4)), hands=((4.6, 20.6, 7), (-4.6, 20.6, 7)), shin=12.2)
LIE = dict(hip=(0, 13.2, 15.4), lean=-86, nod=1.0, feet=((1.5, 12.4, 20.2), (-5.5, 10.4, 19.0)), hands=((3.0, 19.6, 7), (-2.4, 19.4, 6)), closed=True, eyes=((-2, -2), (3, -4)), pole=(-0.5, 0.8, 0.6))      # lifted 7 so that it fits the cell; the mattress lies on the row in the catalogue
WIDE = dict(feet=((5.6, 3.1, 1.4), (-5.6, 3.1, -1.4)))
HIPS = dict(hands=((8.6, 25.5, 0.5), (-8.6, 25.5, 0.5)), elbow=(1.6, 0, -0.7))


def P(base, **more):
    return dict(base, **more)


# id: four frames; what is held in which hand (0 left, 1 right)
ACTIONS = {
    "uni_sleep_bed": [P(LIE), P(LIE, swell=0.5), P(LIE, swell=0.9), P(LIE, swell=0.5)],
    "uni_nap_desk": [P(SIT, lean=a, nod=1.15, hands=((-1.5, 27, 17), (2.0, 27, 16)), closed=True) for a in (28, 27.3, 26.6, 27.3)],
    "uni_chat": [P(STAND), P(STAND, hands=((10.5, 34, 10), (-8.8, 22, 2))), P(STAND, hands=((10, 31, 11), (-6, 30, 11)), lean=4), P(STAND, nod=2.6)],
    "uni_argue": [P(STAND, **WIDE, **HIPS), P(STAND, **WIDE, lean=7, hands=((8.6, 25.5, 0.5), (0.5, 38, 15)), elbow=(1.6, 0, -0.7)),
                  P(STAND, **WIDE, hands=((13, 34, 10), (-14, 33, 9))), P(STAND, **WIDE, **HIPS, lean=5)],
    "uni_happy": [P(STAND, hands=((5, 33, 9), (-5, 33, 9))), P(STAND, hip=(0, 22.6, 0), hands=((13, 52, 3), (-13, 52, 3)), feet=((4.4, 6.4, 1.5), (-4.4, 5.6, -3))),
                  P(STAND, hands=((11, 47, 7), (-6, 34, 9))), P(STAND, hip=(0, 18.8, -1), lean=9, hands=((6, 31, 10), (-6, 31, 10)))],
    "uni_toast_tea": [P(SIT, hands=((3.4, 29, 10), (-2.4, 30.5, 10.5))), P(SIT, lean=8, hands=((4.6, 20.6, 7), (3, 33, 16))), P(SIT, lean=-7, hands=((4.6, 20.6, 7), (-3.2, 46, 10))), P(SIT, hands=((3.4, 28.5, 10), (-2.4, 30, 10.5)))],
    "uni_eat_bowl": [P(SIT, hands=((3.0, 30, 11.5), (-3.2, 31, 10.5))), P(SIT, hands=((3.0, 31, 11.5), (-2.6, 35.5, 11.5))), P(SIT, lean=3, hands=((3.0, 33, 11.5), (-1.6, 40, 11.5))), P(SIT, hands=((3.0, 30, 11.5), (-3.2, 32, 10.5)))],
    "uni_snack": [P(STAND, hands=((8.8, 22, 2), (-1.5, 32, 11))), P(STAND, hands=((8.8, 22, 2), (-0.6, 40.5, 11.8))), P(STAND, nod=1.8, hands=((8.8, 22, 2), (-0.6, 40, 11.8))), P(STAND, hands=((8.8, 22, 2), (-1.5, 33, 11)))],
    "uni_surprised": [P(STAND), P(STAND, hip=(0, 20.2, -1), lean=-11, hands=((9, 40, 9), (-9, 40, 9)), feet=((4.45, 3.1, 3.4), (-4.45, 3.1, -3.4))),
                      P(STAND, hip=(0, 20.2, -1), lean=-8, hands=((8.4, 39, 9), (-8.4, 39, 9)), feet=((4.45, 3.1, 3.4), (-4.45, 3.1, -3.4))), P(STAND, lean=-2, hands=((3.5, 32, 9), (-3.5, 32, 9)))],
    "uni_sad_sigh": [P(STAND, lean=7, nod=1.7), P(STAND, lean=9, nod=1.6, hands=((7.5, 21, 4), (-1.6, 43, 12.5))), P(STAND, hip=(0, 20.4, 0), lean=12, nod=1.8, hands=((7.0, 20.5, 5), (-7.0, 20.5, 5)), closed=True), P(STAND, lean=8, nod=1.7)],
    "uni_bow_greet": [P(STAND), P(STAND, hands=((1.4, 35, 11), (-1.4, 34, 11))), P(STAND, hip=(0, 20.6, -2), lean=26, nod=1.15, hands=((1.4, 31, 17), (-1.4, 30, 17)), closed=True), P(STAND, lean=6, hands=((1.4, 34, 12), (-1.4, 33, 12)))],
    "uni_wave_beckon": [P(STAND, hands=((8.8, 22, 2), (-11.5, 50.5, 2)), elbow=(1.2, -0.5, 0)), P(STAND, hands=((8.8, 22, 2), (-16.5, 48, 2)), elbow=(1.0, -0.8, 0)), P(STAND, hands=((8.8, 22, 2), (-10.5, 50.8, 2)), elbow=(1.2, -0.5, 0)), P(STAND, hands=((8.8, 22, 2), (-16, 48.5, 2)), elbow=(1.0, -0.8, 0))],
    "uni_stretch_yawn": [P(STAND, hands=((6, 32, 9), (-6, 32, 9))), P(STAND, lean=-3, hands=((13, 51, 1), (-13, 51, 1)), closed=True), P(STAND, lean=-7, hands=((15, 49, 0), (-15, 49, 0)), closed=True), P(STAND)],
    "uni_clap_cheer": [P(STAND, hands=((6.5, 33, 11), (-6.5, 33, 11))), P(STAND, hands=((1.6, 34, 12), (-1.6, 34, 12))), P(STAND, hands=((6.5, 33, 11), (-6.5, 33, 11))), P(STAND, lean=3, hands=((1.6, 35, 12), (-1.6, 35, 12)))],
}
HELD = {"uni_toast_tea": [("cup", 1)], "uni_eat_bowl": [("bowl", 0), ("sticks", 1)], "uni_snack": [("skewer", 1)]}
THINGS = {      # k line, w light, g grey; the second value is the pixel that lies in the hand
    "cup": (["kkkkkk.", "kwwwwkk", "kwggwkk", ".kwwk..", "..kk..."], (2, 3)),
    "bowl": (["kkkkkkkkk", "kwgggggwk", "kwwwwwwwk", ".kwwwwwk.", "..kkkkk.."], (4, 3)),
    "sticks": (["..k", ".k.", "k.."], (0, 2)),
    "skewer": ([".kkk.", "kwwwk", ".kkk.", "kwwwk", ".kkk.", "..k..", "..k.."], (2, 6)),
}
TONE = dict(k=bml.COL_OUTLINE, w=(238, 240, 244, 255), g=bml.COL_MID)


def joint(a, b, l1, l2, pole):
    """the knee or elbow between a and b; it goes out towards pole. A point out of reach is brought into reach"""
    a, b, pole = (np.array(q, float) for q in (a, b, pole))
    d = b - a
    n = np.linalg.norm(d) + 1e-9
    k = min(1.0, (l1 + l2) * 0.996 / n)
    b, n, u = a + d * k, n * k, d / n
    c = np.clip((l1 * l1 + n * n - l2 * l2) / (2 * l1 * n), -1, 1)
    e = pole - u * (pole @ u)
    e /= np.linalg.norm(e) + 1e-9
    return a + l1 * (u * c + e * math.sqrt(1 - c * c)), b


def figure(pose, yaw_deg, dir_num, held=()):
    c, yaw = CFG, math.radians(yaw_deg)
    hip, lean, swell = pose["hip"], pose["lean"], pose.get("swell", 0.0)
    dy = hip[1] - c["hip_y"]

    def up(x, y, k=1.0):
        return bml.rot_x_local(x + hip[0], y + dy, hip[2], hip[0], hip[1], hip[2], lean * k)

    cv = bml.PixelZCanvas(CELL, c["foot_y"], PITCH)
    cv.draw_ellipsoid(up(0, c["chest_y"]), c["chest_rx"] + swell, c["chest_ry"], c["chest_rz"] + swell, yaw, bml.PID_CHEST, bml.COL_RIGHT)
    cv.draw_ellipsoid(up(0, c["waist_y"]), c["waist_rx"], c["waist_ry"], c["waist_rz"], yaw, bml.PID_WAIST, bml.COL_MID, z_bias=0.06)
    # the head leans about the neck by its own share, so that it stays on the shoulders
    neck, r = up(0, 41.0), math.radians(lean * pose["nod"])
    rise = c["head_y"] - 41.0
    head = (neck[0], neck[1] + rise * math.cos(r), neck[2] + rise * math.sin(r))
    cv.draw_ellipsoid(head, c["head_rx"], c["head_ry"], c["head_rz"], yaw, bml.PID_HEAD, bml.COL_MID, z_bias=0.45)
    spots = []
    for i, side in enumerate((1, -1)):
        leg, arm = (bml.PID_L_LEG, bml.PID_L_ARM) if i == 0 else (bml.PID_R_LEG, bml.PID_R_ARM)
        col = bml.COL_LEFT if i == 0 else bml.COL_RIGHT
        h = (hip[0] + side * c["hip_x"], hip[1], hip[2])
        knee, foot = joint(h, pose["feet"][i], THIGH, pose.get("shin", SHIN), pose.get("pole", (side * 0.12, 0.2, 1.0)))
        cv.draw_capsule(h, knee, c["leg_ra"], c["leg_rb"], yaw, leg, col)
        cv.draw_capsule(knee, foot, c["leg_rb"], c["ankle_r"], yaw, leg, col)
        toe = (foot[0], foot[1] + c["toe_len"], foot[2] + 0.6) if lean < -60 else (foot[0], max(c["ankle_y0"] - 0.35, foot[1] - 0.35), foot[2] + c["toe_len"])
        cv.draw_capsule(foot, toe, c["foot_r"], c["foot_r"] * 0.88, yaw, leg, col)
        sh, ex = up(side * c["sh_x"], c["sh_y"]), pose.get("elbow", (0.7, -0.6, -0.5))
        hand_to = pose["hands"][i]
        elbow, hand = joint(sh, (hand_to[0], hand_to[1] + swell, hand_to[2]), c["upper_arm"], c["fore_arm"], (side * ex[0], ex[1], ex[2]))
        cv.draw_capsule(sh, elbow, c["arm_ra"], c["arm_rb"], yaw, arm, col, z_bias=0.18)
        cv.draw_capsule(elbow, hand, c["arm_rb"], c["hand_r"], yaw, arm, col, z_bias=0.22)
        x, y, _ = cv.project(*bml.local_to_world(*hand, yaw))
        x, y = int(math.floor(x)), int(math.floor(y))
        spots.append((x, y, cv.pbuf[y, x] == arm if 0 <= x < CELL and 0 <= y < CELL else False, arm))
    seen = [cv.pbuf[y, x] == arm for x, y, _, arm in spots]
    cfg = dict(c)
    if pose.get("closed"):
        cfg["eye_h"], cfg["eye_w"] = 1, 2
        cfg["eye_rel"] = {1: [(x, y) for x, y in pose["eyes"]] if "eyes" in pose else [(0, 3), (4, 2)]}
    im = cv.finalize_pixel_art(dir_num, head, yaw, cfg)
    for name, i in held:
        rows, (gx, gy) = THINGS[name]
        t = Image.new("RGBA", (len(rows[0]), len(rows)))
        for y, line in enumerate(rows):
            for x, q in enumerate(line):
                if q != ".":
                    t.putpixel((x, y), TONE[q])
        at = (spots[i][0] - gx, spots[i][1] - gy)
        if seen[i]:
            im.alpha_composite(t, at)
        else:      # the body hides the hand, so it hides the thing too
            under = Image.new("RGBA", im.size)
            under.alpha_composite(t, at)
            under.alpha_composite(im)
            im = under
    return im


def card(frames):
    """four cells on the 160x90 grid that extract_nb3_strip.py expects, 16 real pixels for each virtual one"""
    gw, gh = CFG["nb3_grid"]
    foot = int(round(CFG["foot_y"]))
    o = Image.new("RGBA", (gw, gh), (255, 0, 255, 255))
    for k, f in enumerate(frames):
        o.paste(f, (CFG["nb3_centers"][k] - CELL // 2, CFG["nb3_base_y"] - foot), f)
    return o.convert("RGB").resize((gw * 16, gh * 16), Image.NEAREST)


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(bml.MAN_ROOT, "actions")
    if out.startswith("-"):
        raise SystemExit(__doc__)
    catalog = os.path.join(bml.MAN_ROOT, "actions", "ACTIONS_CATALOG.json")
    with open(catalog, encoding="utf-8") as f:
        cat = json.load(f)
    os.makedirs(os.path.join(out, "cards"), exist_ok=True)
    for a in cat["actions"]:
        n = a["id"]
        views = {"SE": (1, 45.0), "NE": (3, 135.0)} if a["dirs"] == 4 else {"SE": (1, 45.0)}
        sheet = Image.new("RGBA", (CELL * 4, CELL * a["dirs"]))
        for v, (d, (num, yaw)) in enumerate(views.items()):
            fr = [figure(p, yaw, num, HELD.get(n, ())) for p in ACTIONS[n]]
            for k, f in enumerate(fr):
                sheet.paste(f, (k * CELL, 2 * v * CELL))
                sheet.paste(f.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (k * CELL, (2 * v + 1) * CELL))
            card(fr).save(os.path.join(out, "cards", "ref2_%s%s.png" % (n, "" if d == "SE" else "_NE")), optimize=True)
        sheet.save(os.path.join(out, n + "_skeleton.png"), optimize=True)
    print("%d actions -> %s" % (len(cat["actions"]), out))


if __name__ == "__main__":
    main()
