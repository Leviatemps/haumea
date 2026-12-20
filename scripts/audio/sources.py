"""Fetch the CC0 source recordings. Rendering requires Python, scipy, numpy and FFmpeg."""
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import urllib.request

CACHE = Path("audio-sources")
OUT = Path(__file__).resolve().parents[2] / "public/assets/audio"
FILES = json.loads(Path(__file__).with_suffix('.json').read_text(encoding="utf-8"))


def download(pair):
    target, info = pair
    path = CACHE / target
    if path.exists():
        data = path.read_bytes()
    else:
        with urllib.request.urlopen(info["url"], timeout=100) as response:
            data = response.read()
    if hashlib.sha256(data).hexdigest() != info['sha256']:
        raise ValueError(f"{target} a changé. Vérifier la source et sa licence avant utilisation.")
    if not path.exists():
        path.write_bytes(data)
    print(target, len(data))


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(download, FILES.items()))
