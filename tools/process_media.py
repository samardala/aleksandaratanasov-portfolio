#!/usr/bin/env python3
"""Compress your originals into C:\\aleksandaratanasov.com\\_export and write the site's data files.

Reads:   ..\\video\\<project>\\   ..\\photo\\<roll>\\   ..\\attachments\\   (relative to the website folder)
Writes:  ..\\_export\\...  (upload this with sync.ps1)   and   data\\films.json, data\\rolls.json
Usage:   py tools\\process_media.py [--force] [--only films|photos|attachments]
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
REPO = Path(__file__).resolve().parent.parent
ROOT = REPO.parent
SRC_VIDEO, SRC_PHOTO, SRC_ATT = ROOT / "video", ROOT / "photo", ROOT / "attachments"
OUT, DATA = ROOT / "_export", REPO / "data"

PHOTO_LONG, PHOTO_Q = 2400, 82      # full-size frame: longest edge px, WebP quality
THUMB_LONG, THUMB_Q = 700, 75       # thumbnail
VIDEO_CRF, VIDEO_MAXW = 21, 1920    # lower CRF = better quality, bigger file
VIDEO_EXT = {".mp4", ".mov", ".mkv", ".m4v", ".avi"}
IMG_EXT = {".jpg", ".jpeg", ".png", ".tif", ".tiff"}

def slugify(s): return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "item"
def nice(s): return re.sub(r"[-_]+", " ", s).strip().title()
def natkey(p): return [int(x) if x.isdigit() else x.lower() for x in re.split(r"(\d+)", p.name)]
def info(folder):
    f = folder / "info.json"
    if f.exists():
        try: return json.loads(f.read_text(encoding="utf-8-sig"))
        except Exception as e: print(f"  ! could not read {f}: {e}")
    return {}
def fresh(src, dst, force): return not force and dst.exists() and dst.stat().st_mtime >= src.stat().st_mtime
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print("  ! ffmpeg error:", r.stderr.strip().splitlines()[-1:] or r.stderr)
    return r.returncode == 0
def have_ffmpeg():
    if shutil.which("ffmpeg") and shutil.which("ffprobe"): return True
    print("! ffmpeg not found - skipping video. Run tools\\setup.ps1, then open a NEW terminal."); return False

def save_webp(img, dst, long_edge, q):
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "L"): img = img.convert("RGB")
    img.thumbnail((long_edge, long_edge), Image.LANCZOS)
    dst.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst, "WEBP", quality=q, method=6)

# ---------------- photos ----------------
def do_photos(force):
    rolls = []
    if not SRC_PHOTO.exists(): print("No photo folder:", SRC_PHOTO); return
    folders = sorted([d for d in SRC_PHOTO.iterdir() if d.is_dir()], key=natkey)
    for idx, d in enumerate(folders, 1):
        files = sorted([p for p in d.iterdir() if p.suffix.lower() in IMG_EXT], key=natkey)
        if not files: continue
        meta, slug = info(d), slugify(d.name)
        width = max(2, len(str(len(files))))
        out_dir = OUT / "photo" / slug
        print(f"Roll {slug}: {len(files)} frames")
        frames, keep = [], set()
        for i, src in enumerate(files, 1):
            f = str(i).zfill(width)
            full, thumb = out_dir / f"{f}.webp", out_dir / "t" / f"{f}.webp"
            keep |= {full, thumb}
            if not (fresh(src, full, force) and fresh(src, thumb, force)):
                with Image.open(src) as im:
                    im.load()
                    save_webp(im.copy(), full, PHOTO_LONG, PHOTO_Q)
                    save_webp(im.copy(), thumb, THUMB_LONG, THUMB_Q)
            with Image.open(full) as o: w, h = o.size
            frames.append({"f": f, "w": w, "h": h})
        for old in out_dir.rglob("*.webp"):
            if old not in keep: old.unlink()
        rolls.append({
            "slug": slug, "no": str(meta.get("no", str(idx).zfill(2))),
            "title": meta.get("title", nice(d.name)), "title_bg": meta.get("title_bg", ""),
            "stock": meta.get("stock", ""), "camera": meta.get("camera", ""),
            "location": meta.get("location", ""), "location_bg": meta.get("location_bg", ""),
            "year": meta.get("year", ""), "note": meta.get("note", ""), "note_bg": meta.get("note_bg", ""),
            "frames": frames})
    rolls.sort(key=natkey_roll)
    (DATA / "rolls.json").write_text(json.dumps(rolls, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"-> data/rolls.json ({len(rolls)} rolls)")
def natkey_roll(r): return [int(x) if x.isdigit() else x for x in re.split(r"(\d+)", r["no"])]

# ---------------- films ----------------
def duration(src):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(src)], capture_output=True, text=True)
    try: return float(r.stdout.strip())
    except ValueError: return 10.0

def do_films(force):
    if not SRC_VIDEO.exists(): print("No video folder:", SRC_VIDEO); return
    if not have_ffmpeg(): return
    films = []
    for d in sorted([d for d in SRC_VIDEO.iterdir() if d.is_dir()], key=natkey):
        vids = sorted([p for p in d.iterdir() if p.suffix.lower() in VIDEO_EXT], key=natkey)
        if not vids: print(f"Film {d.name}: no video file, skipped"); continue
        src, meta, slug = vids[0], info(d), slugify(d.name)
        out_dir = OUT / "video" / slug; out_dir.mkdir(parents=True, exist_ok=True)
        mp4, poster = out_dir / f"{slug}.mp4", out_dir / "poster.webp"
        print(f"Film {slug}")
        if not fresh(src, mp4, force):
            print("  encoding video (this can take a while)...")
            run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-vf", f"scale='min({VIDEO_MAXW},iw)':-2",
                 "-c:v", "libx264", "-preset", "slow", "-crf", str(VIDEO_CRF), "-pix_fmt", "yuv420p",
                 "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(mp4)])
        custom = next((p for p in d.iterdir() if p.stem.lower() == "poster" and p.suffix.lower() in IMG_EXT), None)
        if custom and not fresh(custom, poster, force):
            with Image.open(custom) as im: save_webp(im, poster, 1600, 80)
        elif not custom and (force or not poster.exists()):
            tmp = out_dir / "_p.jpg"
            if run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(duration(src) * 0.1), "-i", str(src), "-frames:v", "1", str(tmp)]):
                with Image.open(tmp) as im: save_webp(im, poster, 1600, 80)
                tmp.unlink()
        films.append({
            "slug": slug, "title": meta.get("title", nice(d.name)), "title_bg": meta.get("title_bg", ""),
            "year": meta.get("year", ""), "role": meta.get("role", "Director of Photography"), "role_bg": meta.get("role_bg", "Оператор"),
            "description": meta.get("description", ""), "description_bg": meta.get("description_bg", ""),
            "video": mp4.name, "poster": poster.name, "featured": bool(meta.get("featured", False)), "order": meta.get("order", 999)})
    films.sort(key=lambda f: (f["order"], -(int(f["year"]) if str(f["year"]).isdigit() else 0), f["title"]))
    (DATA / "films.json").write_text(json.dumps(films, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"-> data/films.json ({len(films)} films)")

# ---------------- attachments ----------------
def do_attachments(force):
    if not SRC_ATT.exists(): print("No attachments folder:", SRC_ATT); return
    out = OUT / "attachments"; out.mkdir(parents=True, exist_ok=True)
    for src in sorted(SRC_ATT.iterdir()):
        if not src.is_file(): continue
        ext = src.suffix.lower()
        if src.stem.lower() == "hero" and ext in VIDEO_EXT | {".gif"}:
            if not have_ffmpeg(): continue
            mp4, jpg = out / "hero.mp4", out / "hero.jpg"
            print("Hero loop:", src.name)
            if not fresh(src, mp4, force):
                run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-an", "-vf", f"scale='min({VIDEO_MAXW},iw)':-2,fps=24",
                     "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(mp4)])
            if not fresh(src, jpg, force):
                tmp = out / "_h.png"
                if run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-frames:v", "1", str(tmp)]):
                    with Image.open(tmp) as im: ImageOps.exif_transpose(im).convert("RGB").save(jpg, quality=82)
                    tmp.unlink()
            continue
        dst = out / src.name
        if fresh(src, dst, force): continue
        print("Attachment:", src.name)
        if ext in {".jpg", ".jpeg", ".png"}:
            with Image.open(src) as im:
                im = ImageOps.exif_transpose(im); im.thumbnail((PHOTO_LONG, PHOTO_LONG), Image.LANCZOS)
                if ext == ".png": im.save(dst, optimize=True)
                else: im.convert("RGB").save(dst, quality=86, optimize=True)
        else: shutil.copy2(src, dst)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--force", action="store_true"); ap.add_argument("--only", choices=["films", "photos", "attachments"])
    a = ap.parse_args(); DATA.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
    if a.only in (None, "photos"): do_photos(a.force)
    if a.only in (None, "films"): do_films(a.force)
    if a.only in (None, "attachments"): do_attachments(a.force)
    print("\nDone. Next: run tools\\sync.ps1 to upload, then commit data/*.json to GitHub.")
