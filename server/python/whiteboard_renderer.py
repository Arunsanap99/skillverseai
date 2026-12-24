import argparse
from concurrent.futures import ProcessPoolExecutor
import gc
import json
import math
import os
import re
import subprocess
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WIDTH = 1280
HEIGHT = 720

# Classroom Blackboard Palette
BOARD_BG = (20, 44, 36)          # #142C24 deep classroom blackboard green
BOARD_INNER = (24, 51, 42)       # #18332A subtle center
BOARD_FRAME = (72, 52, 36)       # #483424 wooden chalk tray frame
BOARD_GRID = (31, 64, 53)        # subtle chalk ruling
CHALK_WHITE = (244, 247, 245)    # #F4F7F5 primary chalk
CHALK_MUTED = (182, 204, 194)    # #B6CCC2 secondary chalk
CHALK_YELLOW = (253, 230, 138)   # #FDE68A highlight chalk
CHALK_CYAN = (165, 243, 252)     # #A5F3FC diagram accent
CHALK_LAVENDER = (196, 181, 253) # #C4B5FD SkillVerse violet chalk
CHALK_CORAL = (253, 164, 175)    # #FDA4AF warning/trick chalk
CHALK_GREEN = (134, 239, 172)    # #86EFAC success/output chalk
VIOLET_ACCENT = (109, 74, 255)   # #6D4AFF SkillVerse brand violet


def normalize_text(raw) -> str:
    s = str(raw or "")
    replacements = {
        "\u2010": "-", "\u2011": "-", "\u2012": "-", "\u2013": "-", "\u2014": "-", "\u2015": "-", "\u2212": "-",
        "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"',
        "\u00a0": " ", "\u202f": " ", "\u2009": " ", "\u2026": "...", "\u200b": "",
        "\u2192": "->", "\u2190": "<-",
    }
    for k, v in replacements.items():
        s = s.replace(k, v)
    return s


def normalize_obj(val):
    if isinstance(val, str):
        return normalize_text(val)
    if isinstance(val, list):
        return [normalize_obj(x) for x in val]
    if isinstance(val, dict):
        return {k: normalize_obj(v) for k, v in val.items()}
    return val


def load_font(size: int, bold: bool = False):
    weight = "Bold" if bold else "Regular"
    if os.name == "nt":
        candidates = (
            [("C:/Windows/Fonts/Nirmala.ttc", 1), ("C:/Windows/Fonts/NirmalaB.ttf", 0), ("C:/Windows/Fonts/arialbd.ttf", 0)]
            if bold
            else [("C:/Windows/Fonts/Nirmala.ttc", 0), ("C:/Windows/Fonts/arial.ttf", 0), ("C:/Windows/Fonts/segoeui.ttf", 0)]
        )
    else:
        # On Linux prefer Latin-complete fonts for default UI/code/math text.
        # Devanagari glyphs are rendered via load_devanagari_font() + mixed-script helper.
        candidates = [
            (f"/usr/share/fonts/truetype/noto/NotoSans-{weight}.ttf", 0),
            (f"/usr/share/fonts/truetype/dejavu/DejaVuSans" + ("-Bold" if bold else "") + ".ttf", 0),
            (f"/usr/share/fonts/truetype/liberation/LiberationSans-{weight}.ttf", 0),
        ]
    for fp, idx in candidates:
        if os.path.exists(fp):
            try:
                return ImageFont.truetype(fp, size, index=idx)
            except Exception:
                pass
    return ImageFont.load_default()


def load_devanagari_font(size: int, bold: bool = False):
    weight = "Bold" if bold else "Regular"
    candidates = [
        (f"/usr/share/fonts/truetype/noto/NotoSansDevanagari-{weight}.ttf", 0),
        (f"/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf", 0),
    ]
    if os.name == "nt":
        candidates.extend(
            [("C:/Windows/Fonts/Nirmala.ttc", 1), ("C:/Windows/Fonts/NirmalaB.ttf", 0)]
            if bold
            else [("C:/Windows/Fonts/Nirmala.ttc", 0)]
        )
    for fp, idx in candidates:
        if os.path.exists(fp):
            try:
                return ImageFont.truetype(fp, size, index=idx)
            except Exception:
                pass
    return load_font(size, bold=bold)


def load_handwriting_font(size: int, bold: bool = False):
    candidates = (
        [("C:/Windows/Fonts/segoeprb.ttf", 0), ("C:/Windows/Fonts/segoescb.ttf", 0), ("C:/Windows/Fonts/Inkfree.ttf", 0), ("C:/Windows/Fonts/Nirmala.ttc", 1)]
        if bold
        else [("C:/Windows/Fonts/Inkfree.ttf", 0), ("C:/Windows/Fonts/segoepr.ttf", 0), ("C:/Windows/Fonts/Nirmala.ttc", 0)]
    )
    for fp, idx in candidates:
        if os.path.exists(fp):
            try:
                return ImageFont.truetype(fp, size, index=idx)
            except Exception:
                pass
    return load_font(size, bold=bold)


def load_mono_font(size: int):
    for fp in ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", "C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/cour.ttf", "C:/Windows/Fonts/lucon.ttf"]:
        if os.path.exists(fp):
            try:
                return ImageFont.truetype(fp, size)
            except Exception:
                pass
    return load_font(size, bold=False)


FONT_TITLE = load_font(34, bold=True)
FONT_SUB = load_font(22, bold=True)
FONT_BODY = load_font(21, bold=False)
FONT_SMALL = load_font(17, bold=False)
FONT_XS = load_font(14, bold=False)
FONT_CODE = load_mono_font(18)

FONT_CHALK_TITLE = load_handwriting_font(32, bold=True)
FONT_CHALK_SUB = load_handwriting_font(23, bold=True)
FONT_CHALK_BODY = load_handwriting_font(21, bold=False)
FONT_LESSON = load_font(28)
FONT_LESSON_TITLE = load_font(38, bold=True)

_DEV_FONT_CACHE = {}


def _get_dev_font(size: int, bold: bool):
    key = (int(size), bool(bold))
    if key not in _DEV_FONT_CACHE:
        _DEV_FONT_CACHE[key] = load_devanagari_font(int(size), bold=bool(bold))
    return _DEV_FONT_CACHE[key]


def _is_dev_char(ch: str) -> bool:
    o = ord(ch)
    return 0x0900 <= o <= 0x097F or o in (0x200C, 0x200D)


def _split_script_runs(text: str):
    """Split text into consecutive (is_devanagari, substring) runs for crisp mixed Hindi+English rendering."""
    runs = []
    if not text:
        return runs
    cur_dev = _is_dev_char(text[0])
    buf = [text[0]]
    for ch in text[1:]:
        d = _is_dev_char(ch)
        if d == cur_dev:
            buf.append(ch)
        else:
            runs.append((cur_dev, "".join(buf)))
            cur_dev = d
            buf = [ch]
    runs.append((cur_dev, "".join(buf)))
    return runs


