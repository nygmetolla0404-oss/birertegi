#!/usr/bin/env python3
"""Аудиогид: tools/texts.py → assets/audio/<кілт>.mp3 + js/narr.js (мәтін, ұзақтық, ерін қозғалысы).
Қажет: pip install edge-tts ; ffmpeg.
Іске қосу: python3 tools/make_audio.py   (тек өзгерген мәтіндер қайта жасалады)"""
import asyncio, json, os, sys, hashlib, subprocess, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from texts import T

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "audio")
MAN = os.path.join(OUT, "manifest.json")
# дауыс, биіктік, жылдамдық
V = {
    "b":    ("kk-KZ-DauletNeural", "+14Hz", "+2%"),   # Бауырсақ — ер дауысы
    "nar":  ("kk-KZ-DauletNeural", "+6Hz", "-6%"),
    "bear": ("kk-KZ-DauletNeural", "-22Hz", "-10%"),
    "wolf": ("kk-KZ-DauletNeural", "-10Hz", "-2%"),
    "ata":  ("kk-KZ-DauletNeural", "-14Hz", "-8%"),
    "hare": ("kk-KZ-AigulNeural", "+28Hz", "+8%"),
    "fox":  ("kk-KZ-AigulNeural", "+6Hz", "-4%"),
    "aje":  ("kk-KZ-AigulNeural", "-12Hz", "-8%"),
    "kid":  ("kk-KZ-AigulNeural", "+30Hz", "+0%"),
    "boy":  ("kk-KZ-DauletNeural", "+38Hz", "+4%"),
}


def env(path):
    """20 кадр/с дыбыс қаттылығы → '0'..'9' жолы (ерін қозғалысы үшін)."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "8000", "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    n = len(raw) // 2
    s = struct.unpack("<%dh" % n, raw[:n * 2])
    step = 400
    vals = []
    for i in range(0, n, step):
        c = s[i:i + step]
        if not c: break
        vals.append((sum(x * x for x in c) / len(c)) ** 0.5)
    mx = max(vals) if vals else 1
    return "".join(str(min(9, int(9 * (v / mx) ** 0.7))) for v in vals), n / 8000.0


LOUD = -13  # LUFS: үлкен залда да анық естілуі үшін (edge-tts шамамен −22 береді)


def loud(path):
    """Дыбысты қаттырақ қылу: loudnorm + шектегіш, шыңы −1 dBTP."""
    tmp = path + ".tmp.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-af", f"loudnorm=I={LOUD}:TP=-1.5:LRA=11,alimiter=limit=0.89", "-ar", "24000", "-ac", "1", "-b:a", "64k", tmp], check=True)
    os.replace(tmp, path)


async def one(key, voice, text, sem):
    import edge_tts
    path = os.path.join(OUT, key + ".mp3")
    vname, pitch, rate = V[voice]
    async with sem:
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text, vname, pitch=pitch, rate=rate).save(path)
                if os.path.getsize(path) > 1500:
                    print("ok ", key, flush=True)
                    return True
            except Exception as e:
                print("retry", key, e, flush=True)
                await asyncio.sleep(2 + attempt * 2)
    print("FAIL", key, flush=True)
    return False


async def main():
    os.makedirs(OUT, exist_ok=True)
    man = json.load(open(MAN)) if os.path.exists(MAN) else {}
    todo = []
    for k, (v, t) in T.items():
        h = hashlib.sha1((repr(V[v]) + t).encode()).hexdigest()[:12]
        if man.get(k, {}).get("h") != h or not os.path.exists(os.path.join(OUT, k + ".mp3")):
            todo.append((k, v, t, h))
    print(len(todo), "файл жасалады")
    sem = asyncio.Semaphore(4)
    res = await asyncio.gather(*(one(k, v, t, sem) for k, v, t, h in todo))
    for (k, v, t, h), ok in zip(todo, res):
        if ok:
            e, d = env(os.path.join(OUT, k + ".mp3"))
            man[k] = {"h": h, "e": e, "d": round(d, 2)}
    from concurrent.futures import ThreadPoolExecutor
    need = [k for k in T if k in man and man[k].get("n") != LOUD and os.path.exists(os.path.join(OUT, k + ".mp3"))]
    if need:
        print(len(need), "файл қаттырақ қылынады")
        with ThreadPoolExecutor(8) as ex:
            list(ex.map(lambda k: loud(os.path.join(OUT, k + ".mp3")), need))
        for k in need:
            e, d = env(os.path.join(OUT, k + ".mp3")); man[k].update({"e": e, "d": round(d, 2), "n": LOUD})
    for f in os.listdir(OUT):
        if f.endswith(".mp3") and f[:-4] not in T:
            os.remove(os.path.join(OUT, f)); man.pop(f[:-4], None)
    json.dump(man, open(MAN, "w"), ensure_ascii=False)
    narr = {k: {"v": v, "t": t, "d": man.get(k, {}).get("d", 3), "e": man.get(k, {}).get("e", "")} for k, (v, t) in T.items()}
    with open(os.path.join(ROOT, "js", "narr.js"), "w", encoding="utf-8") as f:
        f.write("// Автоматты түрде жасалды: tools/make_audio.py\nwindow.NARR = " + json.dumps(narr, ensure_ascii=False) + ";\n")
    print("js/narr.js жазылды")


if __name__ == "__main__":
    asyncio.run(main())
