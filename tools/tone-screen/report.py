"""產生 /tmp/xiyouji-level3/record-screen-report.md"""
import json, collections
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
L = json.loads((REPO / "record-lines.json").read_text())
S = json.loads((REPO / "record-screen.json").read_text())
C = json.loads((HERE / "calibration.json").read_text())
T = json.loads((HERE / "config.json").read_text())
cnt = collections.defaultdict(collections.Counter)
for x in L:
    if x["level"] >= 5:
        cnt[x["level"]][S[x["id"]]["verdict"]] += 1
h, o = C["human"], C["old"]
same = sum(1 for k, v in h["per"].items() if o["per"].get(k) == v)
out = ["# 錄音清單篩選報告（tone-screen，v1.4.34-test）", "",
 "## 方法", "- 對象：第 5–8 關 145 條（第 2–4 關 58 條 Freddy 已錄完）。未接入的取 review/ 的最佳候選（排除「完整語境版」），第 8 關只有 L8-01~05 有 AI 候選，其餘 29 條沒有 AI 錄音一律 BAD。",
 "- 發音：沿用 pron_check 兩家 ASR（Whisper medium、Breeze-ASR-25）對齊給分；參參→念「深深」；兒歌只比逗號後文字。",
 "- 聲調：ASR 字級時間戳＋能量低點切音節（兩家時間差 >0.22 秒的音節視為切分不確定），parselmouth F0→半音（相對整句中位數）→5 點輪廓（斜率、高低）→容忍盒。輕聲、注音符號、單音段不判。",
 "- 其他旗標：音高起伏過小／過大、語速、句中停頓、相鄰字音高跳躍、頭尾被切。",
 "- 判決：BAD＝無檔／無聲／被切／ASR FAIL／≥2 個高信心聲調不符（或不符比例 ≥40%）；SUSPECT＝任何 ASR 異議、聲調不符、旗標、切分不確定（涵蓋不足 60%）、單字；OK＝全部乾淨。拿不準一律 SUSPECT。",
 "", "## 各關結果", "", "| 關 | OK | SUSPECT | BAD |", "|---|---|---|---|"]
tot = collections.Counter()
for lv in (5, 6, 7, 8):
    c = cnt[lv]; tot.update(c)
    out.append(f"| 第 {lv} 關 | {c['OK']} | {c['SUSPECT']} | {c['BAD']} |")
out.append(f"| 合計 | {tot['OK']} | {tot['SUSPECT']} | {tot['BAD']} |")
out.append(f"\n需要錄（SUSPECT＋BAD）＝**{tot['SUSPECT']+tot['BAD']} 條**；不用錄（OK）＝{tot['OK']} 條。")
out += ["", "## 校正結果（誠實版）", "",
 f"- Freddy 真人錄音 58 條：逐音節聲調通過率 **{h['syl_pass']*100:.1f}%**（可判 {h['syl_judged']} 個音節，另有 {h['syl_unjudged']} 個因切分不確定／輕聲等沒判；高信心不符 {h['syl_high']} 個）。目標 ≥90% 達成。",
 f"- 同一批句子的舊 AI 版（第 2–4 關，git {'43e6a56'} 的 audio 或 review 最佳候選）：聲調通過率 {o['syl_pass']*100:.1f}%（可判 {o['syl_judged']}；高信心不符 {o['syl_high']}）。",
 f"- 整句判決：真人 OK {h['verdicts']['OK']}／SUSPECT {h['verdicts']['SUSPECT']}／BAD {h['verdicts']['BAD']}；舊 AI OK {o['verdicts']['OK']}／SUSPECT {o['verdicts']['SUSPECT']}／BAD {o['verdicts']['BAD']}。兩邊同判決的有 {same}/58。",
 f"- **結論：聲調檢查區分力有限。** 真人被判 OK 的比例（{h['verdicts']['OK']/58*100:.0f}%）和 AI 版（{o['verdicts']['OK']/58*100:.0f}%）幾乎一樣；單音節聲調不符的比例 AI 略高（12% vs 7%），高信心不符 AI 較多（{o['syl_high']} vs {h['syl_high']}），有一點訊號但不夠強到單獨當證據。AI 與真人語速相近（AI 有聲時間約為真人的 0.93 倍，中位數）。",
 "- 真人錄音自己也有 BAD（9 條）：全是單字／人名（呼、哈、雞、鼓、火車、呼嚕嚕的呼…）ASR 聽不出，或自動切頭尾。表示 **ASR 對單字和人名不可靠**，這類的 BAD 不代表 AI 一定念錯，只代表沒辦法驗證。",
 "", "## 可靠度評估",
 "- 可信：缺檔（第 8 關 29 條沒有 AI 錄音）；兩家 ASR 都乾淨且聲調全符的 OK（很保守，但 OK 不代表音調自然）；兩家都聽不出某字的 BAD（長句）。",
 "- 不太可信：單字詞、人名（呼嚕嚕、水水、沙沙）、兒歌（單音段 ASR 不判）、短句（切分差）。",
 "- 聲調容忍盒很寬（只抓明顯矛盾，如 4 聲升、2 聲大降）；「音調怪怪的」若是整體語氣、音色、節奏，這個檢查抓不到。OK 只表示「沒發現問題」，不是「聽起來自然」。",
 "- 因為原則是拿不準就判 SUSPECT，約 89% 仍需要錄；要再縮小清單，只能靠人聽（例如挑 SUSPECT 裡理由只是「ASR 對人名有意見」的）。",
 "", "## 逐條判決", "", "| id | key | 判決 | 理由 |", "|---|---|---|---|"]
for x in L:
    if x["level"] >= 5:
        s = S[x["id"]]
        out.append(f"| {x['id']} | {x['key']} | {s['verdict']} | {s['reason'].replace('|','／')} |")
Path("/tmp/xiyouji-level3/record-screen-report.md").write_text("\n".join(out) + "\n")
print("\n".join(out[:30]))
