"""逐音節聲調＋整句韻律檢查（輔助；拿不準就判 SUSPECT）。重用 pron_check 的 ASR 對齊與給分。"""
import sys, json
from pathlib import Path
import numpy as np
from scipy.signal import medfilt
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "pron-check")); sys.path.insert(0, str(HERE))
from pron_check.score import load_config, check_item, build_expected, _han_times
from pron_check.audio import load_audio
from pron_check.pinyin_utils import text_to_syllables, align
from pron_check import asr as ASR

SR = 16000
TCFG = json.loads((HERE / "config.json").read_text())


def f0_st(y, voice):
    """回傳 t, st（半音；無聲＝nan），已修八度跳躍、中值平滑。"""
    import parselmouth
    lo, hi = (100, 500) if voice == "f" else (65, 330)
    snd = parselmouth.Sound(y.astype(np.float64), sampling_frequency=SR)
    p = snd.to_pitch_ac(time_step=0.01, pitch_floor=lo, pitch_ceiling=hi, very_accurate=False,
                        octave_jump_cost=0.6, voicing_threshold=0.5)
    f = p.selected_array["frequency"].copy()
    t = p.xs()
    st = np.full(len(f), np.nan)
    v = f > 0
    st[v] = 12 * np.log2(f[v] / 100.0)
    # 逐段（連續有聲）修八度跳：相鄰差 > 7 半音就整體 ±12
    idx = np.where(v)[0]
    for a, b in zip(idx[:-1], idx[1:]):
        if b - a <= 3:
            d = st[b] - st[a]
            if abs(d) > 7:
                st[b] -= 12 * round(d / 12)
    # 中值平滑（3 點）
    idx = np.where(~np.isnan(st))[0]
    if len(idx) >= 5:
        st[idx] = medfilt(st[idx], 3)
    return t, st


def energy_db(y):
    n, h = 400, 160
    if len(y) < n:
        return np.array([0.0]), np.array([-90.0])
    fr = np.lib.stride_tricks.sliding_window_view(y, n)[::h]
    r = np.sqrt((fr ** 2).mean(axis=1) + 1e-12)
    return (np.arange(len(r)) * h + n / 2) / SR, 20 * np.log10(r)


def get_asr(path, cfg):
    return {m: ASR.run_model(m, [path], cfg, log=lambda s: None)[path] for m in ("whisper", "breeze")}


def segment(exp, scores_alns, cfg, nframes_t, edb):
    """用 ASR 字級時間戳切每個預期音節 → {i: (t0,t1)}；並回傳切分可信度資訊。"""
    spans = {}
    for k, (a, hyp, r) in scores_alns.items():
        ht = _han_times(r)
        if len(ht) != len(hyp):
            spans[k] = None
            continue
        sp = {}
        for i, (e, h, cr, kind) in enumerate(a["per"]):
            if h is None or e.symbol:
                continue
            j = next(q for q, x in enumerate(hyp) if x is h)
            sp[i] = (ht[j]["start"], ht[j]["end"], kind)
        spans[k] = sp
    return spans


def snap_boundaries(spans, order, et, edb):
    """相鄰音節交界：取兩者交界中點，在 ±0.07 秒內貼到能量最低點。回傳 {i:(t0,t1)}"""
    out = {}
    ids = [i for i in order if i in spans]
    for n, i in enumerate(ids):
        s, e, _ = spans[i]
        out[i] = [s, e]
    for a, b in zip(ids[:-1], ids[1:]):
        if b == a + 1 or True:
            mid = (out[a][1] + out[b][0]) / 2
            m = (et >= mid - 0.07) & (et <= mid + 0.07)
            if m.any():
                mid = float(et[m][np.argmin(edb[m])])
            out[a][1] = mid
            out[b][0] = mid
    return out


