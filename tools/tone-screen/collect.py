"""收集要篩的音檔清單：第 5–8 關 AI 候選、Freddy 真人錄音（校正）、第 2–4 關舊 AI 版（對照）。"""
import json, re, subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
FREDDY = Path("/workspace/recordings/freddy-l2-4-wav")
OLD_COMMIT = "43e6a56"
SYM = "ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙㄧㄨㄩㄚㄛㄜㄝㄞㄟㄠㄡ"


def expected_text(read):
    """念出來的文字 → 預期文字：兒歌只留逗號後；『參參』實際念『深深』。"""
    t = read
    if t and t[0] in SYM and "，" in t:
        t = t.split("，", 1)[1]
        split = "text_only"
    else:
        split = "whole"
    t = t.replace("參參", "深深")
    return t, split


def lines():
    return json.loads((REPO / "record-lines.json").read_text())


def ai_items():
    """第 5–8 關：每條 → candidates [{src, path, label}]（不含完整語境版）"""
    out = []
    for x in lines():
        if x["level"] < 5:
            continue
        text, split = expected_text(x["read"])
        cands = []
        for a in x["ai"]:
            if "完整語境" in a["label"]:
                continue
            p = REPO / a["src"]
            if p.exists():
                cands.append({"src": a["src"], "path": str(p), "label": a["label"]})
        out.append({"id": x["id"], "level": x["level"], "key": x["key"], "read": x["read"], "text": text,
                    "split": split, "source": x["source"], "reviewStatus": x.get("reviewStatus", ""),
                    "cands": cands})
    return out


def freddy_items():
    """第 2–4 關：真人錄音＋舊 AI 版（git 舊版；沒有就用 review 最佳候選）"""
    man = json.loads((FREDDY / "manifest.json").read_text())
    byid = {x["id"]: x for x in lines()}
    old = HERE / ".cache" / "old"
    old.mkdir(parents=True, exist_ok=True)
    out = []
    for it in man["items"]:
        if not it.get("recorded"):
            continue
        x = byid[it["id"]]
        text, split = expected_text(x["read"])
        old_path, old_from = None, None
        f = old / f"{it['id']}.mp3"
        if not f.exists():
            r = subprocess.run(["git", "show", f"{OLD_COMMIT}:audio/{x['key']}.mp3"], cwd=REPO, capture_output=True)
            if r.returncode == 0 and len(r.stdout) > 500:
                f.write_bytes(r.stdout)
        if f.exists() and f.stat().st_size > 500:
            old_path, old_from = str(f), "git"
        else:
            for a in x["ai"]:
                if a["src"].startswith("review/") and "完整語境" not in a["label"] and (REPO / a["src"]).exists():
                    old_path, old_from = str(REPO / a["src"]), a["src"]
                    break
        out.append({"id": it["id"], "level": x["level"], "key": x["key"], "read": x["read"], "text": text,
                    "split": split, "human": str(FREDDY / it["file"]), "old": old_path, "old_from": old_from})
    return out


if __name__ == "__main__":
    a, f = ai_items(), freddy_items()
    print(len(a), "AI 條；候選檔", sum(len(i["cands"]) for i in a), "；無檔", sum(1 for i in a if not i["cands"]))
    print(len(f), "真人；舊 AI", sum(1 for i in f if i["old"]), "（git", sum(1 for i in f if i["old_from"] == "git"), ")")
