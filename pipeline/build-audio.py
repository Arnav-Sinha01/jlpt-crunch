"""
Records every sound in pipeline/.cache/audio-texts.json (written by audio-texts.ts) with edge-tts
(Microsoft's free neural voice Nanami), trims the silence around it and saves it small
(mono, 24 kHz, 32 kbit/s) to pipeline/.cache/clips/<clip>.mp3. Already-recorded clips are skipped,
so the run can be stopped and resumed. Clips that can't be recorded (e.g. a lone small kana) are
listed in pipeline/.cache/clips-failed.json; the app falls back to the browser voice for those.

Usage: pipeline/.venv/Scripts/python pipeline/build-audio.py
"""
import asyncio
import json
import time
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'pipeline' / '.cache'
CLIPS = CACHE / 'clips'
CLIPS.mkdir(parents=True, exist_ok=True)

spec = json.loads((CACHE / 'audio-texts.json').read_text('utf-8'))
VOICE = spec['voice']
todo = {}
for it in spec['items']:
    if not (CLIPS / f"{it['clip']}.mp3").exists():
        todo[it['clip']] = it['text']
import sys
LIMIT = int(sys.argv[sys.argv.index('--limit') + 1]) if '--limit' in sys.argv else 0
KEEP_RAW = '--keep-raw' in sys.argv
if LIMIT:  # a quick sample: a few of each kind
    picked = {}
    for kind in 'wks':
        for it in [i for i in spec['items'] if i['kind'] == kind][:LIMIT]:
            picked[it['clip']] = it['text']
    todo = {c: t for c, t in picked.items() if c in todo}
print(f"{len(todo)} of {len({i['clip'] for i in spec['items']})} clips to record", flush=True)

net = asyncio.Semaphore(8)
enc = asyncio.Semaphore(6)
done = 0
failed = {}
start = time.time()

# trim leading and trailing silence, keep a short tail so the last sound isn't clipped
TRIM = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse'


async def record(clip, text):
    global done
    raw = CLIPS / f'{clip}.raw.mp3'
    out = CLIPS / f'{clip}.mp3'
    ok = False
    async with net:
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text, VOICE).save(str(raw))
                if raw.stat().st_size == 0:
                    raise RuntimeError('empty audio')
                ok = True
                break
            except Exception as e:  # rate limits and network hiccups: back off and retry
                if attempt == 4:
                    failed[clip] = f'{text}: {e}'
                else:
                    await asyncio.sleep(2 + attempt * 4)
    if ok:
        async with enc:
            p = await asyncio.create_subprocess_exec(
                'ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-af', TRIM, '-ac', '1', '-ar', '24000', '-b:a', '32k',
                '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-f', 'mp3', str(out.with_suffix('.part')))
            await p.wait()
            if p.returncode == 0 and out.with_suffix('.part').stat().st_size > 0:
                out.with_suffix('.part').replace(out)
            else:
                failed[clip] = f'{text}: ffmpeg {p.returncode}'
        if not KEEP_RAW:
            raw.unlink(missing_ok=True)
    done += 1
    if done % 250 == 0 or done == len(todo):
        rate = done / max(1e-9, time.time() - start)
        print(f'{done}/{len(todo)}  {rate:.1f}/s  ~{(len(todo) - done) / max(rate, 1e-9) / 60:.0f} min left  ({len(failed)} failed)', flush=True)


async def main():
    await asyncio.gather(*(record(c, t) for c, t in todo.items()))
    (CACHE / 'clips-failed.json').write_text(json.dumps(failed, ensure_ascii=False, indent=1), 'utf-8')
    print(f'done; {len(failed)} failed', flush=True)


asyncio.run(main())