# Patch Pillow ImageDraw.text on non-Windows so mixed Hindi + English never produces tofu boxes
if os.name != "nt" and not getattr(ImageDraw.ImageDraw, "_sv_mixed_script_patched", False):
    _orig_draw_text = ImageDraw.ImageDraw.text

    def _smart_draw_text(self, xy, text, fill=None, font=None, anchor=None, spacing=4, align="left", direction=None, features=None, language=None, stroke_width=0, stroke_fill=None, embedded_color=False, *args, **kwargs):
        s = str(text if text is not None else "")
        if not s or font is None or not any(_is_dev_char(c) for c in s):
            return _orig_draw_text(self, xy, s, fill=fill, font=font, anchor=anchor, spacing=spacing, align=align, direction=direction, features=features, language=language, stroke_width=stroke_width, stroke_fill=stroke_fill, embedded_color=embedded_color, *args, **kwargs)
        size = int(getattr(font, "size", 21) or 21)
        is_bold = font in (FONT_TITLE, FONT_SUB, FONT_CHALK_TITLE, FONT_CHALK_SUB, FONT_LESSON_TITLE)
        dev_font = _get_dev_font(size, is_bold)
        runs = _split_script_runs(s)
        total_w = sum((dev_font if is_d else font).getlength(seg) for is_d, seg in runs)
        x, y = float(xy[0]), float(xy[1])
        if anchor and anchor.startswith("r"):
            x -= total_w
        elif anchor and anchor.startswith("m"):
            x -= total_w / 2.0
        for is_d, seg in runs:
            use_f = dev_font if is_d else font
            _orig_draw_text(self, (x, y), seg, fill=fill, font=use_f, stroke_width=stroke_width, stroke_fill=stroke_fill, embedded_color=embedded_color)
            x += use_f.getlength(seg)

    ImageDraw.ImageDraw.text = _smart_draw_text
    ImageDraw.ImageDraw._sv_mixed_script_patched = True


def chalk_font(text: str, hw_font, ui_font):
    """Use handwriting font for plain Latin on Windows; fall back cleanly for Devanagari/math symbols."""
    for c in str(text or ""):
        o = ord(c)
        if (0x0900 <= o <= 0x097F) or (0x0370 <= o <= 0x03FF) or (0x2070 <= o <= 0x209F) or (0x2200 <= o <= 0x22FF) or o in (0x00B1, 0x00D7, 0x00F7, 0x00B2, 0x00B3):
            return ui_font
    return hw_font


def draw_chalk_tip(draw: ImageDraw.ImageDraw, x: int, y: int):
    x = max(24, min(WIDTH - 24, x))
    y = max(90, min(HEIGHT - 24, y))
    draw.ellipse([(x - 5, y - 5), (x + 5, y + 5)], fill=CHALK_YELLOW)


def draw_arrow(draw: ImageDraw.ImageDraw, x1: int, y1: int, x2: int, y2: int, color=CHALK_YELLOW, width: int = 3):
    draw.line([(x1, y1), (x2, y2)], fill=color, width=width)
    ang = math.atan2(y2 - y1, x2 - x1)
    head_len = 11
    a1 = ang + math.pi * 0.82
    a2 = ang - math.pi * 0.82
    p1 = (int(x2 + head_len * math.cos(a1)), int(y2 + head_len * math.sin(a1)))
    p2 = (int(x2 + head_len * math.cos(a2)), int(y2 + head_len * math.sin(a2)))
    draw.polygon([(x2, y2), p1, p2], fill=color)


def draw_chalk_underline(draw: ImageDraw.ImageDraw, x1: int, y: int, x2: int, progress: float, color=CHALK_YELLOW, width: int = 3):
    span = max(1, int((x2 - x1) * min(1.0, max(0.0, progress))))
    if span <= 4:
        return
    pts = []
    for dx in range(0, span + 1, 12):
        wy = y + int(round(math.sin((x1 + dx) * 0.14) * 2.0))
        pts.append((x1 + dx, wy))
    if len(pts) >= 2:
        draw.line(pts, fill=color, width=width)


def fit_label(text, font, width):
    if font.getlength(text) <= width:
        return text
    while text and font.getlength(text + "...") > width:
        text = text[:-1]
    return text.rstrip() + "..."


def draw_board_base(lesson_title: str, scene_idx: int, total_scenes: int, heading: str, scene_type: str, chapter: str = ""):
    img = Image.new("RGB", (WIDTH, HEIGHT), BOARD_BG)
    draw = ImageDraw.Draw(img)

    # Full-height classroom wooden frame (no burned-in caption bar)
    draw.rectangle([(0, 0), (WIDTH - 1, HEIGHT - 7)], outline=BOARD_FRAME, width=10)
    draw.rectangle([(12, 12), (WIDTH - 13, HEIGHT - 18)], fill=BOARD_INNER, outline=BOARD_GRID, width=1)

    # Subtle chalk guidelines
    for y in range(112, HEIGHT - 32, 58):
        draw.line([(28, y), (WIDTH - 28, y)], fill=BOARD_GRID, width=1)

    # Chalkboard top header
    top_label = f"{lesson_title[:48]}" + (f"  •  {chapter[:24]}" if chapter else "")
    draw.text((34, 20), fit_label(top_label, FONT_SMALL, WIDTH - 200), fill=CHALK_MUTED, font=FONT_SMALL)
    draw.text((34, 44), fit_label(heading[:120], FONT_SUB, WIDTH - 200), fill=CHALK_YELLOW, font=FONT_SUB)
    draw.line([(34, 80), (WIDTH - 34, 80)], fill=CHALK_MUTED, width=1)

    draw.text((WIDTH - 34, 42), f"{scene_idx + 1} / {total_scenes}", anchor="rt", fill=CHALK_MUTED, font=FONT_SMALL)
    return img, draw


