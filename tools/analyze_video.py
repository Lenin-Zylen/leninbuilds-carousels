#!/usr/bin/env python3
"""Break down a reel/video for remixing: hook frames, regular frames, and a timestamped transcript.

Usage:
  pip install --break-system-packages faster-whisper   # once per workspace (needs ffmpeg)
  python3 tools/analyze_video.py path/to/reel.mp4 [out_dir] [--lang ta]

Writes to out_dir (default: <video name>_analysis/):
  hook_*.jpg       frames at 0.0, 0.5, 1.0 ... 3.0 s (the hook)
  frame_*.jpg      one frame every 1.5 s after that
  transcript.txt   [start-end] text lines from Whisper ("small" model, CPU)
  info.json        duration, resolution, fps, detected language, frame list
Then look at the frames (Read tool) and the transcript, and write the breakdown:
hook, structure, pacing, on-screen text, proof, CTA, what to improve.
"""
import json, os, subprocess, sys

args = [a for a in sys.argv[1:] if not a.startswith('--')]
lang = sys.argv[sys.argv.index('--lang') + 1] if '--lang' in sys.argv else None
if lang in args:
    args.remove(lang)
if not args:
    sys.exit(__doc__)
video = args[0]
out = args[1] if len(args) > 1 else os.path.splitext(video)[0] + '_analysis'
os.makedirs(out, exist_ok=True)

probe = json.loads(subprocess.run(
    ['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=width,height,r_frame_rate,codec_type',
     '-of', 'json', video], capture_output=True, text=True).stdout)
dur = float(probe['format']['duration'])
vs = next((s for s in probe['streams'] if s.get('codec_type') == 'video'), {})
has_audio = any(s.get('codec_type') == 'audio' for s in probe['streams'])


def grab(t, name):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{t:.2f}', '-i', video, '-frames:v', '1',
                    '-vf', 'scale=540:-2', os.path.join(out, name)])
    return name


frames = [grab(t / 2, f'hook_{t / 2:04.1f}s.jpg') for t in range(0, 7) if t / 2 < dur]
t = 4.5
while t < dur:
    frames.append(grab(t, f'frame_{t:05.1f}s.jpg'))
    t += 1.5

language = None
if has_audio:
    import numpy as np
    from faster_whisper import WhisperModel
    # Decode with ffmpeg ourselves: avoids a PyAV incompatibility in faster-whisper's own decoder.
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', video, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                         capture_output=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    model = WhisperModel('small', device='cpu', compute_type='int8')
    segs, info = model.transcribe(audio, language=lang, vad_filter=True)
    language = info.language
    with open(os.path.join(out, 'transcript.txt'), 'w') as f:
        for s in segs:
            f.write(f'[{s.start:6.1f}-{s.end:6.1f}] {s.text.strip()}\n')

json.dump({'video': video, 'duration_s': round(dur, 1), 'width': vs.get('width'), 'height': vs.get('height'),
           'fps': vs.get('r_frame_rate'), 'has_audio': has_audio, 'language': language, 'frames': frames},
          open(os.path.join(out, 'info.json'), 'w'), indent=2)
print(f'Done: {len(frames)} frames, transcript={"yes" if has_audio else "no audio"} -> {out}')
