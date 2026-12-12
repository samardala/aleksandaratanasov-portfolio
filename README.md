# aleksandaratanasov.com

Static portfolio (no build step). Pages live in this repo; videos and photos live in Cloudflare R2 (`media.aleksandaratanasov.com`).

## Folder layout on your PC

```
C:\aleksandaratanasov.com\
  website\                this repo (unzip here)
  video\<project>\        original video file + optional poster.jpg + info.json
  photo\<roll>\           scanned JPEGs + info.json
  attachments\            profile.jpg, hero.gif (or hero.mp4), logos, behind-the-scenes, icons
  _export\                generated, compressed files (uploaded to R2, never committed)
```

## One-time setup

1. Open PowerShell in `C:\aleksandaratanasov.com\website` and run `powershell -ExecutionPolicy Bypass -File tools\setup.ps1`
   (installs Python and ffmpeg, creates the folders).
2. Close PowerShell, open a **new** one, then run `py -m pip install -r tools\requirements.txt`.
3. Edit `js\config.js`: real email, Instagram, IMDb and YouTube links, and the bio text.
4. Check your rclone remote name with `C:\rclone-v1.76.1-windows-amd64\rclone.exe listremotes`. If it isn't `r2`, run sync with `-Remote yourname`.

## Adding content

**Film:** create `video\my-film\`, drop the video in (mov/mp4/mkv), and optionally add `poster.jpg` and `info.json`:

```json
{ "title": "My Film", "title_bg": "Моят филм", "year": 2025, "role": "Director of Photography",
  "role_bg": "Оператор", "description": "One or two sentences.", "description_bg": "...",
  "featured": true, "order": 1 }
```

**Roll:** create `photo\roll-07\`, drop the scans in (sorted by file name), and optionally add `info.json`:

```json
{ "no": "07", "title": "Winter", "title_bg": "Зима", "stock": "Kodak Portra 400", "camera": "Pentax 67",
  "location": "Rila", "year": 2025, "note": "Optional line.", "note_bg": "..." }
```

**Homepage loop:** put `hero.gif` (or `hero.mp4` / `hero.mov`) in `attachments\`. It is converted to a muted looping MP4 (about 20x smaller than a GIF) plus `hero.jpg`.
Also use `profile.jpg` in `attachments\` for the contact page photo.

Every field in `info.json` is optional. Missing titles come from the folder name.

## Publish

```powershell
py tools\process_media.py          # compress everything into _export and write data\*.json
powershell -File tools\sync.ps1    # upload _export to the R2 bucket
git add . ; git commit -m "Add content" ; git push
```

`process_media.py` only redoes changed files. Add `--force` to redo everything, or `--only photos|films|attachments`.
Typical results: photos become WebP at 2400px (about 250–500 KB each) plus 700px thumbnails; videos become 1080p H.264.

## Preview locally

`py -m http.server 8000` in this folder, then open http://localhost:8000

## Cloudflare Pages

Connect this repo. Framework preset: **None**. Build command: empty. Output directory: `/` (or leave blank).
