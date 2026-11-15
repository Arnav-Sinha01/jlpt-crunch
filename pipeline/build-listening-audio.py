"""
Generates the 聴解 audio from pipeline/.cache/listening-script.json (written by build-listening.ts).

Each line is synthesized once with edge-tts (Microsoft's free neural voices) and cached by its text and voice
settings, so editing one line only re-records that line. Lines are joined with exam-like pauses by ffmpeg into
public/data/audio/listening/<id>.mp3 (mono, 32 kbit/s), and the start/end time of every line is saved to
pipeline/.cache/listening-timings.json so the app can replay single lines.

Usage (from the project root): npm run build-listening-audio
   or: pipeline/.venv/Scripts/python pipeline/build-listening-audio.py [--only n3-k01]
"""
import asyncio
import hashlib
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'pipeline' / '.cache'
TTS = CACHE / 'tts'
OUT = ROOT / 'public' / 'data' / 'audio' / 'listening'
TTS.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)

script = json.loads((CACHE / 'listening-script.json').read_text('utf-8'))
timings_path = CACHE / 'listening-timings.json'
timings = json.loads(timings_path.read_text('utf-8')) if timings_path.exists() else {}
dur_path = CACHE / 'tts-durations.json'
durations = json.loads(dur_path.read_text('utf-8')) if dur_path.exists() else {}
only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None

# slower for lower levels, like the real test
LEVEL_RATE = {5: -12, 4: -6, 3: 0}
# speaker -> (voice, pitch Hz, extra rate %). Only two Japanese neural voices exist, so the narrator and the
# second speakers are told apart by pitch and pace.
VOICE = {
    'N': ('ja-JP-NanamiNeural', -7, -6),
    'F': ('ja-JP-NanamiNeural', 0, 0),
    'F2': ('ja-JP-NanamiNeural', 14, 4),
    'M': ('ja-JP-KeitaNeural', 0, 0),
    'M2': ('ja-JP-KeitaNeural', -12, -3),
}


def params(spk, level):
    v, p, r = VOICE[spk]
    return v, f'{LEVEL_RATE[level] + r:+d}%', f'{p:+d}Hz'


def seg_path(v, rate, pitch, text):
    return TTS / (hashlib.sha1(f'{v}|{rate}|{pitch}|{text}'.encode('utf-8')).hexdigest()[:20] + '.mp3')


sem = asyncio.Semaphore(4)


async def synth(v, rate, pitch, text, path):
    if path.exists() and path.stat().st_size > 0:
        return
    async with sem:
        for attempt in range(6):
            try:
                tmp = path.with_suffix('.part')
                await edge_tts.Communicate(text, v, rate=rate, pitch=pitch).save(str(tmp))
                if tmp.stat().st_size == 0:
                    raise RuntimeError('empty audio')
                tmp.replace(path)
                return
            except Exception as e:  # network hiccups and rate limits: back off and retry
                print(f'  retry {attempt + 1} for {text[:20]}…: {e}', flush=True)
                await asyncio.sleep(2 + attempt * 4)
        raise RuntimeError(f'TTS failed for: {text}')


def probe(path):
    key = path.name
    if key not in durations:
        out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
                             capture_output=True, text=True, check=True).stdout.strip()
        durations[key] = float(out)
    return durations[key]


def silence(sec):
    p = TTS / f'silence_{int(sec * 1000)}.mp3'
    if not p.exists():
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono', '-t', str(sec),
                        '-c:a', 'libmp3lame', '-b:a', '48k', str(p)], check=True)
    return p


async def main():
    todo = [it for it in script if (not only or it['id'] == only) and not (
        timings.get(it['id'], {}).get('hash') == it['hash'] and (OUT / f"{it['id']}.mp3").exists())]
    print(f'{len(todo)} of {len(script)} items need audio', flush=True)
    jobs = []
    for it in todo:
        for s in it['segs']:
            v, rate, pitch = params(s['spk'], it['l'])
            jobs.append(synth(v, rate, pitch, s['text'], seg_path(v, rate, pitch, s['text'])))
    await asyncio.gather(*jobs)
    for n, it in enumerate(todo, 1):
        parts, segs, t = [], [], 0.0
        for s in it['segs']:
            v, rate, pitch = params(s['spk'], it['l'])
            p = seg_path(v, rate, pitch, s['text'])
            d = probe(p)
            parts.append(p)
            segs.append({'k': s['k'], 'i': s['i'], 'a': round(t, 2), 'b': round(t + d, 2)})
            t += d
            if s['gap'] > 0:
                parts.append(silence(s['gap']))
                t += probe(silence(s['gap']))
        lst = CACHE / 'concat.txt'
        lst.write_text(''.join(f"file '{p.as_posix()}'\n" for p in parts), 'utf-8')
        out = OUT / f"{it['id']}.mp3"
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-ac', '1', '-ar', '24000',
                        '-c:a', 'libmp3lame', '-b:a', '32k', str(out)], check=True)
        timings[it['id']] = {'hash': it['hash'], 'dur': round(t, 2), 'segs': segs}
        if n % 10 == 0 or n == len(todo):
            print(f'  {n}/{len(todo)} files', flush=True)
            timings_path.write_text(json.dumps(timings), 'utf-8')
            dur_path.write_text(json.dumps(durations), 'utf-8')
    timings_path.write_text(json.dumps(timings), 'utf-8')
    dur_path.write_text(json.dumps(durations), 'utf-8')
    # drop audio for items that no longer exist
    ids = {it['id'] for it in script}
    for f in OUT.glob('*.mp3'):
        if f.stem not in ids:
            f.unlink()


asyncio.run(main())