def detect_nvenc_support(ffmpeg_exe: str) -> bool:
    try:
        res = subprocess.run(
            [
                ffmpeg_exe, "-y", "-f", "lavfi", "-i", "color=c=black:s=256x144:r=24:d=0.1",
                "-c:v", "h264_nvenc", "-preset", "p4", "-f", "null", "-",
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=8,
        )
        return res.returncode == 0
    except Exception:
        return False


def draw_scene_visual(draw: ImageDraw.ImageDraw, scene: dict, progress: float):
    stype = scene.get("sceneType", "bullet_points")
    vd = scene.get("visualData") or {}

    if stype in ("lesson_intro", "lesson_recap", "avatar_intro", "avatar_recap"):
        main_txt = str(vd.get("mainText") or scene.get("heading") or "")
        bullets = vd.get("bullets") or [ln for ln in textwrap.wrap(scene.get("narration", ""), width=64)[:4]]
        draw.rounded_rectangle([(56, 106), (WIDTH - 56, 668)], radius=20, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
        is_intro = stype in ("lesson_intro", "avatar_intro")
        tag = "TODAY'S LESSON ROADMAP" if is_intro else "KEY TAKEAWAYS & RECAP"
        draw.rounded_rectangle([(88, 130), (366, 162)], radius=8, fill=(32, 70, 57), outline=CHALK_CYAN, width=1)
        draw.text((104, 137), tag, fill=CHALK_CYAN, font=FONT_SMALL)

        y = 184
        for ln in textwrap.wrap(main_txt, width=48)[:2]:
            draw.text((88, y), fit_label(ln, FONT_LESSON_TITLE, 1090), fill=CHALK_YELLOW, font=FONT_LESSON_TITLE)
            y += 50
        draw.line([(88, y + 8), (WIDTH - 88, y + 8)], fill=BOARD_GRID, width=2)
        y += 40
        # Keep line breaks stable while revealing each point.
        points = [textwrap.wrap(str(b), width=66)[:2] for b in bullets[:5]]
        line_count = sum(map(len, points))
        line_height = 36 if line_count <= 8 else 30
        gap = min(32, max(4, (650 - y - line_height * line_count) // max(1, len(points))))
        total_b = sum(len(str(b)) for b in bullets[:5]) or 1
        budget = max(1, int(total_b * min(1.0, progress * 1.45)))
        for idx_b, point in enumerate(points):
            if budget <= 0 or y > 625:
                break
            remaining = budget
            budget -= len(str(bullets[idx_b]))
            draw.ellipse([(88, y + 4), (116, y + 32)], fill=VIOLET_ACCENT, outline=CHALK_LAVENDER, width=1)
            draw.text((97, y + 7), str(idx_b + 1), fill=CHALK_WHITE, font=FONT_SMALL)
            for ln in point:
                if remaining <= 0:
                    break
                draw.text((136, y), fit_label(ln[:remaining], FONT_LESSON, 1040), fill=CHALK_WHITE, font=FONT_LESSON)
                remaining -= len(ln) + 1
                y += line_height
            y += gap
        return

    if stype in ("title_reveal", "highlight_annotation", "shortcut_trick"):
        accent = CHALK_CORAL if stype == "shortcut_trick" else CHALK_LAVENDER
        title = str(vd.get("mainText") or scene.get("heading") or "")
        bullets = [str(b) for b in (vd.get("bullets") or [])[:4]]
        sub = str(vd.get("subText") or "")[:320]
        chars = max(1, int(len(title) * min(1.0, progress * 5.5)))
        draw.rounded_rectangle([(64, 112), (WIDTH - 64, 660)], radius=20, fill=(17, 38, 31), outline=accent, width=3)
        wrapped_t = textwrap.wrap(title[:chars], width=40)[:3]
        y = 148
        last_x, last_y = 100, y
        for ln in wrapped_t:
            draw.text((100, y), ln, fill=CHALK_YELLOW, font=chalk_font(ln, FONT_CHALK_TITLE, FONT_TITLE))
            last_x = 100 + min(920, len(ln) * 19)
            last_y = y + 18
            y += 48
        if progress < 0.30:
            draw_chalk_tip(draw, last_x, last_y)
        draw.line([(100, y + 8), (WIDTH - 100, y + 8)], fill=BOARD_GRID, width=2)
        y += 28
        if sub and progress > 0.15:
            sub_chars = max(1, int(len(sub) * min(1.0, (progress - 0.15) * 2.2)))
            for ln in textwrap.wrap(sub[:sub_chars], width=70)[:4]:
                draw.text((100, y), ln, fill=CHALK_WHITE, font=chalk_font(ln, FONT_CHALK_BODY, FONT_BODY))
                y += 34
            y += 14
        if progress > 0.25:
            vis_b = max(1, int(len(bullets) * min(1.0, (progress - 0.25) * 2.0)))
            for idx_b, b in enumerate(bullets[:vis_b]):
                if y > 615:
                    break
                draw.ellipse([(100, y + 4), (126, y + 30)], fill=VIOLET_ACCENT, outline=CHALK_LAVENDER, width=1)
                draw.text((108, y + 6), str(idx_b + 1), fill=CHALK_WHITE, font=FONT_SMALL)
                for ln in textwrap.wrap(b, width=72)[:2]:
                    draw.text((140, y + 2), ln, fill=CHALK_CYAN, font=chalk_font(ln, FONT_CHALK_BODY, FONT_BODY))
                    y += 32
                y += 12
        return

    if stype == "code_walkthrough":
        code_lines = [str(l) for l in (vd.get("codeLines") or vd.get("steps") or ["int maxSum = arr[0];"])[:11]]
        variables = vd.get("variables") or []
        output_txt = str(vd.get("output") or vd.get("subText") or "")
        complexity_txt = str(vd.get("complexity") or "")

        # Left Code Editor Card
        draw.rounded_rectangle([(40, 102), (820, 672)], radius=16, fill=(13, 27, 23), outline=CHALK_CYAN, width=2)
        draw.text((64, 118), str(vd.get("mainText") or scene.get("heading") or "Live Code Walkthrough")[:48], fill=CHALK_YELLOW, font=FONT_SUB)
        draw.line([(40, 152), (820, 152)], fill=BOARD_GRID, width=1)

        vis_lines = max(1, int(len(code_lines) * min(1.0, progress * 1.55)))
        active_line = min(vis_lines - 1, int(len(code_lines) * min(0.99, progress)))
        y = 166
        for i in range(vis_lines):
            ln = code_lines[i][:62]
            if i == active_line:
                draw.rounded_rectangle([(52, y - 4), (806, y + 32)], radius=8, fill=(34, 62, 54), outline=CHALK_LAVENDER, width=1)
                draw.text((58, y + 3), "->", fill=CHALK_YELLOW, font=FONT_CODE)
            else:
                draw.text((60, y + 3), f"{i + 1:2d}", fill=CHALK_MUTED, font=FONT_XS)
            is_kw = bool(re.search(r"\b(def|class|public|static|void|int|for|while|if|else|return|const|let|var|import)\b", ln))
            is_cmt = ln.strip().startswith(("//", "#"))
            col = CHALK_MUTED if is_cmt else (CHALK_CYAN if is_kw else CHALK_WHITE)
            draw.text((96, y + 3), ln, fill=col, font=FONT_CODE)
            y += 42

        # Right Variable Watch + Output + Complexity Panel
        draw.rounded_rectangle([(840, 102), (WIDTH - 40, 672)], radius=16, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
        draw.text((862, 118), "Execution & Variables", fill=CHALK_LAVENDER, font=FONT_SUB)
        draw.line([(840, 152), (WIDTH - 40, 152)], fill=BOARD_GRID, width=1)

        vy = 168
        if variables:
            vis_v = max(1, int(len(variables) * min(1.0, progress * 1.6)))
            for v in variables[:vis_v][:6]:
                if isinstance(v, dict):
                    vname = str(v.get("name", "var"))[:14]
                    vval = str(v.get("value", ""))[:22]
                else:
                    vname, vval = "state", str(v)[:28]
                draw.rounded_rectangle([(858, vy), (WIDTH - 58, vy + 46)], radius=8, fill=(24, 52, 43), outline=BOARD_GRID, width=1)
                draw.text((870, vy + 12), f"{vname}:", fill=CHALK_YELLOW, font=FONT_SMALL)
                draw.text((985, vy + 12), vval, fill=CHALK_CYAN, font=FONT_SMALL)
                vy += 54
        else:
            draw.text((862, vy + 8), f"Active Line: {active_line + 1} / {len(code_lines)}", fill=CHALK_WHITE, font=FONT_SMALL)
            vy += 46

        if complexity_txt and progress > 0.45:
            draw.rounded_rectangle([(858, 496), (WIDTH - 58, 558)], radius=10, fill=(32, 48, 74), outline=CHALK_LAVENDER, width=1)
            cy_c = 506
            for cln in textwrap.wrap(complexity_txt, width=40)[:2]:
                draw.text((870, cy_c), cln, fill=CHALK_LAVENDER, font=FONT_XS)
                cy_c += 20

        if output_txt and progress > 0.55:
            draw.rounded_rectangle([(858, 574), (WIDTH - 58, 654)], radius=10, fill=(14, 30, 25), outline=CHALK_GREEN, width=2)
            draw.text((872, 584), "Output:", fill=CHALK_GREEN, font=FONT_XS)
            oy = 606
            for oln in textwrap.wrap(output_txt, width=32)[:2]:
                draw.text((872, oy), oln, fill=CHALK_WHITE, font=FONT_SMALL)
                oy += 22
        return

    if stype == "dry_run_trace":
        headers = vd.get("headers") or ["Step", "Input", "Variables", "Action", "Result"]
        rows = vd.get("rows") or [["1", "i=0", "curr=0", "init", "ok"]]
        cols = min(5, len(headers))
        x0, y0 = 48, 114
        col_w = (WIDTH - 96) // max(1, cols)
        draw.rounded_rectangle([(x0, y0), (x0 + col_w * cols, y0 + 52)], radius=8, fill=(32, 70, 57), outline=CHALK_CYAN, width=2)
        for c in range(cols):
            draw.text((x0 + c * col_w + 12, y0 + 15), str(headers[c])[:18], fill=CHALK_YELLOW, font=FONT_SMALL)
        vis_rows = max(1, int(len(rows) * min(1.0, progress * 1.45)))
        active_r = min(vis_rows - 1, int(len(rows) * min(0.99, progress)))
        for r in range(min(7, vis_rows)):
            ry = y0 + 56 + r * 66
            is_act = r == active_r
            fill_c = (38, 58, 68) if is_act else (17, 38, 31)
            out_c = CHALK_YELLOW if is_act else BOARD_GRID
            draw.rounded_rectangle([(x0, ry), (x0 + col_w * cols, ry + 60)], radius=6, fill=fill_c, outline=out_c, width=2 if is_act else 1)
            for c in range(cols):
                val = str(rows[r][c]) if c < len(rows[r]) else ""
                for li, ln in enumerate(textwrap.wrap(val, width=max(12, col_w // 11))[:2]):
                    draw.text((x0 + c * col_w + 12, ry + 10 + li * 22), ln, fill=CHALK_WHITE, font=FONT_XS)
        sub = str(vd.get("subText") or "")
        if sub and progress > 0.6:
            draw.rounded_rectangle([(48, 606), (WIDTH - 48, 662)], radius=12, fill=(24, 52, 43), outline=CHALK_GREEN, width=2)
            draw.text((68, 623), sub[:88], fill=CHALK_YELLOW, font=FONT_BODY)
        return

    if stype == "tree_graph":
        nodes = vd.get("nodes") or []
        edges = vd.get("edges") or []
        if not nodes:
            # Auto-generate clean BST layout from array if nodes omitted
            arr = vd.get("array") or [50, 30, 70, 20, 40, 60, 80]
            coords = [(0.5, 0.22), (0.28, 0.48), (0.72, 0.48), (0.16, 0.76), (0.38, 0.76), (0.62, 0.76), (0.84, 0.76)]
            nodes = [{"id": str(i + 1), "label": str(arr[i]), "x": coords[i][0], "y": coords[i][1]} for i in range(min(len(arr), len(coords)))]
            edges = [["1", "2"], ["1", "3"], ["2", "4"], ["2", "5"], ["3", "6"], ["3", "7"]][: max(0, len(nodes) - 1)]

        draw.rounded_rectangle([(56, 108), (WIDTH - 56, 666)], radius=20, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
        draw.text((88, 126), str(vd.get("mainText") or scene.get("heading") or "Tree & Graph Visualization")[:56], fill=CHALK_YELLOW, font=FONT_SUB)

        node_map = {}
        gx, gy, gw, gh = 90, 165, WIDTH - 180, 410
        for nd in nodes[:12]:
            nid = str(nd.get("id", ""))
            nx = gx + int(float(nd.get("x", 0.5)) * gw)
            ny = gy + int(float(nd.get("y", 0.5)) * gh)
            node_map[nid] = (nx, ny, str(nd.get("label", nid)))

        vis_edges = max(0, int(len(edges) * min(1.0, progress * 1.8)))
        for ed in edges[:vis_edges]:
            if isinstance(ed, (list, tuple)) and len(ed) >= 2:
                u, v = str(ed[0]), str(ed[1])
                if u in node_map and v in node_map:
                    draw.line([(node_map[u][0], node_map[u][1]), (node_map[v][0], node_map[v][1])], fill=CHALK_CYAN, width=3)

        vis_nodes = max(1, int(len(nodes) * min(1.0, progress * 1.6)))
        active_idx = min(vis_nodes - 1, int(len(nodes) * min(0.99, progress)))
        for idx_n, nd in enumerate(nodes[:vis_nodes]):
            nid = str(nd.get("id", ""))
            nx, ny, lbl = node_map[nid]
            is_act = idx_n == active_idx
            fill_c = VIOLET_ACCENT if is_act else (24, 52, 43)
            out_c = CHALK_YELLOW if is_act else CHALK_CYAN
            r = 34
            draw.ellipse([(nx - r, ny - r), (nx + r, ny + r)], fill=fill_c, outline=out_c, width=3)
            draw.text((nx, ny), lbl[:8], fill=CHALK_WHITE, font=FONT_XS if len(lbl) > 4 else FONT_BODY, anchor="mm")

        sub = str(vd.get("subText") or "")
        if sub and progress > 0.45:
            draw.text((88, 616), sub[:88], fill=CHALK_CYAN, font=FONT_BODY)
        return

    if stype == "gantt_chart":
        items = [it for it in (vd.get("bars") or vd.get("items") or []) if isinstance(it, dict) and str(it.get("label") or "").strip()][:9]
        if not items:
            draw.rounded_rectangle([(90, 180), (WIDTH - 90, 440)], radius=18, fill=(17, 38, 31), outline=CHALK_CORAL, width=2)
            draw.text((130, 280), "No verified Gantt timeline data provided for this scene.", fill=CHALK_YELLOW, font=FONT_SUB)
            return
        max_end = max([float(it.get("end", 1)) for it in items] + [1.0])
        chart_x, chart_w = 90, WIDTH - 180
        draw.text((90, 108), "Chalkboard Gantt Chart & Execution Timeline", fill=CHALK_CYAN, font=chalk_font("Chalkboard", FONT_CHALK_SUB, FONT_SUB))

        sorted_items = sorted(items, key=lambda x: (float(x.get("start", 0)), float(x.get("end", 0))))
        is_contiguous = len(sorted_items) <= 6 and all(
            float(sorted_items[i].get("start", 0)) >= float(sorted_items[i - 1].get("end", 0)) - 0.01
            for i in range(1, len(sorted_items))
        )
        visible_count = max(1, int(len(items) * min(1.0, progress * 1.6)))
        palette = [(32, 70, 57), (38, 52, 92), (58, 48, 86), (28, 66, 74)]
        outlines = [CHALK_YELLOW, CHALK_CYAN, CHALK_LAVENDER, CHALK_CORAL]

        if is_contiguous:
            bar_y, bar_h = 178, 92
            draw.rounded_rectangle([(chart_x, bar_y), (chart_x + chart_w, bar_y + bar_h)], radius=12, fill=(17, 38, 31), outline=BOARD_GRID, width=2)
            for idx, it in enumerate(sorted_items[:visible_count]):
                s, e = float(it.get("start", 0)), float(it.get("end", 2))
                x1 = chart_x + int((s / max_end) * chart_w)
                x2 = chart_x + int((e / max_end) * chart_w)
                draw.rounded_rectangle([(x1, bar_y), (max(x1 + 54, x2), bar_y + bar_h)], radius=10, fill=palette[idx % len(palette)], outline=outlines[idx % len(outlines)], width=3)
                lbl = str(it.get("label", f"P{idx+1}"))
                draw.text((x1 + 14, bar_y + 18), lbl[:14], fill=CHALK_YELLOW, font=chalk_font(lbl, FONT_CHALK_SUB, FONT_SUB))
                draw.text((x1 + 14, bar_y + 54), f"{s:g} -> {e:g}", fill=CHALK_WHITE, font=FONT_SMALL)
                draw.line([(x1, bar_y + bar_h), (x1, bar_y + bar_h + 12)], fill=CHALK_MUTED, width=2)
                draw.text((x1 - 6, bar_y + bar_h + 16), f"{s:g}", fill=CHALK_YELLOW, font=FONT_SMALL)
                if idx == visible_count - 1:
                    draw.line([(x2, bar_y + bar_h), (x2, bar_y + bar_h + 12)], fill=CHALK_MUTED, width=2)
                    draw.text((x2 - 8, bar_y + bar_h + 16), f"{e:g}", fill=CHALK_YELLOW, font=FONT_SMALL)

            draw.rounded_rectangle([(90, 342), (WIDTH - 90, 620)], radius=18, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
            draw.text((120, 368), "Key Scheduling Formulas & Timeline Summary", fill=CHALK_CYAN, font=chalk_font("Key", FONT_CHALK_SUB, FONT_SUB))
            draw.text((120, 422), "1. Turnaround Time (TAT) = Completion Time (CT) - Arrival Time (AT)", fill=CHALK_WHITE, font=chalk_font("1.", FONT_CHALK_BODY, FONT_BODY))
            draw.text((120, 470), "2. Waiting Time (WT) = Turnaround Time (TAT) - Burst Time (BT)", fill=CHALK_WHITE, font=chalk_font("2.", FONT_CHALK_BODY, FONT_BODY))
            summary_line = str(vd.get("summaryText") or "").strip() or f"Total CPU Span: 0 to {max_end:g} units  |  Active Segments: {len(sorted_items)}"
            draw.text((120, 526), summary_line[:74], fill=CHALK_YELLOW, font=FONT_BODY)
        else:
            bar_y = 156
            avail_h = (HEIGHT - 60) - bar_y
            step_y = min(68, max(38, avail_h // max(1, len(items))))
            bar_h = min(46, max(28, step_y - 12))
            for idx, it in enumerate(items[:visible_count]):
                s, e = float(it.get("start", idx * 2)), float(it.get("end", idx * 2 + 2))
                x1 = chart_x + int((s / max_end) * chart_w)
                x2 = chart_x + int((e / max_end) * chart_w)
                y1 = bar_y + idx * step_y
                draw.rounded_rectangle([(x1, y1), (max(x1 + 64, x2), y1 + bar_h)], radius=8, fill=palette[idx % len(palette)], outline=outlines[idx % len(outlines)], width=2)
                draw.text((x1 + 12, y1 + max(4, (bar_h - 20) // 2)), f"{it.get('label', f'Step {idx+1}')} ({s:g}-{e:g})", fill=CHALK_WHITE, font=FONT_SMALL)
        return

    if stype in ("flowchart", "process_diagram", "algorithm"):
        steps = [str(s) for s in (vd.get("steps") or vd.get("bullets") or ["Input", "Process", "Output"])[:5]]
        visible = max(1, int(len(steps) * min(1.0, progress * 1.45)))
        box_w = min(215, (WIDTH - 140) // max(1, len(steps)) - 24)
        start_x, y = 70, 260
        for i in range(visible):
            x = start_x + i * (box_w + 28)
            is_act = i == visible - 1
            draw.rounded_rectangle([(x, y), (x + box_w, y + 165)], radius=14, fill=(17, 38, 31), outline=CHALK_YELLOW if is_act else CHALK_CYAN, width=3)
            draw.text((x + 14, y + 14), f"Stage {i+1}", fill=CHALK_YELLOW, font=FONT_SMALL)
            ly = y + 48
            for ln in textwrap.wrap(steps[i], width=18)[:4]:
                draw.text((x + 14, ly), ln, fill=CHALK_WHITE, font=FONT_SMALL)
                ly += 24
            if i < visible - 1:
                draw_arrow(draw, x + box_w + 3, y + 82, x + box_w + 25, y + 82, CHALK_YELLOW, 3)
        sub = str(vd.get("subText") or "")
        if sub and progress > 0.55:
            draw.rounded_rectangle([(70, 495), (WIDTH - 70, 575)], radius=14, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
            draw.text((96, 522), sub[:84], fill=CHALK_CYAN, font=FONT_BODY)
        return

    if stype == "timeline":
        events = vd.get("events") or []
        if not events:
            steps = [str(s) for s in (vd.get("steps") or vd.get("bullets") or ["Phase 1", "Phase 2", "Phase 3"])[:5]]
            events = [{"year": f"Stage {i+1}", "title": s, "detail": ""} for i, s in enumerate(steps)]
        events = events[:5]
        n = len(events)
        vis = max(1, int(n * min(1.0, progress * 1.5)))
        line_y = 380
        draw.line([(80, line_y), (WIDTH - 80, line_y)], fill=CHALK_CYAN, width=4)
        step_x = (WIDTH - 220) // max(1, n - 1) if n > 1 else 0
        for i in range(vis):
            cx = 110 + i * step_x if n > 1 else WIDTH // 2
            ev = events[i]
            yr = str(ev.get("year") or f"#{i+1}")[:14]
            title = str(ev.get("title") or "")[:36]
            detail = str(ev.get("detail") or "")[:64]
            draw.ellipse([(cx - 12, line_y - 12), (cx + 12, line_y + 12)], fill=VIOLET_ACCENT, outline=CHALK_YELLOW, width=3)
            card_half = min(105, max(78, (WIDTH - 140) // max(1, n) // 2 - 6))
            card_y = 148 if i % 2 == 0 else 430
            draw.rounded_rectangle([(cx - card_half, card_y), (cx + card_half, card_y + 185)], radius=14, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
            draw.text((cx - card_half + 12, card_y + 14), yr, fill=CHALK_YELLOW, font=FONT_SUB)
            ty = card_y + 50
            for ln in textwrap.wrap(title, width=max(14, card_half // 5))[:2]:
                draw.text((cx - card_half + 12, ty), ln, fill=CHALK_WHITE, font=FONT_SMALL)
                ty += 24
            for ln in textwrap.wrap(detail, width=max(16, card_half // 5))[:3]:
                draw.text((cx - card_half + 12, ty + 4), ln, fill=CHALK_MUTED, font=FONT_XS)
                ty += 20
        return

    if stype in ("table", "comparison"):
        headers = vd.get("headers") or ["Aspect", "Approach A", "Approach B"]
        rows = vd.get("rows") or [["Rule", "Basic", "Optimized"]]
        cols = min(5, len(headers))
        col_w = (WIDTH - 120) // max(1, cols)
        x0, y0 = 60, 128
        draw.rounded_rectangle([(x0, y0), (x0 + col_w * cols, y0 + 54)], radius=8, fill=(32, 70, 57), outline=CHALK_CYAN, width=2)
        for c in range(cols):
            draw.text((x0 + c * col_w + 14, y0 + 14), str(headers[c])[:22], fill=CHALK_YELLOW, font=FONT_SMALL)
        vis_rows = max(1, int(len(rows) * min(1.0, progress * 1.45)))
        for r in range(min(6, vis_rows)):
            ry = y0 + 58 + r * 72
            draw.rounded_rectangle([(x0, ry), (x0 + col_w * cols, ry + 66)], radius=6, fill=(17, 38, 31), outline=BOARD_GRID, width=2)
            for c in range(cols):
                val = str(rows[r][c]) if c < len(rows[r]) else ""
                for li, ln in enumerate(textwrap.wrap(val, width=max(14, col_w // 11))[:2]):
                    draw.text((x0 + c * col_w + 14, ry + 12 + li * 24), ln, fill=CHALK_WHITE, font=FONT_SMALL)
        return

    if stype == "math_equation":
        eq = str(vd.get("equation") or scene.get("heading") or "f'(x) = lim (f(x+h) - f(x)) / h")
        steps = vd.get("steps") or vd.get("bullets") or []
        draw.rounded_rectangle([(72, 114), (WIDTH - 72, 248)], radius=18, fill=(17, 38, 31), outline=CHALK_YELLOW, width=3)
        eq_chars = max(1, int(len(eq) * min(1.0, progress * 4.5)))
        draw.text((108, 152), eq[:eq_chars][:48], fill=CHALK_YELLOW, font=FONT_TITLE)
        draw_chalk_underline(draw, 108, 206, min(WIDTH - 108, 108 + len(eq[:48]) * 19), progress * 2.0, CHALK_CYAN, 2)
        vis = max(0, int(len(steps) * min(1.0, max(0.0, (progress - 0.12) * 1.45))))
        y = 276
        for idx_s, s in enumerate(steps[:max(1, vis)][:5]):
            if y > 620:
                break
            draw.rounded_rectangle([(72, y), (WIDTH - 72, y + 60)], radius=12, fill=(16, 36, 30), outline=CHALK_LAVENDER if idx_s == vis - 1 else BOARD_GRID, width=2 if idx_s == vis - 1 else 1)
            draw.text((100, y + 17), f"Step {idx_s + 1}: {str(s)[:80]}", fill=CHALK_WHITE, font=chalk_font(str(s), FONT_CHALK_BODY, FONT_BODY))
            y += 74
        return

    if stype == "dsa_array":
        arr = (vd.get("array") or [10, 20, 30, 40, 50])[:10]
        pointers = vd.get("pointers") or []
        hi_idx = vd.get("highlightIndex")
        eliminated = set(int(x) for x in (vd.get("eliminatedIndices") or []) if str(x).lstrip("-").isdigit())
        comp_text = str(vd.get("comparisonText") or "")
        n = len(arr)
        box_w = min(104, max(68, (WIDTH - 220) // max(1, n)))
        start_x = (WIDTH - n * box_w) // 2
        box_y = 224
        draw.rounded_rectangle([(56, 110), (WIDTH - 56, 660)], radius=20, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
        title_txt = str(vd.get("mainText") or scene.get("heading") or "Array Memory & Pointers")
        draw.text((92, 136), title_txt[:58], fill=CHALK_YELLOW, font=chalk_font(title_txt, FONT_CHALK_TITLE, FONT_TITLE))
        vis_cells = max(1, int(n * min(1.0, progress * 2.2)))
        for i in range(vis_cells):
            x1 = start_x + i * box_w
            is_hi = hi_idx == i and progress > 0.35
            is_elim = i in eliminated and progress > 0.55
            outline_col = CHALK_CORAL if is_elim else (CHALK_YELLOW if is_hi else CHALK_CYAN)
            fill_col = (20, 28, 25) if is_elim else ((44, 62, 48) if is_hi else (15, 34, 28))
            val_col = CHALK_MUTED if is_elim else CHALK_WHITE
            draw.rectangle([(x1, box_y), (x1 + box_w - 6, box_y + 82)], fill=fill_col, outline=outline_col, width=3 if is_hi else 2)
            value = str(arr[i])[:6]
            font = FONT_LESSON if FONT_LESSON.getlength(value) < box_w - 12 else FONT_BODY
            draw.text((x1 + box_w // 2 - 3, box_y + 41), value, fill=val_col, font=font, anchor="mm")
            if is_elim:
                draw.line([(x1 + 6, box_y + 6), (x1 + box_w - 12, box_y + 76)], fill=CHALK_CORAL, width=2)
            draw.text((x1 + box_w // 2 - 6, box_y + 92), str(i), fill=CHALK_MUTED, font=FONT_SMALL)
        if progress > 0.35:
            for p_idx, ptr in enumerate(pointers[:4]):
                idx_p = int(ptr.get("index", 0) or 0)
                if 0 <= idx_p < n:
                    px = start_x + idx_p * box_w + box_w // 2 - 3
                    py = box_y + 132 + p_idx * 38
                    draw_arrow(draw, px, py + 14, px, box_y + 114, CHALK_LAVENDER, 3)
                    draw.text((px + 14, py - 2), str(ptr.get("label", "ptr"))[:24], fill=CHALK_LAVENDER, font=FONT_SMALL)
        if comp_text and progress > 0.45:
            draw.rounded_rectangle([(88, 502), (WIDTH - 88, 550)], radius=10, fill=(32, 48, 74), outline=CHALK_YELLOW, width=2)
            draw.text((112, 514), comp_text[:84], fill=CHALK_YELLOW, font=FONT_SMALL)
        sub = str(vd.get("subText") or "")
        if sub and progress > 0.55:
            draw.rounded_rectangle([(88, 566), (WIDTH - 88, 628)], radius=12, fill=(24, 52, 43), outline=CHALK_CYAN, width=2)
            draw.text((112, 586), sub[:84], fill=CHALK_CYAN, font=FONT_BODY)
        return

    if stype == "physics_diagram":
        vectors = vd.get("vectors") or [{"label": "F = m * a", "dx": 170, "dy": 0}]
        eq = str(vd.get("equation") or vd.get("mainText") or "F = m * a")
        draw.rounded_rectangle([(56, 110), (WIDTH - 56, 662)], radius=20, fill=(17, 38, 31), outline=CHALK_CYAN, width=2)
        draw.text((92, 138), eq[:48], fill=CHALK_YELLOW, font=FONT_TITLE)
        draw_chalk_underline(draw, 92, 190, min(WIDTH - 92, 92 + len(eq[:48]) * 18), progress * 2.0, CHALK_CYAN, 2)
        cx, cy = 470, 390
        # Ground reference line
        draw.line([(200, cy + 56), (920, cy + 56)], fill=CHALK_MUTED, width=2)
        draw.rounded_rectangle([(cx - 58, cy - 44), (cx + 58, cy + 44)], radius=10, fill=(32, 68, 56), outline=CHALK_WHITE, width=3)
        draw.text((cx - 14, cy - 14), "m", fill=CHALK_WHITE, font=FONT_TITLE)
        scale = min(1.0, progress * 1.8)
        for v_idx, v in enumerate(vectors[:4]):
            dx = int(float(v.get("dx", 140) or 140) * scale)
            dy = int(float(v.get("dy", 0) or 0) * scale)
            y_off = (v_idx - 1) * 10 if abs(dy) < 20 and len(vectors) > 1 else 0
            sx, sy = cx, cy + y_off
            ex, ey = cx + dx, sy + dy
            draw_arrow(draw, sx, sy, ex, ey, CHALK_CORAL, 4)
            lbl = str(v.get("label", "F"))[:28]
            lbl_dy = (v_idx * 26 - 14) if abs(dy) < 20 and len(vectors) > 1 else 0
            if dx < -20:
                draw.text((ex - 14, ey + lbl_dy), lbl, fill=CHALK_CYAN, font=FONT_SMALL, anchor="rm")
            elif dy < -20 and abs(dx) <= 25:
                draw.text((ex, ey - 14), lbl, fill=CHALK_CYAN, font=FONT_SMALL, anchor="mb")
            elif dy > 20 and abs(dx) <= 25:
                draw.text((ex, ey + 14), lbl, fill=CHALK_CYAN, font=FONT_SMALL, anchor="mt")
            else:
                draw.text((ex + 14, ey + lbl_dy), lbl, fill=CHALK_CYAN, font=FONT_SMALL, anchor="lm")
        sub = str(vd.get("subText") or "")
        if sub and progress > 0.4:
            draw.rounded_rectangle([(88, 562), (WIDTH - 88, 628)], radius=12, fill=(24, 52, 43), outline=CHALK_LAVENDER, width=1)
            draw.text((112, 582), sub[:84], fill=CHALK_WHITE, font=FONT_BODY)
        return

    if stype == "chemistry_diagram":
        reactants = str(vd.get("reactants") or vd.get("mainText") or "6CO2 + 6H2O")
        conditions = str(vd.get("conditions") or "Catalyst / Heat")
        products = str(vd.get("products") or "C6H12O6 + 6O2")
        bullets = [str(b) for b in (vd.get("bullets") or vd.get("steps") or [])[:4]]
        draw.rounded_rectangle([(56, 110), (WIDTH - 56, 662)], radius=20, fill=(17, 38, 31), outline=CHALK_GREEN, width=2)
        draw.text((92, 134), "Chemical Reaction & Mechanism", fill=CHALK_CYAN, font=FONT_SUB)
        # Reaction box
        draw.rounded_rectangle([(88, 186), (WIDTH - 88, 336)], radius=16, fill=(22, 48, 40), outline=CHALK_YELLOW, width=2)
        draw.text((116, 242), reactants[:26], fill=CHALK_WHITE, font=FONT_SUB)
        if progress > 0.2:
            draw_arrow(draw, 485, 256, 745, 256, CHALK_YELLOW, 4)
            draw.text((510, 214), conditions[:24], fill=CHALK_CYAN, font=FONT_SMALL)
        if progress > 0.35:
            draw.text((775, 242), products[:26], fill=CHALK_GREEN, font=FONT_SUB)
        y = 372
        vis_b = max(1, int(len(bullets) * min(1.0, progress * 1.5))) if bullets else 0
        for idx_b, b in enumerate(bullets[:vis_b]):
            draw.ellipse([(92, y + 4), (118, y + 30)], fill=VIOLET_ACCENT, outline=CHALK_LAVENDER, width=1)
            draw.text((100, y + 6), str(idx_b + 1), fill=CHALK_WHITE, font=FONT_SMALL)
            draw.text((134, y + 2), b[:78], fill=CHALK_WHITE, font=FONT_BODY)
            y += 56
        return

    if stype == "biology_diagram":
        parts = vd.get("parts") or []
        if not parts:
            steps = vd.get("steps") or vd.get("bullets") or ["Stage 1", "Stage 2", "Stage 3"]
            parts = [{"label": f"Stage {i+1}", "role": str(s)} for i, s in enumerate(steps[:4])]
        draw.rounded_rectangle([(56, 110), (WIDTH - 56, 662)], radius=20, fill=(17, 38, 31), outline=CHALK_GREEN, width=2)
        draw.text((92, 134), str(vd.get("mainText") or scene.get("heading") or "Biological Process & Structure")[:54], fill=CHALK_YELLOW, font=FONT_SUB)
        vis_p = max(1, int(len(parts) * min(1.0, progress * 1.5)))
        y = 192
        for idx_p, p in enumerate(parts[:vis_p][:4]):
            lbl = str(p.get("label", f"Part {idx_p+1}"))[:22] if isinstance(p, dict) else f"Part {idx_p+1}"
            role = str(p.get("role", p))[:74] if isinstance(p, dict) else str(p)[:74]
            draw.rounded_rectangle([(92, y), (330, y + 74)], radius=12, fill=(32, 70, 57), outline=CHALK_GREEN, width=2)
            draw.text((112, y + 24), lbl, fill=CHALK_YELLOW, font=FONT_SMALL)
            draw_arrow(draw, 332, y + 37, 386, y + 37, CHALK_CYAN, 3)
            draw.rounded_rectangle([(392, y), (WIDTH - 92, y + 74)], radius=12, fill=(22, 48, 40), outline=BOARD_GRID, width=1)
            for li, ln in enumerate(textwrap.wrap(role, width=56)[:2]):
                draw.text((414, y + 14 + li * 24), ln, fill=CHALK_WHITE, font=FONT_SMALL)
            y += 96
        return

    if stype == "grammar_rules":
        formula = str(vd.get("formula") or vd.get("mainText") or "Subject + Verb + Object")
        examples = [str(e) for e in (vd.get("examples") or vd.get("bullets") or [])[:4]]
        draw.rounded_rectangle([(56, 110), (WIDTH - 56, 662)], radius=20, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
        draw.rounded_rectangle([(92, 144), (WIDTH - 92, 236)], radius=14, fill=(32, 70, 57), outline=CHALK_YELLOW, width=2)
        draw.text((120, 174), formula[:58], fill=CHALK_YELLOW, font=FONT_TITLE)
        y = 276
        vis_e = max(1, int(len(examples) * min(1.0, progress * 1.5))) if examples else 0
        for idx_e, ex in enumerate(examples[:vis_e]):
            draw.rounded_rectangle([(92, y), (WIDTH - 92, y + 72)], radius=12, fill=(22, 48, 40), outline=CHALK_CYAN, width=1)
            draw.text((116, y + 22), f"{idx_e + 1}.  {ex[:76]}", fill=CHALK_WHITE, font=FONT_BODY)
            y += 88
        return

    if stype == "graph":
        pts = vd.get("points") or [[0, 0], [1, 1], [2, 4], [3, 9], [4, 16]]
        draw.rounded_rectangle([(56, 110), (WIDTH - 56, 662)], radius=20, fill=(17, 38, 31), outline=CHALK_CYAN, width=2)
        draw.text((92, 134), str(vd.get("mainText") or scene.get("heading") or "Function Graph")[:54], fill=CHALK_YELLOW, font=FONT_SUB)
        ox, oy, gw, gh = 160, 560, 940, 350
        for g_y in range(oy - gh, oy, 70):
            draw.line([(ox, g_y), (ox + gw, g_y)], fill=BOARD_GRID, width=1)
        draw_arrow(draw, ox, oy, ox + gw, oy, CHALK_WHITE, 3)
        draw_arrow(draw, ox, oy, ox, oy - gh, CHALK_WHITE, 3)
        valid_pts = [p for p in pts if isinstance(p, (list, tuple)) and len(p) >= 2]
        valid_pts.sort(key=lambda p: float(p[0]))
        xs = [float(p[0]) for p in valid_pts] or [0, 1]
        ys = [float(p[1]) for p in valid_pts] or [0, 1]
        min_x, max_x = min(xs), max(xs) if max(xs) > min(xs) else min(xs) + 1
        min_y, max_y = min(ys), max(ys) if max(ys) > min(ys) else min(ys) + 1
        # Axis numeric ticks
        for ti in range(5):
            tx_val = min_x + (max_x - min_x) * (ti / 4.0)
            tx_px = int(ox + 36 + (ti / 4.0) * (gw - 90))
            draw.line([(tx_px, oy - 4), (tx_px, oy + 5)], fill=CHALK_MUTED, width=2)
            draw.text((tx_px, oy + 10), f"{tx_val:.2g}", fill=CHALK_MUTED, font=FONT_XS, anchor="mt")
            ty_val = min_y + (max_y - min_y) * (ti / 4.0)
            ty_py = int(oy - 24 - (ti / 4.0) * (gh - 54))
            draw.line([(ox - 5, ty_py), (ox + 4, ty_py)], fill=CHALK_MUTED, width=2)
            draw.text((ox - 10, ty_py), f"{ty_val:.2g}", fill=CHALK_MUTED, font=FONT_XS, anchor="rm")
        screen_pts = [
            (
                int(ox + 36 + ((float(p[0]) - min_x) / max(1e-6, max_x - min_x)) * (gw - 90)),
                int(oy - 24 - ((float(p[1]) - min_y) / max(1e-6, max_y - min_y)) * (gh - 54)),
            )
            for p in valid_pts
        ]
        vis_n = max(1, int(len(screen_pts) * min(1.0, progress * 1.5)))
        if vis_n >= 2:
            draw.line(screen_pts[:vis_n], fill=CHALK_LAVENDER, width=4)
        for idx_pt, sp_pt in enumerate(screen_pts[:vis_n]):
            draw.ellipse([(sp_pt[0] - 5, sp_pt[1] - 5), (sp_pt[0] + 5, sp_pt[1] + 5)], fill=CHALK_YELLOW)
            if idx_pt in (0, vis_n - 1, len(screen_pts) // 2) and idx_pt < len(valid_pts):
                draw.text((sp_pt[0] + 8, sp_pt[1] - 14), f"({valid_pts[idx_pt][0]:g},{valid_pts[idx_pt][1]:g})", fill=CHALK_CYAN, font=FONT_XS)
        sub = str(vd.get("subText") or "")
        if sub and progress > 0.5:
            draw.text((160, 612), sub[:78], fill=CHALK_CYAN, font=FONT_BODY)
        return

    # Default: bullet_points / worked_example inside a structured chalk card
    bullets = [str(b) for b in (vd.get("bullets") or vd.get("steps") or textwrap.wrap(scene.get("narration", ""), width=64)[:5])[:5]]
    draw.rounded_rectangle([(56, 108), (WIDTH - 56, 662)], radius=20, fill=(17, 38, 31), outline=CHALK_LAVENDER, width=2)
    total_chars = sum(len(b) for b in bullets) or 1
    reveal_budget = max(1, int(total_chars * min(1.0, progress * 1.5)))
    y = 148
    tip_x, tip_y = 136, y
    for idx_b, b in enumerate(bullets):
        if reveal_budget <= 0 or y > 610:
            break
        slice_b = b[:reveal_budget]
        reveal_budget -= len(b)
        draw.ellipse([(92, y + 4), (120, y + 32)], fill=VIOLET_ACCENT, outline=CHALK_LAVENDER, width=1)
        draw.text((101, y + 7), str(idx_b + 1), fill=CHALK_WHITE, font=FONT_SMALL)
        for ln in textwrap.wrap(slice_b, width=68)[:2]:
            draw.text((138, y + 2), ln, fill=CHALK_WHITE, font=chalk_font(ln, FONT_CHALK_BODY, FONT_BODY))
            tip_x = 138 + min(940, len(ln) * 14)
            tip_y = y + 16
            y += 34
        y += 24
    if progress < 0.78:
        draw_chalk_tip(draw, tip_x, tip_y)


def render_scene_clip(ffmpeg_exe: str, lesson_title: str, scene: dict, idx: int, total: int, out_mp4: str, fps: int = 15, out_w: int = 854, out_h: int = 480, ff_preset: str = "ultrafast", use_nvenc: bool = False):
    audio_path = scene["audioPath"]
    duration = max(1.5, float(scene["durationSec"]))
    # Keep longer explanations moving without redrawing identical output frames.
    num_keys = max(16, min(144, math.ceil(duration * (3 if out_w <= 854 else 6))))
    in_rate = num_keys / duration

    video_codec_args = (
        ["-c:v", "h264_nvenc", "-preset", "p4", "-rc", "vbr", "-cq", "20"]
        if use_nvenc
        else ["-c:v", "libx264", "-preset", ff_preset, "-tune", "stillimage", "-crf", "20", "-threads", "2"]
    )

    cmd = [
        ffmpeg_exe,
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{out_w}x{out_h}",
        "-r", f"{in_rate:.6f}",
        "-i", "-",
        "-i", audio_path,
        "-vf", f"fps={fps},tpad=stop_mode=clone:stop_duration=1",
        *video_codec_args,
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "128k",
        "-af", "apad", "-ar", "48000", "-ac", "1",
        "-t", f"{duration:.6f}",
        out_mp4,
    ]
    err_path = f"{out_mp4}.err.log"
    with open(err_path, "wb") as err_f:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=err_f)
        heading = str(scene.get("heading") or f"Segment {idx + 1}")
        stype = str(scene.get("sceneType") or "bullet_points")
        chapter = str(scene.get("chapter") or "")

        base_img, _ = draw_board_base(lesson_title, idx, total, heading, stype, chapter)
        need_resize = (out_w != WIDTH or out_h != HEIGHT)
        for k in range(num_keys):
            progress = min(1.0, (k + 1) / (num_keys * 0.92))
            img = base_img.copy()
            draw = ImageDraw.Draw(img)
            draw_scene_visual(draw, scene, progress)
            if need_resize:
                img = img.resize((out_w, out_h), Image.Resampling.LANCZOS)
            try:
                proc.stdin.write(img.tobytes())
            except BrokenPipeError:
                break  # Inspect the encoder exit status and retry on CPU below.

        proc.stdin.close()
        proc.wait(timeout=300)
    if proc.returncode != 0:
        err_txt = Path(err_path).read_text(encoding="utf-8", errors="ignore")[-400:]
        if use_nvenc:
            return render_scene_clip(ffmpeg_exe, lesson_title, scene, idx, total, out_mp4, fps=fps, out_w=out_w, out_h=out_h, ff_preset=ff_preset, use_nvenc=False)
        raise RuntimeError(f"FFmpeg scene render failed: {err_txt}")
    try:
        os.remove(err_path)
    except OSError:
        pass
    return "h264_nvenc" if use_nvenc else "libx264"


def _render_scene_task(task):
    idx, ffmpeg_exe, lesson_title, scene, total, out_mp4, fps, out_w, out_h, ff_preset, use_nvenc = task
    enc = render_scene_clip(
        ffmpeg_exe, lesson_title, scene, idx, total,
        out_mp4, fps=fps, out_w=out_w, out_h=out_h,
        ff_preset=ff_preset, use_nvenc=use_nvenc,
    )
    return idx, enc


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--ffmpeg", default="ffmpeg")
    parser.add_argument("--output-mp4", required=True)
    parser.add_argument("--thumbnail-png", required=True)
    parser.add_argument("--fps", type=int, default=15)
    parser.add_argument("--width", type=int, default=854)
    parser.add_argument("--height", type=int, default=480)
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--ffmpeg-preset", default="ultrafast")
    parser.add_argument("--encoder-mode", default="auto", choices=["auto", "nvenc", "cpu"])
    args = parser.parse_args()

    fps = max(10, min(30, int(args.fps or 15)))
    out_w = max(640, min(1920, int(args.width or 854)))
    out_h = max(360, min(1080, int(args.height or 480)))
    if out_w % 2 != 0:
        out_w += 1
    if out_h % 2 != 0:
        out_h += 1
    ff_preset = args.ffmpeg_preset if args.ffmpeg_preset in ("ultrafast", "superfast", "veryfast", "faster", "fast") else "ultrafast"
    use_nvenc = True if args.encoder_mode == "nvenc" else (False if args.encoder_mode == "cpu" else detect_nvenc_support(args.ffmpeg))

    manifest = normalize_obj(json.loads(Path(args.manifest).read_text(encoding="utf-8")))
    lesson_title = manifest.get("lessonTitle") or "AI Blackboard Lesson"
    scenes = manifest.get("scenes") or []
    work_dir = Path(args.output_mp4).parent
    work_dir.mkdir(parents=True, exist_ok=True)

    max_workers = max(1, min(int(args.workers or 3), len(scenes) or 1))
    scene_clips = [str(work_dir / f"scene_{idx:02d}.mp4") for idx in range(len(scenes))]
    encoders = ["libx264"] * len(scenes)

    tasks = [
        (idx, args.ffmpeg, lesson_title, scenes[idx], len(scenes), scene_clips[idx], fps, out_w, out_h, ff_preset, use_nvenc)
        for idx in range(len(scenes))
    ]

    with ProcessPoolExecutor(max_workers=max_workers) as pool:
        for idx, enc in pool.map(_render_scene_task, tasks):
            encoders[idx] = enc

    encoder_used = encoders[0] if encoders else "libx264"
    gc.collect()

    concat_txt = work_dir / "concat.txt"
    concat_txt.write_text("\n".join([f"file '{Path(c).name}'" for c in scene_clips]), encoding="utf-8")

    subprocess.run(
        [args.ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt), "-c", "copy", "-movflags", "+faststart", args.output_mp4],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    subprocess.run(
        [args.ffmpeg, "-y", "-ss", str(float(scenes[0]["durationSec"]) * 0.85), "-i", args.output_mp4, "-vframes", "1", args.thumbnail_png],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    for c in scene_clips:
        try:
            os.remove(c)
        except OSError:
            pass
    try:
        concat_txt.unlink(missing_ok=True)
    except OSError:
        pass

    print(json.dumps({"ok": True, "output": args.output_mp4, "thumbnail": args.thumbnail_png, "scenes": len(scenes), "encoderUsed": encoder_used}))


if __name__ == "__main__":
    main()
