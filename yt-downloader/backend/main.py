from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import yt_dlp
import asyncio

app = FastAPI(title="YouTube Downloader API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    url: str

@app.get("/api/health")
async def health_check():
    return {"status": "ok"}

@app.post("/api/analyze")
async def analyze_url(req: AnalyzeRequest):
    ydl_opts = {
        'quiet': True,
        'no_warnings': True,
        'extract_flat': False
    }
    try:
        def fetch_info():
            with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                return ydl.extract_info(req.url, download=False)

        info = await asyncio.to_thread(fetch_info)

        if not info:
            raise HTTPException(status_code=400, detail="Could not extract info")

        formats = info.get("formats", [])
        video_formats = []
        audio_formats = []

        for f in formats:
            format_id = f.get("format_id")
            ext = f.get("ext")
            vcodec = f.get("vcodec")
            acodec = f.get("acodec")
            resolution = f.get("resolution") or f.get("format_note") or "Unknown"
            filesize = f.get("filesize") or f.get("filesize_approx")

            format_info = {
                "format_id": format_id,
                "ext": ext,
                "resolution": resolution,
                "filesize": filesize,
                "vcodec": vcodec,
                "acodec": acodec,
            }

            if vcodec != "none" and acodec != "none":
                # Video with audio
                video_formats.append(format_info)
            elif vcodec != "none" and acodec == "none":
                # Video only - we could also list this, but usually users want video+audio.
                # yt-dlp usually downloads bestvideo+bestaudio.
                # To simplify downloading, we can list pre-merged formats or handle merging during download.
                # Let's list pre-merged formats (video with audio) for simplicity, or we can use yt-dlp format selection.
                pass
            elif vcodec == "none" and acodec != "none":
                # Audio only
                audio_formats.append(format_info)

        # Also yt-dlp can merge video and audio, so instead of just picking pre-merged, we can offer resolutions like 1080p, 720p, etc.
        # But to make it simple and list formats:
        # Let's extract unique resolutions for video.

        # A simpler way to list:
        # Video: 1080p, 720p, 480p, 360p
        # Audio: bestaudio, m4a, etc.

        # Let's return raw formats and process in frontend, or process here.
        processed_video_formats = []
        processed_audio_formats = []

        seen_resolutions = set()
        for f in reversed(formats):  # usually better formats are at the end
            if f.get("vcodec") != "none" and f.get("vcodec") is not None:
                res = f.get("height")
                if res and res not in seen_resolutions:
                    seen_resolutions.add(res)
                    processed_video_formats.append({
                        "format_id": f"bestvideo[height<={res}]+bestaudio/best[height<={res}]",
                        "label": f"{res}p",
                        "ext": "mp4", # standard output for merged
                        "type": "video"
                    })

        seen_audio_exts = set()
        for f in formats:
            if f.get("vcodec") == "none" and f.get("acodec") != "none":
                ext = f.get("ext", "mp3")
                abr = f.get("abr", 128)
                label = f"{abr}kbps" if abr else ext
                format_id = f.get("format_id")
                # To just give simple audio options:
                processed_audio_formats.append({
                    "format_id": f"bestaudio[ext={ext}]",
                    "label": f"Audio ({ext}) - {label}",
                    "ext": ext,
                    "type": "audio"
                })

        # Deduplicate audio a bit
        unique_audio = []
        seen_a = set()
        for a in processed_audio_formats:
            if a["label"] not in seen_a:
                seen_a.add(a["label"])
                unique_audio.append(a)

        # Ensure at least bestvideo and bestaudio exist
        if not processed_video_formats:
             processed_video_formats.append({
                 "format_id": "bestvideo+bestaudio/best",
                 "label": "Best Quality",
                 "ext": "mp4",
                 "type": "video"
             })

        if not unique_audio:
            unique_audio.append({
                 "format_id": "bestaudio/best",
                 "label": "Best Audio",
                 "ext": "mp3", # Will postprocess
                 "type": "audio"
             })

        # Sort video formats by resolution descending
        try:
            processed_video_formats.sort(key=lambda x: int(x["label"].replace("p", "")), reverse=True)
        except:
            pass

        return {
            "title": info.get("title", "Unknown Title"),
            "thumbnail": info.get("thumbnail"),
            "duration": info.get("duration"),
            "video_formats": processed_video_formats,
            "audio_formats": unique_audio
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

import os
import uuid
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

DOWNLOAD_DIR = "downloads"
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

app.mount("/downloads", StaticFiles(directory=DOWNLOAD_DIR), name="downloads")

class DownloadRequest(BaseModel):
    url: str
    format_id: str
    type: str # 'video' or 'audio'

@app.post("/api/download")
async def download_video(req: DownloadRequest):
    # Need to run yt-dlp to download
    # Generate unique filename to avoid collisions
    file_id = str(uuid.uuid4())

    ydl_opts = {
        'format': req.format_id,
        'outtmpl': os.path.join(DOWNLOAD_DIR, f'{file_id}_%(title)s.%(ext)s'),
        'quiet': True,
        'no_warnings': True,
        'restrictfilenames': True,
    }

    # If it's a merged video/audio request that uses +, we need ffmpeg.
    # Make sure we use a good extension for audio if requested.
    if req.type == 'audio':
        ydl_opts['postprocessors'] = [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }]
    else:
        # Merge formats if needed
        ydl_opts['merge_output_format'] = 'mp4'

    def run_download():
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(req.url, download=True)
            return ydl.prepare_filename(info)

    try:
        filename = await asyncio.to_thread(run_download)

        # Adjust filename if postprocessor changed extension
        if req.type == 'audio':
            base, ext = os.path.splitext(filename)
            filename = base + '.mp3'

        import urllib.parse
        base_name = os.path.basename(filename)
        return {"status": "success", "filename": base_name, "url": f"/downloads/{urllib.parse.quote(base_name)}"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/files")
async def list_files():
    import urllib.parse
    files = []
    for f in os.listdir(DOWNLOAD_DIR):
        if os.path.isfile(os.path.join(DOWNLOAD_DIR, f)):
            files.append({
                "filename": f,
                "url": f"/downloads/{urllib.parse.quote(f)}",
                "type": "audio" if f.endswith(".mp3") else "video"
            })
    return {"files": files}

@app.delete("/api/files/{filename}")
async def delete_file(filename: str):
    safe_filename = os.path.basename(filename)
    file_path = os.path.join(DOWNLOAD_DIR, safe_filename)
    if os.path.exists(file_path):
        os.remove(file_path)
        return {"status": "success"}
    raise HTTPException(status_code=404, detail="File not found")
