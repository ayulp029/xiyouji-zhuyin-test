# tone-screen：AI 音檔「聲調／音調」輔助篩檢

目的：從第 5–8 關約 145 條句子裡，挑出「AI 音檔有疑慮、值得請 Freddy 親自錄」的。**只是輔助，不能取代人聽。拿不準一律判 SUSPECT。**
不呼叫 ElevenLabs、不改 `audio/`。

## 用法（Python 用 pron-check 的 venv）
```bash
cd tools/tone-screen
../pron-check/.venv/bin/python asr_all.py        # 兩家 ASR（有快取，通常秒過）
../pron-check/.venv/bin/python screen.py calibrate   # 真人 58 條＋舊 AI 版 → calibration.json
../pron-check/.venv/bin/python screen.py run         # 篩第 5–8 關 → ../../record-screen.json
../pron-check/.venv/bin/python apply.py              # 併進 ../../record-lines.json（status/verdict/reason）
```
## 原理
1. 發音：沿用 `pron_check`（faster-whisper medium＋Breeze-ASR-25，對齊預期音節，同音字算對）。參參→念「深深」；兒歌只比逗號後文字。
2. 聲調：ASR 字級時間戳切音節 → 交界貼到能量低點 → 兩家 ASR 中點差 >0.22 秒的音節「切分不確定」不判。parselmouth 抽 F0（女聲 100–500、男聲 65–330 Hz），修八度、中值平滑，換半音（相對整句中位數），取 5 點輪廓（斜率、高低）。預期聲調含 3-3 變調、一／不、輕聲不判（`pron_check.pinyin_utils`）。
3. 容忍盒（`config.json` 的 `mild`／`strong`）：由 Freddy 真人 58 條校正，讓真人音節通過率 >90%。超出 mild 盒＝不符；超出 strong 盒＝高信心不符。
4. 其他旗標：整句音高起伏太小／太大、語速、句中停頓、相鄰字音高跳躍、頭尾被切。
5. 判決：見 `screen.py evaluate()`——BAD＝缺檔／無聲／被切／ASR FAIL／≥2 個高信心聲調不符（或不符比例 ≥40%）；SUSPECT＝任何 ASR 異議、任何聲調不符、旗標、切分不確定、單字；OK＝全部乾淨。

## 限制（重要）
- 自然語速下 F0 輪廓受語調（降調）、連音、變調影響很大；4 聲的輪廓在真人錄音裡也有 ~10% 是平的或上升的，所以容忍盒很寬，只抓得到「明顯矛盾」。
- Whisper 字級時間戳在中文只有約 0.1–0.2 秒準度，約 2 成音節切分不確定。
- 單字、人名（呼嚕嚕、水水）、兒歌，ASR 本身不可靠。
- 真人錄音與 AI 音檔的判決分布幾乎一樣（見報告）→ **聲調檢查區分力有限**；它主要靠 ASR 與保守原則在篩。
