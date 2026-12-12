"""用法：
  python screen.py calibrate        # 真人錄音（第 2–4 關 58 條）通過率＋舊 AI 版對照 → 報告段落
  python screen.py run              # 篩第 5–8 關 → ../../record-screen.json ＋ /tmp/xiyouji-level3/record-screen-report.md
"""
import sys, json, re
from pathlib import Path
import numpy as np
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from tonescreen import analyze, judge_tone, load_config, TCFG
import collect

F = TCFG["flags"]
RANK = {"OK": 0, "SUSPECT": 1, "BAD": 2}
TONE_NAME = {1: "第一聲（高平）", 2: "第二聲（上升）", 3: "第三聲（低）", 4: "第四聲（下降）"}
SHAPE_TONE = {"升": "像第二聲（上升）", "降": "像第四聲（下降）", "平": "是平的"}


def han_chars(text):
    return [c for c in text if "一" <= c <= "鿿" or c in "ㄅㄆㄇㄈㄚㄛㄧㄨ"]


def evaluate(r, text):
    """單一音檔的分析 → 判決 dict（verdict, reasons[], mismatch[], flags[]）"""
    V = {"verdict": "OK", "reasons": [], "mismatch": [], "flags": [], "high_reasons": []}
    def add(level, msg):
        if RANK[level] > RANK[V["verdict"]]:
            V["verdict"] = level
        V["reasons"].append((level, msg))
    chars = han_chars(text)
    if r.get("silent"):
        add("BAD", "音檔幾乎沒有聲音")
        return V
    base = r["base"]
    exp = r["exp"]
    n = len(exp)
    # ---- 發音（兩家 ASR）
    if base["verdict"] == "FAIL":
        wrong = []
        for i in range(n):
            if all(r["kinds"][k][i] in ("wrong", "missing") for k in r["kinds"]):
                wrong.append(chars[i] if i < len(chars) else "?")
        add("BAD", "兩個語音辨識都沒聽出「" + "".join(wrong[:4]) + "」" if wrong else "兩個語音辨識都聽不懂這句，可能念錯")
    else:
        perfect = True
        for k in r["kinds"]:
            ks = [x for x, e in zip(r["kinds"][k], exp) if not e.symbol]
            if any(x in ("wrong", "missing") for x in ks):
                perfect = False
                bad = [chars[i] for i, x in enumerate(r["kinds"][k]) if x in ("wrong", "missing") and i < len(chars)]
                add("SUSPECT", f"{'Whisper' if k=='whisper' else 'Breeze'} 語音辨識聽不出「{''.join(bad)}」")
            elif any(x in ("tone_diff", "loose_tone_diff") for x in ks):
                perfect = False
                bad = [chars[i] for i, x in enumerate(r["kinds"][k]) if x in ("tone_diff", "loose_tone_diff") and i < len(chars)]
                add("SUSPECT", f"語音辨識把「{''.join(bad)}」聽成不同聲調")
            elif any(x == "loose" for x in ks):
                perfect = False
                bad = [chars[i] for i, x in enumerate(r["kinds"][k]) if x == "loose" and i < len(chars)]
                add("SUSPECT", f"語音辨識把「{''.join(bad)}」聽成相近的音（捲舌／平舌等），勉強通過")
        if base["verdict"] == "SUSPECT" and not any(l == "SUSPECT" for l, _ in V["reasons"]):
            add("SUSPECT", "語音辨識結果有疑慮")
        if r["trunc"] and any(r["trunc"].values()):
            add("SUSPECT", "語音辨識出現重複幻覺，可能多唸或有雜音")
    # ---- 聲調
    sy = r["sylls"]
    judged, bad, high = [], [], []
    want = [i for i, e in enumerate(exp) if not e.symbol and not e.any_tone]
    for i in want:
        s = sy.get(i)
        if not s or s["c"] is None or not s["seg_ok"]:
            continue
        st, cf, shape = judge_tone(s["c"], exp[i].tones)
        if st == "unknown":
            continue
        judged.append(i)
        if st == "bad":
            m = {"char": chars[i] if i < len(chars) else "?", "idx": i, "expected": sorted(t for t in exp[i].tones if t in (1, 2, 3, 4)),
                 "shape": shape, "conf": cf, "slope": round(s["c"]["slope"], 1), "level": round(s["c"]["level"], 1)}
            bad.append(m)
            if cf == "high":
                high.append(m)
    V["mismatch"] = bad
    cov = len(judged) / len(want) if want else 1.0
    V["coverage"] = round(cov, 2)
    def desc(m):
        exps = "或".join(TONE_NAME[t] for t in m["expected"])
        return f"「{m['char']}」的音高走向{SHAPE_TONE[m['shape']]}，應該是{exps}"
    if len(high) >= 2 or (len(judged) >= 2 and len(bad) >= 2 and len(bad) / len(judged) >= F["bad_ratio"]):
        add("BAD", "多個字聲調不對：" + "；".join(desc(m) for m in (high if len(high) >= 2 else bad)[:3]))
    elif bad:
        add("SUSPECT", "聲調有疑慮：" + "；".join(desc(m) for m in bad[:2]))
    if want and not bad:
        if not sy:
            add("SUSPECT", "切不出每個字的位置，聲調沒辦法檢查")
        elif cov < F["min_coverage"]:
            add("SUSPECT", f"只有 {len(judged)}／{len(want)} 個字能量到聲調，其餘切分不確定")
    if not want and n and all(e.symbol or e.any_tone for e in exp):
        add("SUSPECT", "全是輕聲／符號，聲調沒辦法檢查")
    # 單字
    if n == 1:
        ok1 = all(all(x == "exact" for x in r["kinds"][k]) for k in r["kinds"]) and judged and not bad
        if not ok1:
            add("SUSPECT", "只有一個字，語音辨識和聲調都不夠可靠")
    # ---- 其他旗標
    g = r.get("glob", {})
    if g:
        if n >= F["min_syl_for_global"]:
            if g["range"] < F["range_min"]:
                V["flags"].append("flat"); add("SUSPECT", "整句音高起伏太小，聽起來可能很平板")
            if g["range"] > F["range_max"]:
                V["flags"].append("wide"); add("SUSPECT", "整句音高起伏太大")
            if g.get("rate", 0) > F["rate_max"]:
                V["flags"].append("fast"); add("SUSPECT", "語速比真人快很多")
            if g.get("rate", 99) < F["rate_min"]:
                V["flags"].append("slow"); add("SUSPECT", "語速比真人慢很多")
            if sum(1 for x in g.get("gaps", []) if x >= F["gap_sec"]) > g.get("n_punct", 0):
                V["flags"].append("gap"); add("SUSPECT", "句中有不該有的停頓")
            if g.get("max_jump", 0) > F["jump_max"]:
                V["flags"].append("jump"); add("SUSPECT", "相鄰兩字之間音高跳太多")
        for side, lab in (("head_db", "開頭"), ("tail_db", "結尾")):
            if g.get(side, -99) > F["cut_db_bad"]:
                V["flags"].append("cut"); add("BAD", f"{lab}像被切掉了")
            elif g.get(side, -99) > F["cut_db_suspect"]:
                V["flags"].append("cut"); add("SUSPECT", f"{lab}可能被切到")
    if V["verdict"] == "OK":
        V["reasons"].append(("OK", "兩個語音辨識都唸對，每個字的聲調都相符，沒有異常"))
    return V


