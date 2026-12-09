#!/usr/bin/env python3
"""Аудиогид дыбыстарын жасау: js/data/narration/*.json → assets/audio/<page>/<id>.mp3
macOS «Aru» (kk_KZ) дауысы арқылы, компьютердің өзінде (интернетсіз).
Қолдану: python3 tools/build_audio.py [бет ...]   (тек өзгерген мәтіндер қайта жасалады)"""
import json, hashlib, subprocess, sys, re, tempfile, os
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
NAR = ROOT / 'js/data/narration'; OUT = ROOT / 'assets/audio'
VOICE = os.environ.get('VOICE', 'Aru')
pages = sys.argv[1:] or [p.stem for p in sorted(NAR.glob('*.json'))]
n = 0
for page in pages:
    segs = json.loads((NAR / f'{page}.json').read_text())['segments']
    (OUT / page).mkdir(parents=True, exist_ok=True)
    MAN = OUT / page / 'manifest.json'
    man = json.loads(MAN.read_text()) if MAN.exists() else {}
    keep = set()
    for s in segs:
        text = re.sub(r'<[^>]+>', '', s.get('speak') or s['text']).strip()
        key = f"{page}/{s['id']}"; keep.add(s['id'])
        h = hashlib.sha1((VOICE + text).encode()).hexdigest()[:12]
        mp3 = OUT / page / f"{s['id']}.mp3"
        if man.get(key) == h and mp3.exists(): continue
        with tempfile.TemporaryDirectory() as d:
            aiff = Path(d) / 'a.aiff'
            subprocess.run(['say', '-v', VOICE, '-o', str(aiff), text], check=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(aiff), '-af', 'loudnorm=I=-16:TP=-1.5,aresample=24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', str(mp3)], check=True)
        man[key] = h; n += 1
        print('✓', key)
    for f in (OUT / page).glob('*.mp3'):
        if f.stem not in keep: f.unlink(); man.pop(f'{page}/{f.stem}', None)
    MAN.write_text(json.dumps(man, ensure_ascii=False, indent=0, sort_keys=True))
print(f'{n} дыбыс жасалды')