def contour(t, st, t0, t1, ref):
    m = (t >= t0) & (t <= t1) & ~np.isnan(st)
    if m.sum() < TCFG["min_voiced_frames"]:
        return None
    tt, ss = t[m], st[m] - ref
    n = len(tt)
    k = int(n * TCFG["trim_frac"])
    if n - 2 * k >= 4:
        tt, ss = tt[k:n - k], ss[k:n - k]
    pts = np.interp(np.linspace(tt[0], tt[-1], 5), tt, ss)
    return {"pts": pts, "start": float(pts[:2].mean()), "end": float(pts[3:].mean()),
            "slope": float(pts[3:].mean() - pts[:2].mean()), "level": float(pts.mean()),
            "range": float(pts.max() - pts.min()), "minpos": int(np.argmin(pts)), "maxpos": int(np.argmax(pts)),
            "dip": float(pts[[0, 4]].mean() - pts.min()), "n": int(m.sum())}


def _inside(c, box):
    return all(box[f][0] <= c[f] <= box[f][1] for f in box)


def judge_tone(c, tones, T=None):
    """依輪廓判斷與預期聲調集合是否相符。回傳 (status, conf, shape)
    status: ok / bad / unknown；conf: 'high'|'low'（bad 的把握）。
    閾值是「容忍盒」，由 Freddy 真人錄音校正（見 config.json 與 README）。"""
    T = T or TCFG
    cand = [x for x in tones if x in (1, 2, 3, 4)]
    if not cand:
        return "unknown", None, ""
    s = c["slope"]
    shape = "升" if s >= T["shape_rise"] else ("降" if s <= T["shape_fall"] else "平")
    if any(_inside(c, T["mild"][str(x)]) for x in cand):
        return "ok", None, shape
    strong = all(not _inside(c, T["strong"][str(x)]) for x in cand)
    return "bad", ("high" if strong else "low"), shape


def global_feats(out, text, ref, y):
    t, st, et, edb, sylls = out["t"], out["st"], out["et"], out["edb"], out["sylls"]
    g = {}
    v = st[~np.isnan(st)]
    g["range"] = float(np.percentile(v, 90) - np.percentile(v, 10)) if len(v) > 10 else 0.0
    thr = edb.max() - 30
    sp = np.where(edb > thr)[0]
    if len(sp) == 0:
        return g
    t0, t1 = et[sp[0]], et[sp[-1]]
    g["speech_sec"] = float(t1 - t0 + 0.025)
    g["rate"] = out["n_syl"] / g["speech_sec"]
    # 句中靜音（含逗號處）
    gaps, cur = [], None
    for k in range(sp[0], sp[-1] + 1):
        if edb[k] <= thr:
            cur = k if cur is None else cur
        elif cur is not None:
            gaps.append((et[k] - et[cur]) if k > cur else 0); cur = None
    g["gaps"] = [round(x, 2) for x in gaps if x >= 0.15]
    g["n_punct"] = sum(1 for ch in text[:-1] if ch in "，。！？、")
    g["max_gap"] = max([x for x in gaps] or [0.0])
    # 音節間跳躍
    jumps = []
    ids = sorted(i for i in sylls if sylls[i]["c"] is not None and sylls[i]["seg_ok"])
    for a, b in zip(ids[:-1], ids[1:]):
        if b == a + 1:
            jumps.append(abs(sylls[b]["c"]["start"] - sylls[a]["c"]["end"]))
    g["max_jump"] = float(max(jumps)) if jumps else 0.0
    last = [i for i in sorted(sylls) if sylls[i]["c"] is not None]
    g["final_end"] = float(sylls[last[-1]]["c"]["end"]) if last else None
    # 開頭／結尾被切：頭尾 20ms 的能量相對最大值
    n = int(0.02 * SR)
    g["head_db"] = float(20 * np.log10(np.sqrt((y[:n] ** 2).mean()) + 1e-9) - edb.max())
    g["tail_db"] = float(20 * np.log10(np.sqrt((y[-n:] ** 2).mean()) + 1e-9) - edb.max())
    return g