def reason_line(V):
    lv = V["verdict"]
    rs = [m for l, m in V["reasons"] if l == lv] or [m for l, m in V["reasons"]]
    rs = list(dict.fromkeys(rs))
    return "；".join(rs[:2])


def run_item(path, text, split, voice, cfg):
    r = analyze(path, text, split, voice, cfg)
    return r, evaluate(r, text)


def calibrate(cfg):
    out = {}
    lines = []
    for which, voice in (("human", "m"), ("old", "f")):
        nj = nok = nbad = nhigh = nun = 0
        vc = {"OK": 0, "SUSPECT": 0, "BAD": 0}
        total = 0
        per = {}
        for it in collect.freddy_items():
            p = it[which]
            if not p:
                continue
            r, V = run_item(p, it["text"], it["split"], voice, cfg)
            vc[V["verdict"]] += 1
            total += 1
            per[it["id"]] = V["verdict"]
            if "sylls" in r:
                for i, s in r["sylls"].items():
                    e = r["exp"][i]
                    if e.symbol or e.any_tone or s["c"] is None or not s["seg_ok"]:
                        nun += 1; continue
                    st, cf, _ = judge_tone(s["c"], e.tones)
                    if st == "unknown":
                        continue
                    nj += 1; nok += st == "ok"; nbad += st == "bad"; nhigh += cf == "high"
        out[which] = {"files": total, "verdicts": vc, "syl_judged": nj, "syl_pass": round(nok / max(nj, 1), 3),
                      "syl_bad": nbad, "syl_high": nhigh, "syl_unjudged": nun, "per": per}
    return out


def main_run(cfg):
    items = collect.ai_items()
    rec = {}
    for it in items:
        text = it["text"]
        best = None
        res = []
        for c in it["cands"]:
            r, V = run_item(c["path"], text, it["split"], "f", cfg)
            n_issue = len(V["mismatch"]) + len(V["flags"]) + sum(1 for l, _ in V["reasons"] if l != "OK")
            sc = np.mean(list(r.get("scores", {}).values()) or [0])
            res.append((RANK[V["verdict"]], n_issue, -sc, c, r, V))
        if not res:
            rec[it["id"]] = {"verdict": "BAD", "reason": "還沒有 AI 錄音，遊戲目前用手機語音", "chosen": None,
                             "asr_whisper": None, "asr_breeze": None, "tone_mismatch": [], "flags": ["no_audio"]}
            continue
        res.sort(key=lambda x: x[:3])
        _, _, _, c, r, V = res[0]
        hint = "" if len(res) == 1 else f"（{len(res)} 個候選取最好）"
        rec[it["id"]] = {"verdict": V["verdict"], "reason": reason_line(V), "chosen": c["src"],
                         "asr_whisper": r.get("asr", {}).get("whisper"), "asr_breeze": r.get("asr", {}).get("breeze"),
                         "tone_mismatch": V["mismatch"], "flags": V["flags"], "coverage": V.get("coverage"),
                         "all_reasons": [m for l, m in V["reasons"]]}
        print(it["id"], it["read"], V["verdict"], reason_line(V), flush=True)
    return items, rec


if __name__ == "__main__":
    cfg = load_config()
    cmd = sys.argv[1] if len(sys.argv) > 1 else "run"
    if cmd == "calibrate":
        o = calibrate(cfg)
        json.dump(o, open(HERE / "calibration.json", "w"), ensure_ascii=False, indent=1)
        for k, v in o.items():
            print(k, {a: b for a, b in v.items() if a != "per"})
    else:
        items, rec = main_run(cfg)
        json.dump(rec, open(HERE.parent.parent / "record-screen.json", "w"), ensure_ascii=False, indent=1)
