"""對所有待篩音檔跑兩家 ASR（結果快取在 pron-check/.cache/asr）。"""
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "pron-check")); sys.path.insert(0, str(HERE))
from pron_check.score import load_config
from pron_check import asr
import collect

cfg = load_config()
paths = [c["path"] for i in collect.ai_items() for c in i["cands"]]
for f in collect.freddy_items():
    paths += [f["human"]] + ([f["old"]] if f["old"] else [])
paths = list(dict.fromkeys(paths))
print(len(paths), "檔", flush=True)
for m in ("whisper", "breeze"):
    asr.run_model(m, paths, cfg, log=lambda s: print(s, flush=True))
print("done")
