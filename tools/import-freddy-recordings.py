#!/usr/bin/env python3
"""把 Freddy 自錄的 wav 轉成遊戲用 mp3（audio/<key>.mp3），並做技術檢查＋ASR 比對。可重跑。
用法（用 pron-check 的 venv 才有 ASR）：
  tools/pron-check/.venv/bin/python tools/import-freddy-recordings.py [--src DIR] [--report-dir DIR] [--report NAME] [--title TITLE] [--no-asr] [--no-write]
只標記、不拒收（真人錄音）。不呼叫 ElevenLabs；原始 wav 不進 repo。"""
import argparse, json, re, subprocess, sys, statistics
from pathlib import Path
import numpy as np

REPO = Path(__file__).resolve().parent.parent
TARGET_I, TARGET_TP = -19.0, -2.0
SR = 44100


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def decode(path, sr=SR):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"],
                       capture_output=True)
    return np.frombuffer(p.stdout, dtype=np.float32)


def db(x):
    return 20 * np.log10(max(float(x), 1e-9))


def lufs(path):
    r = run(["ffmpeg", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"])
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None


def active_rms_db(y, sr=SR):
    """10ms 框，取 > -50 dBFS 的框的 RMS（dB）。"""
    n = int(sr * 0.01)
    k = len(y) // n
    fr = y[:k * n].reshape(k, n)
    rms = np.sqrt((fr ** 2).mean(1))
    act = rms > 10 ** (-50 / 20)
    if not act.any():
        return -99.0, 0.0
    return db(np.sqrt((fr[act] ** 2).mean())), float(act.sum() * 0.01)


def tech(y):
    pk = float(np.abs(y).max()) if len(y) else 0
    arms, voiced = active_rms_db(y)
    n = int(SR * 0.02)
    head, tail = y[:n], y[-n:]
    h = db(np.sqrt((head ** 2).mean())) - arms
    t = db(np.sqrt((tail ** 2).mean())) - arms
    return {"dur": round(len(y) / SR, 3), "peak_db": round(db(pk), 1), "active_rms_db": round(arms, 1),
            "voiced_s": round(voiced, 2), "clip_ratio": float((np.abs(y) >= 0.99).mean()),
            "head_rel_db": round(h, 1), "tail_rel_db": round(t, 1)}


def flags_tech(t, lu):
    f = []
    if t["clip_ratio"] > 0.0005: f.append("削波")
    if t["voiced_s"] < 0.12: f.append("無聲")
    if t["head_rel_db"] > -25 or t["tail_rel_db"] > -25: f.append("被切")
    if t["active_rms_db"] < -38 or (lu is not None and t["dur"] >= 0.6 and lu < -36): f.append("太小聲")
    if t["peak_db"] > -0.5 and t["clip_ratio"] > 0.0001: f.append("太大聲")
    return f


def ref_short_rms():
    """現有遊戲單字音檔的有聲段 RMS 中位數，當作短音的目標。"""
    vals = []
    for w in ["小龍", "大象", "木頭", "鼻子", "佛祖", "葡萄", "阿公", "盤子", "飛機", "悟空", "螃蟹", "房子", "烏鴉", "包包"]:
        p = REPO / "audio" / f"{w}.mp3"
        if p.exists():
            y = decode(p)
            if len(y) > SR * 0.3:
                vals.append(active_rms_db(y)[0])
    return statistics.median(vals) if vals else -22.0


def convert(src, dst, short_target):
    y = decode(src)
    dur = len(y) / SR
    tmp = Path("/tmp/_frd_norm.wav")
    if dur >= 0.6:
        r = run(["ffmpeg", "-nostats", "-i", str(src), "-af", f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:print_format=json", "-f", "null", "-"])
        j, _ = json.JSONDecoder().raw_decode(r.stderr[r.stderr.rindex("{\n"):])
        af = (f"loudnorm=I={TARGET_I}:TP={TARGET_TP}:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
              f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
        method = "loudnorm2pass"
    else:
        arms, _ = active_rms_db(y)
        gain = short_target - arms
        pk = db(np.abs(y).max())
        gain = min(gain, TARGET_TP - pk)  # 峰值不超過 -2 dBFS
        af = f"volume={gain:.2f}dB"
        method = f"rms{gain:+.1f}dB"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(src), "-af", af + f",aresample={SR}", "-ac", "1", str(tmp)])
    z = decode(tmp)
    # loudnorm 輸出可能是 192k；已重採樣。若峰值超過 -2，線性壓低到 -2。
    pk = db(np.abs(z).max())
    extra = ""
    if pk > TARGET_TP + 0.05:
        extra = f",volume={TARGET_TP - pk:.2f}dB"
        method += f"+peakfix{TARGET_TP - pk:.1f}"
    if dst is not None:
        run(["ffmpeg", "-y", "-v", "error", "-i", str(tmp), "-af", f"apad=pad_dur=0.1{extra}", "-ar", str(SR), "-ac", "1",
             "-c:a", "libmp3lame", "-b:a", "64k", str(dst)])
    return method


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default="/workspace/recordings/freddy-l2-4-wav")
    ap.add_argument("--report-dir", default="/tmp/xiyouji-level3")
    ap.add_argument("--report", default="record-l24-check", help="報告檔名（不含副檔名）")
    ap.add_argument("--title", default="Freddy 自錄第 2–4 關 58 條")
    ap.add_argument("--no-asr", action="store_true")
    ap.add_argument("--no-write", action="store_true")
    a = ap.parse_args()
    src = Path(a.src)
    man = json.load(open(src / "manifest.json"))
    items = [i for i in man["items"] if i.get("recorded")]
    st = ref_short_rms()
    print(f"{len(items)} 條；短音目標有聲 RMS {st:.1f} dBFS")
    rows = []
    for it in items:
        wav = src / it["file"]
        y = decode(wav)
        t = tech(y)
        lu0 = lufs(wav)
        dst = REPO / "audio" / f"{it['key']}.mp3"
        ok, method = True, ""
        try:
            method = convert(wav, None if a.no_write else dst, st)
        except Exception as e:
            ok, method = False, f"轉檔失敗 {e}"
        lu1 = lufs(dst) if (ok and not a.no_write and dst.exists()) else None
        z = decode(dst) if (ok and not a.no_write and dst.exists()) else None
        row = {"id": it["id"], "level": it["level"], "key": it["key"], "tech": t, "lufs_before": lu0, "lufs_after": lu1,
               "peak_after_db": round(db(np.abs(z).max()), 1) if z is not None else None,
               "dur_after": round(len(z) / SR, 2) if z is not None else None,
               "method": method, "converted": ok, "flags": flags_tech(t, lu0), "abs_path": str(wav)}
        rows.append(row)
        print(it["id"], it["key"], method, row["flags"])
    if not a.no_asr:
        asr_check(rows)
    write_report(rows, Path(a.report_dir), a.report, a.title)


def asr_check(rows):
    sys.path.insert(0, str(REPO / "tools" / "pron-check"))
    from pron_check.cli import run_items
    from pron_check.score import load_config
    cfg = load_config(None)
    its, meta = [], {}
    for r in rows:
        key = r["key"]
        split, text, judge = "whole", key, True
        if re.match(r"^[\u3105-\u312f]{3}，", key):
            split, text = "text_only", key.split("，", 1)[1]
        text_c = re.sub(r"[，。！？、～—]", "", text)
        if re.fullmatch(r"[\u3105-\u312f]+", key) or key == "噢" or len(text_c) <= 1:
            judge = False
        meta[r["id"]] = judge
        its.append({"id": r["id"], "text": text_c if text_c else key, "split": split, "abs_path": r["abs_path"], "set": "adhoc"})
    res = run_items(its, cfg)
    for r in rows:
        x = res[r["id"]]
        d = x.get("detail", {})
        w, b = d.get("asr_whisper", {}), d.get("asr_breeze", {})
        r["asr"] = {"whisper": w.get("text"), "breeze": b.get("text"),
                    "whisper_score": w.get("score"), "breeze_score": b.get("score"), "verdict": x["verdict"]}
        r["asr_judged"] = meta[r["id"]]
        if "參參" in r["key"]:
            blob = (w.get("text") or "") + (b.get("text") or "")
            r["note"] = "念成「深深」(ㄕㄣ)" if re.search("深|身|神|绅|紳|申", blob) else ("念成「參」(ㄘㄣ)" if re.search("參|参|餐|蠶", blob) else "參／深 不確定")
        if meta[r["id"]] and w and b and w["score"] < 0.4 and b["score"] < 0.4:
            r["flags"].append("疑似別句")


def write_report(rows, outdir, name="record-l24-check", title="Freddy 自錄第 2–4 關 58 條"):
    outdir.mkdir(parents=True, exist_ok=True)
    (outdir / f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1))
    L = [f"# {title}：技術檢查（自動產生）", "",
         "只標記、不拒收。旗標：削波／無聲／被切／疑似別句／太小聲／太大聲。ASR 不可靠的單字／單符號只記逐字稿、不判定（判定欄「—」）。", "",
         "| id | key | 時長 s | 峰值 dBFS | LUFS 前→後 | 轉後峰值 | 旗標 | whisper | breeze | 分數(w/b) |", "|---|---|---|---|---|---|---|---|---|---|"]
    for r in rows:
        t = r["tech"]; a = r.get("asr", {})
        sc = f"{a.get('whisper_score')}/{a.get('breeze_score')}" if r.get("asr_judged") else "—"
        L.append(f"| {r['id']} | {r['key']} | {t['dur']} | {t['peak_db']} | {r['lufs_before']}→{r['lufs_after']} | {r['peak_after_db']} | "
                 f"{'、'.join(r['flags']) or '無'}{('；'+r['note']) if r.get('note') else ''} | {a.get('whisper') or ''} | {a.get('breeze') or ''} | {sc} |")
    L += ["", "## 有旗標的", ""]
    fl = [r for r in rows if r["flags"]]
    for r in fl:
        a = r.get("asr", {})
        L.append(f"- {r['id']} 「{r['key']}」：{'、'.join(r['flags'])}（時長 {r['tech']['dur']}s，頭 {r['tech']['head_rel_db']}／尾 {r['tech']['tail_rel_db']} dB，whisper：{a.get('whisper')}；breeze：{a.get('breeze')}）")
    if not fl: L.append("（無）")
    fail = [r for r in rows if not r["converted"]]
    L += ["", f"轉檔：{len(rows)-len(fail)}/{len(rows)} 成功。"]
    (outdir / f"{name}.md").write_text("\n".join(L))
    print("\n".join(L[-(len(fl) + 6):]))


if __name__ == "__main__":
    main()