def analyze(path, text, split, voice, cfg, asr_res=None, key_raw=None):
    y = load_audio(path, SR)
    out = {"path": str(path), "duration": round(len(y) / SR, 2)}
    if len(y) < SR * 0.1 or float(np.max(np.abs(y))) < 1e-3:
        out["silent"] = True
        return out
    asr_res = asr_res or get_asr(path, cfg)
    item = {"text": text, "split": split, "abs_path": str(path)}
    base = check_item(item, asr_res, cfg, y=y)
    exp = build_expected(item)
    out["pron"] = {"verdict": base["verdict"], "reasons": base["reasons"]}
    out["asr"] = {k: r["text"] for k, r in asr_res.items()}
    out["n_syl"] = len(exp)
    det = base["detail"]
    out["scores"] = {k: det[f"asr_{k}"]["score"] for k in asr_res if f"asr_{k}" in det}
    free = split == "text_only"
    # 對齊（與 check_item 相同方式）
    alns = {}
    S = cfg["score"]
    for k, r in asr_res.items():
        hyp = text_to_syllables(r["text"])
        lim = len(exp) * S["hallucination_len_factor"] + 3
        trunc = len(hyp) > lim
        if trunc:
            hyp = hyp[:lim]
        alns[k] = (align(exp, hyp, cfg, free), hyp, r)
        out.setdefault("trunc", {})[k] = trunc
    # 每家 ASR 每音節的 kind
    out["kinds"] = {k: [p[3] for p in a["per"]] for k, (a, h, r) in alns.items()}
    out["heard"] = {k: [(p[1]["pinyin"] if p[1] else None) for p in a["per"]] for k, (a, h, r) in alns.items()}

    t, st = f0_st(y, voice)
    et, edb = energy_db(y)
    out["t"], out["st"], out["et"], out["edb"] = t, st, et, edb
    spans = segment(exp, alns, cfg, t, edb)
    out["spans_raw"] = {k: (None if v is None else {i: tuple(x[:2]) for i, x in v.items()}) for k, v in spans.items()}
    order = list(range(len(exp)))
    # 基準 F0 中位數：從第一個文字音節起
    firsts = [min(x[0] for x in v.values()) for v in spans.values() if v]
    t_start = max(0.0, min(firsts) - 0.05) if firsts else 0.0
    mm = (t >= t_start) & ~np.isnan(st)
    if mm.sum() < 8:
        out["silent"] = True
        return out
    ref = float(np.median(st[mm]))
    out["ref_hz"] = round(100 * 2 ** (ref / 12), 1)
    out["ref"] = ref
    # 音節切分：兩家都有時間戳才算「切分可靠」；兩家中點差距過大 → 該音節不確定
    sylls = {}
    ok_models = [k for k, v in spans.items() if v]
    seg_note = ""
    if not ok_models:
        seg_note = "ASR 字數與預期不符，切不出音節"
    best = None
    if ok_models:
        best = max(ok_models, key=lambda k: (out["scores"].get(k, 0), k == "whisper"))
        sp = {i: v for i, v in spans[best].items()}
        snapped = snap_boundaries(sp, order, et, edb)
        for i, (a0, a1) in snapped.items():
            e = exp[i]
            conf = True
            for k in ok_models:
                if k != best and i in spans[k]:
                    m1 = (sp[i][0] + sp[i][1]) / 2
                    m2 = (spans[k][i][0] + spans[k][i][1]) / 2
                    if abs(m1 - m2) > TCFG["seg_agree_sec"]:
                        conf = False
                elif k != best:
                    conf = False
            c = contour(t, st, a0 - 0.02, a1 + 0.02, ref)
            sylls[i] = {"label": e.label, "span": (round(a0, 2), round(a1, 2)), "seg_ok": conf, "c": c,
                        "kind": {k: out["kinds"][k][i] for k in out["kinds"]}}
    out["sylls"] = sylls
    out["glob"] = global_feats(out, text, ref, y)
    out["exp"] = exp
    out["seg_note"] = seg_note
    out["best"] = best
    out["base"] = base
    return out
