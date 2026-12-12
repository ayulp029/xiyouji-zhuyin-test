# 西遊記注音大冒險

給 5 歲、沒學過注音的孩子在 iPad Safari 用手指玩的注音遊戲。目前有第 1 關（花果山，ㄧㄨㄅㄇ）、第 2 關（五指山，ㄚㄛㄆㄈ，複習ㄅㄇㄨ，妖怪岩岩）、第 3 關（鷹愁澗，ㄉㄊㄋㄌ，妖怪水水）第 4 關（高老莊，ㄍㄎㄏㄐ，妖怪呼嚕嚕＝八戒）與第 5 關（流沙河，ㄑㄒㄓㄔ，妖怪沙沙→沙悟淨）與第 6 關（五莊觀，ㄕㄖㄗㄘ，妖怪參參→水簾洞）與第 7 關（白虎嶺，ㄙㄩㄜㄝ，妖怪變變→水簾洞）。孩子不太會讀字，重要的話一定要唸出來。企劃：/workspace/zhuyin-game/design/plan-v3.md

## 檔案地圖
- `index.html`：進入點，`data-version`、`app-version`、所有 `?v=` 要一起改（避免 iPad 快取）；音檔 URL 也要帶同樣的 `?v=`（由 `audio.js` 的 `audioUrl` 自動讀 `data-version` 加上）
- `data.js`：`LEVEL1`/`LEVEL2`（`LEVELS` 依地圖順序）、圖檔對照 IMG、`AUDIO_FILES`（預載清單）。關卡差異（句子、對比題、T5 題幹、結局 `ending`、妖怪圖 `monster.faces`）全在關卡資料，game.js 用 `L` 讀取，新增關卡照 LEVEL2 格式加；前一關 cleared 才解鎖下一站
- `game.js`：畫面流程（開始、地圖、教學 8 步、休息點、對戰、過關）
- `cave.js`：v1.4.0 水簾洞（37 音卡片、兌換、洞裡妖怪複習）、地圖隊伍、金箍棒連擊、唐僧念經挑戰；測試 `SHOT_DIR=… node tests/e2e-cave.mjs`。設計見 design/growth-system.md；存檔仍是 `xiyou-zhuyin-v1`（levels[].peaches、cave:{heard,spent,owned,allHeard}）
- `audio.js`：`say()` 優先播 `audio/<句子>.mp3`，沒有檔退回瀏覽器 TTS；一次只念一句
- `audio/lines.json`：第 1 關全部台詞（key = say 的字串；tts_text 給 ElevenLabs）
- `style.css`、`save.js`（localStorage 存檔）、`img/`
- `tests/e2e.mjs`（第 1 關）、`tests/e2e-level2.mjs`（第 2 關：地圖解鎖→教學→對戰→結局，`SHOT_DIR=… node tests/e2e-level2.mjs`）、`PROBLEMS.md`（審視紀錄）
- `img/rock-{normal,laugh,cheeky,tame}.png`：岩岩定稿第三版（Freddy 通過；灰色石頭怪，頭頂有五座小山峰）。四張同高 512、寬度不同，CSS 以高度對齊（`.mon-img` 用 `height` + `width:auto`），身體大小才會一致。換圖只要覆蓋這 4 個檔。不要用 v1/、v2/ 舊圖。

- 測試站有 `/review.html` 語音試聽頁（候選檔在 `review/`，獨立頁、不影響遊戲版本號）。
- **v1.4.34-test 縮小錄音清單**：`tools/tone-screen/`（ASR＋逐音節 F0 聲調＋韻律旗標的輔助篩檢，README 有原理與限制；結論：聲調檢查區分力有限，真人與舊 AI 判決分布幾乎相同）。結果在根目錄 `record-screen.json`，已併進 `record-lines.json`（status：done＝第 2–4 關 58 條已錄、need＝第 5–8 關 SUSPECT／BAD 共 129 條、ok＝16 條）。record.html 預設只顯示 need，頁首開關「顯示全部」可看全部 203 條（localStorage 記住）。報告 /tmp/xiyouji-level3/record-screen-report.md。
- 測試站有 `/record.html` 錄音頁（v1.4.32-test）：Freddy 逐條自己錄音，取代 AI 版音調怪怪的句子。清單 `record-lines.json`（203 條：review.html 的 169 條＋第 8 關 34 條；id 沿用 review 編號，沒有 r 編號的已接入句用 W01–W42，第 8 關用 L8-01–L8-34）。錄音存在瀏覽器 IndexedDB；「全部下載」輸出 zip，內含 `<key>.wav`（16-bit PCM 單聲道，可自動去前後靜音）與 `manifest.json`（id → 檔名／文字／target `audio/<key>.mp3`）。第 8 關已錄的 5 個 AI 候選放在 `review/l8/`。review.html 上方有連結。

## 怎麼測
`node tests/e2e.mjs`（需 playwright；約 2.5 分鐘）。截圖在 `screenshots/`（已 gitignore）。
改台詞時同步更新 `audio/lines.json`。

## 發布規則
- 新版先上測試網址 https://ayulp029.github.io/xiyouji-zhuyin-test/
- 宇鋒點頭後才可合併／推 main
- 正式站 https://ayulp029.github.io/xiyouji-zhuyin/ 不要直接動

## 語音來源
- 對話/說明/兒歌/單詞：ElevenLabs Yui（eleven_v3，voice_id kGjJqO6wdwRN9iJsoeIC）的 mp3，key 見 `audio/lines.json`；不要重生成。
- 注音單音 ㄧ ㄨ ㄅ ㄇ 仍用教育部錄音（AI 版會多唸衣／烏／玻／摸），不要覆蓋。
- 發布一律先上測試網址。
- 語速由模型內自然放慢（`[speaking slowly and gently]`），不再用 ffmpeg atempo；句間仍是 400ms

- 第 1 關發音修正（v1.2.3-test）：「癢」念成「養」（ㄧㄤˇ）；兒歌單獨注音改標準同音字（玻摸衣屋，ㄨ用屋並加停頓）；記憶圖詞「一」的 tts_text 用「衣」。單音 ㄧㄨㄅㄇ 仍是教育部錄音；聲音仍是 Yui + eleven_v3 + `[speaking slowly and gently]`。

## 第 2 關：五指山（v1.3.0-test）
- 句子：佛祖壓住悟空，悟空想吃葡萄。（壓＝ㄧㄚ、空＝ㄎㄨㄥ、吃＝ㄔ，是對的）。例詞每音兩個（ㄆ＝螃蟹、盤子）；記憶圖詞 ㄚ阿公 ㄛ摩托車（say 摩托車）ㄆ葡萄（盤子退為例詞）ㄈ飛機；對比 ㄅ vs ㄆ；拼音教學用 爬 髮 佛。
- 單音 ㄚㄛㄆㄈ：教育部手冊錄音（F22/F23/F2/F4；手冊順序是聲符 F1–F21、韻符 F22–F34＝ㄚ…ㄦ、F35–F37＝ㄧㄨㄩ，不是「介音在韻母前」）。手冊 https://language.moe.gov.tw/001/Upload/files/site_content/M0001/juyin/index.html （CC BY 4.0）。v1.4.2-test 已修正先前 F25/F26 的誤對（舊 ㄚ、ㄛ 檔其實是 ㄝ、ㄞ）。其餘新台詞為 Yui（見 `audio/lines.json` 中 `level:2`）。
- 結局（與第 1 關不同）：打完岩岩認輸、被「看我的金箍棒！」打中消失 → `rescue()`：山＋山頂符咒、唐僧唸「悟空，師父來救你了。」→ 揭符咒（符飛走、山搖）唸「我把山上的符咒揭開。」→ 悟空跳出來唸「師父！我出來了！」→「五指山過關！」＋印章／貼紙（emoji 暫代）。不用「石頭頭變成乖猴子了」。
- 地圖：第 1 關過關後第 2 站可點；下一個該去的站發亮跳動並唸「點一點發亮的○○」。
- 第 2 關正式美術已接入 `img/`（見下方「第 2 關美術」）。音檔仍缺的旁白／爬山對話（阿姨、噢、風箏、開場旁白、爬山四句）繼續退回裝置 TTS。
- 還沒有錄音檔的詞（會退回瀏覽器語音）：阿姨、噢、風箏（只出現在例詞資料，目前不會被念）。摩托車（ㄛ 記憶圖詞，教學會播）需有 audio/摩托車.mp3；喔喔叫已不是第 2 關詞，檔仍保留給兒歌與水簾洞舊資料。

## 第 2 關流程（v1.4.12-test）
- 地圖 10 站：花果山、五指山、鷹愁澗、高老莊、流沙河、五莊觀、白虎嶺、號山、火焰山、雷音寺（`data.js` 的 `STATIONS`／`MAP_POS`）；刪掉黃風嶺、平頂山。
- 開場旁白：進第 2 關選單時先念「這一關，你陪唐僧去救悟空。」（`LEVEL2.intro`，與選單台詞同一個 `say`）。沒有 mp3，退回裝置語音；別呼叫 ElevenLabs，之後有錄再補檔。
- 對戰＝爬山 8 ＋ 山頂 3（含念經）共 11 題：`LEVEL2.climb`；`monkOn = L.id>=2`（第一次打就含唐僧念經，不用等過關）。前 8 題每答對唐僧沿 8 格山路走一格（`climbTo`，前傾旋轉＋彈跳，reduced-motion 直接換格）；答錯唐僧站穩、只有石階晃一下；第 9、10 題在山頂打岩岩；第 11 題 `monkChallenge`；結局仍是 `victory()`→`rescue()`。爬山只在第 2、4、6、8 格念「師父好棒！」「哎呀，你爬好快！」「我看到符咒了！」「到山頂了！」（沒有 mp3，退回裝置語音；已列在 `audio/lines.json`，`no_mp3:true`）。
- 測試鉤子：`#cnt`＝已答對題數；`body.dataset.qi`＝目前題號（0 起，念經＝10）、`body.dataset.climb`＝唐僧在第幾格；`#cts[data-pos]`＝唐僧；phase：`battle-q`、`correct-anim`、`correct-done`、`monk-q`、`monk-done`、`rescue`、`victory`。
- 教學記憶圖：ㄆ＝葡萄（盤子退為例詞：螃蟹＋盤子）；ㄛ＝摩托車（不是喔喔叫；兒歌仍是「ㄛㄛㄛ，公雞喔喔叫」）。
- 第 2 關美術（全是正式圖，已接入）：背景 `bg-wuzhishan.jpg`（教學）、`bg-wuzhishan-battle.jpg`（對戰／爬山）；`tangseng-climb.png`（爬山主圖，不用 talk/praise）、`wukong-trapped.png`（山腳／教學第一步／rescue 山下，跳出後換 happy）、`mtn-wuzhishan.png`（rescue 的山）、`talisman.png`、`stamp-level2.png`、`sticker-level2.png`、`map/station-2.png`（地圖第 2 站，`IMG.mapStation`）、`climb-{flower,cloud,pine,stream}.png`、`pebble.png`、`memory-{a,o,p,f}.png`、`ex-{阿公,阿姨,摩托車,噢,螃蟹,盤子,房子,風箏}.png`、`blend-{爬,髮,佛,婆,八,媽}.png`。對照在 `data.js` 的 `IMG`。
  - **`pebble.png`、`climb-stream.png` 的內容是 v2 版**（檔名不帶 v2；img/ 不放 v1/v2/v3、sample、notes、raw）。小溪兩岸已有黃花，所以花與溪要分開擺：`CLIMB_DECO` 花在左下（x33）、溪在右下（x80），不要把 climb-flower 放到溪旁。
  - 爬山：`.climb` 自己用 `bgBattle` 的上半（背景 100% 寬、0–55% 高，比例 1080/1056），不靠 body 背景（爬山時 body 是純草綠 `body.climb-bg`、內容靠上對齊）。`CLIMB_PATH` 9 點（%，相對 .climb）沿山路；裝飾依格數出現（花第 3、雲＋松第 4、溪第 5），小石子第 4 格從岩岩右側滾過、不碰唐僧；石階只剩極淡小點；符咒隨格數變大發光。爬山途中悟空只跳一下加油（`wkCheer`），山頂 2 題才揮棒。rescue 用 `mtn-wuzhishan.png`＋`talisman.png`＋`wukong-trapped.png`。
- `tests/e2e-level2.mjs`：10 站、旁白、教學、爬山 8＋山頂 2＋念經＋rescue＋回地圖看到唐僧；`level2-flow.png` 是爬山中截圖。audio 缺檔 404 與 `img/map|shop|cards/` 的缺圖備援 404 不算失敗。

## 發音自動檢查
- 工具在 `tools/pron-check/`（Python venv 在其內，`.cache/` 放模型）。用法見該資料夾 `README.md`：`python -m pron_check.cli check <音檔> --text 髮`、`calibrate`、`level2-new`。報告：`tools/pron-check/reports/REPORT.md`。
- 兩家 ASR（faster-whisper medium、Breeze-ASR-25）逐字稿轉帶調拼音，比音節＋聲調（同音字算對），再加 F0 聲調檢查；輸出 PASS / SUSPECT / FAIL。
- 教育部注音單音檔（ㄅㄆㄚㄛㄈ 等）要 `--split skip_symbol`（SKIP，不判）；拼接句（教育部單音＋AI 文本）用 `--split text_only`，只查文本段。
- 這只是輔助，用來挑出「該請 Freddy 聽」的音；校正集很小，不能取代人聽。
- 檢查流程只讀 `audio/`，不要在裡面改遊戲音檔，也不要呼叫 ElevenLabs。

## 第 3 關：鷹愁澗（v1.4.20-test）
- `LEVEL3`（data.js）：句子「小龍愛玩水，大象和老虎來看。」；例詞 ㄉ大象/蛋糕 ㄊ兔子/太陽 ㄋ牛奶/小鳥 ㄌ老虎/蘿蔔；比一比 ㄊ vs ㄉ（只用聽、不描述字形）；拼音 大兔梨拿泥路（教學前 3 個）；開場旁白「這一關，你和悟空一起過河。」（回到「跟悟空一起」視角）。
- 流程：教學 8 步 → 過河 8 題（`L.river`；`riverHTML`/`riverHop`；每答對一片荷葉浮上來、悟空跳一格；答錯腳下荷葉晃、水水噴水，悟空絕不掉水）→ 第 8 題後跳上小島（pos 9）→ 小島 2 題打水水 → 唐僧念經（第 11 題）→ `victory()` 的分身圈＋水水認輸 → `baimaEnding()`：水水變白龍馬、唐僧騎上去「白龍馬，謝謝你。」→ 印章＋貼紙。`PATHSC()` 讓第 2 關爬山與第 3 關過河共用 nextQ/pick/monkChallenge。
- 測試鉤子：`#rwk[data-pos]`＝悟空所在格（0 岸、1–8 荷葉、9 小島）、`.rv-leaf.on` 數量；phase 多了 `baima`。
- 地圖：`img/map-10.svg`（`tools-l3/make_placeholders.py` 產生，10 站，`MAP_POS` 已對齊）；隊伍精靈 `img/map/{wukong-staff,tangseng-follow,tangseng-baima}.png`（占位）；第 3 關過關後 `.pm.tang.horse`（唐僧騎白龍馬）。水簾洞多水水（`MON_IN_CAVE.water`）。舊 `img/map.jpg`（11 站）已不用。
- **v1.4.19 官方美術已接入**：`bg-yingchou.jpg`（教學）、`bg-yingchou-battle.jpg`（對戰／過河）、`lotus.png`（512×384，缺口形狀與占位不同）、`island.png`（640×440）、水水 4 表情（366/352/411/369×512，來自 level3-v2 新版，非舊版太 Q 的）、`baima.png`（608×512 側面奔跑）。皆已覆蓋 img/ 同名占位；寬度不一但 `.mon-img` 以高度對齊、`.rd-horse img` height:100%，目視無變形、無裁切，未改 CSS，也未做河面色調微調（荷葉與河面對比足夠）。jpg 需手動 cp（sync-art.sh 只處理 png）。以下「占位」敘述中，上述檔案已是正式圖，只剩隊伍精靈與地圖 SVG 仍是占位。
- **第 3 關美術（v1.4.18 以前全是占位）**（`tools-l3/make_placeholders.py` 輸出同名檔，正式圖覆蓋即可）；必須重畫的只有水水 4 表情與荷葉河面背景，見 `design/level3-art-brief.md`。
- **語音（v1.4.15-test）**：第 3 關用 Yui＋eleven_multilingual_v2（第 1、2 關是 eleven_v3），ElevenLabs 累計 606 點。已接入 15 句（pron-check PASS）：這一關，你和悟空一起過河。／你看，小龍在做什麼呀？／小龍愛玩水，大象和老虎來看。／小龍／找一找，大象在哪裡？／老虎在哪裡？／大象的大／老虎的老／哪一個是大象的／哪一個是老虎的／路／ㄊㄊㄊ，兔子跳跳跳／對不起，我來載你們。／白龍馬，謝謝你。／哇，好多個悟空！水花都停了！好啦好啦，我認輸了！（後者勉強 PASS，建議聽）。**兒歌＝教育部單音×3（間隔 0.15 秒）＋Yui 文本拼接**（ㄉㄊㄋㄌ 單音檔不動，pron-check 用 `--split text_only`）。有 3 候選但 SUSPECT／FAIL、未放檔（退回瀏覽器語音，待 Freddy 聽；候選在 /tmp/xiyouji-level3/proc2，清單見 `design/level3-voice-list.md`）：ㄉ／ㄋ／ㄌ 三首兒歌、到小島了！、快到小島了！、踩荷葉，跳過去！、嘻嘻開場、嘻，我的水花好玩吧！、大 兔 梨 拿 泥。鷹愁澗過關！已於 v1.4.16 接入（c3，勉強 PASS，建議聽）。第 2 關：v1.4.16 已接入 Yui mp3「這一關，你陪唐僧去救悟空。」「師父好棒！」；「哎呀，你爬好快！」「我看到符咒了！」有 3 候選但皆 SUSPECT（待 Freddy 聽，候選在 /tmp/xiyouji-level3/proc3）；v1.4.17 已接入 Yui mp3「到山頂了！」「阿姨」「風箏」（pron-check PASS；阿姨短音節建議聽；ElevenLabs 累計 747 點）；「噢」3 候選皆 FAIL（候選在 /tmp/xiyouji-level3/proc4），未放檔，仍退回瀏覽器語音，待 Freddy 聽。補錄規則在 `design/voice-todo.md`。
- **v1.4.18 語音**：新接入 ㄉㄉㄉ，大象鼻子長（c5）、ㄋㄋㄋ，牛奶白又白（c5）（皆教育部單音×3＋Yui 文本）、哎呀，你爬好快！（c4）、我看到符咒了！（c5）；後兩句與兒歌ㄉ為勉強 PASS，建議聽。仍缺／SUSPECT（退回瀏覽器語音）：ㄌ 兒歌、到小島了！、快到小島了！、踩荷葉，跳過去！、嘻嘻開場、嘻，我的水花好玩吧！、大 兔 梨 拿 泥、噢。**試聽頁 https://ayulp029.github.io/xiyouji-zhuyin-test/review.html** 可點播所有候選（`review/rNN.mp3`），Freddy 聽過再決定接入。ElevenLabs 累計 1056 點（含丟棄 typo 10 點）。
- 測試：`SHOT_DIR=… node tests/e2e-level3.mjs`（只測第 3 關；`level3-flow.png` 是過河中截圖）。

- **v1.4.20 第二批官方美術已接入**（來源 level3-v2）：`stamp-level3.png`、`sticker-level3.png`、`map/station-3.png`（512×512，`.st-ico` 固定 56px＋object-fit:contain，不需改 CSS）、記憶圖 `memory-{d,t,n,l}.png`、例詞 8 張（大象蛋糕兔子太陽牛奶小鳥老虎蘿蔔）、拼音 6 張（大兔梨拿泥路），皆已覆蓋占位。目前只剩隊伍精靈與 `map-10.svg` 仍是占位。

## 第 4 關：高老莊（v1.4.24-test，已在測試站可玩）
- `LEVEL4`（data.js）：句子「呼嚕嚕愛睡覺，狗狗叫他快來看。」；例詞 ㄍ狗狗/鴿子 ㄎ恐龍/褲子 ㄏ蝴蝶/火車 ㄐ雞蛋/橘子；比一比 ㄍ vs ㄎ（只用聽）；拼音 呼鼓雞卡哈哭（教學前 3 個）；開場旁白「這一關，你和悟空一起追呼嚕嚕。」。企劃見 `design/level4-plan.md`。
- 追妖怪：`L.chase`；`gardenHTML`/`gardenRun`（`.climb.garden`，菜排 `.gd-row` 全用 CSS 畫）；答對悟空跳過一排、呼嚕嚕變大（`#gpig[data-k]`）；答錯 `#carrot.on` 絆蘿蔔、悟空站穩、呼嚕嚕換 pig-hide（吃包子）等你；追上後 pig-hide（大包子擋臉）。呼嚕嚕四表情對照：normal＝pig-normal、laugh＝pig-hide、cheeky＝pig-sleepy、tame＝pig-tame。`PATHSC()` 含 `L.chase`。
- 結局 `bajieEnding()`（phase `bajie`）：認輸「好啦，有包子我就去。」→ 八戒（bajie.png）走進來「我是八戒，包子要給我喔。」→ 印章＋貼紙「菜園小蘿蔔」。地圖隊伍過關後多 `.pm.bajie`；水簾洞以八戒小圖代替（`MON_IN_CAVE.pig`），不另搬呼嚕嚕。
- **語音（v1.4.24-test）**：38 句 Yui c1 經 pron-check，PASS 的 18 句已接入（v1.4.24 再接入 c2 PASS 3 句：呼——別吵我睡覺！、哪一個是蝴蝶的、找一找，狗狗在哪裡？；剩 17 句見 level4-voice-list.md 末段，review.html 有 c1＋c2）（含新句「差一點點！再聽一次，你可以的～」、ㄏ 兒歌；「卡」檔內容＝卡片的卡）；其餘 20 句 SUSPECT／FAIL 未接入、退回瀏覽器語音，在 review.html（r91–r110）待 Freddy 聽，名單見 `design/level4-voice-list.md` 末段。**美術**：例詞 8、拼音 6 官方圖已接入（`.pic` contain，褲子／火車不變形）。官方圖（八戒、呼嚕嚕 4 表情、背景、記憶圖、印章貼紙、地圖站圖、蘿蔔、大包子）已接入 img/。
- 測試：`SHOT_DIR=… node tests/e2e-level4.mjs`（`level4-flow.png` 是追趕中截圖）。`e2e-level3.mjs` 末段改為第 4 站解鎖。

- **v1.4.22-test 地圖隊伍**：`cave.js mapExtras` 改成隊伍（悟空／唐僧／八戒縱向排隊）站在地圖左邊草地（left:-9%，`.party .pm` 高 10%），不再蓋住站點圖示；e2e 用 `.pm` 數量檢查不受影響。第 4 關語音清單在 `design/voice-todo.md`「第 4 關」。blend-泥／拿已確認為 17:20 新版。

## 第 5 關：流沙河（v1.4.26-test，已在測試站可玩）
- `LEVEL5`（data.js）：句子「沙沙愛堆沙堡，氣球和西瓜來看。」；例詞 ㄑ氣球/企鵝 ㄒ西瓜/香蕉 ㄓ蜘蛛/竹子 ㄔ車子/翅膀；比一比 ㄓ vs ㄔ（只用聽）；拼音 七西竹茶出（教學前 3 個）；開場旁白「這一關，你和悟空一起搭橋。」。企劃 `design/level5-plan.md`。
- 搭橋：`L.river.kind==='bridge'`（沿用第 3 關過河骨架，`bridgeHTML`/`riverHop`/`sandShrink`）。8 塊 CSS 木板（`.br-plank`，答對 `.on`、答錯當前木板 `.wob` 不掉、沙沙泡泡「慢慢來。」`#spray`）；唐僧騎白龍馬＋悟空 `#rwk[data-pos]`（0 岸、1–8 木板、9 對岸）；對岸 2 題＋念經，`#sandmound[data-cover]` 3→1→0 縮小。
- 結局 `sandEnding()`（phase `sand`）：認輸「好吧，我跟你們走。」→ 沙沙變沙悟淨「師父，我來幫忙挑東西。」→ 印章＋「小沙堡」貼紙；地圖隊伍多 `.pm.wujing`（五人到齊）；水簾洞 `MON_IN_CAVE.sand`。
- **v1.4.26 語音**：Yui c1 37 句經 pron-check，兩家 ASR 都乾淨的 11 句已接入（你看，沙沙在做什麼呀？／接上一塊了！／走過去！／快到對岸了！／到對岸了！／慢慢來。／好吧，我跟你們走。／流沙河過關！／西瓜在哪裡？／哪一個是氣球的／香蕉〔已裁〕）；其餘 26 句（含兒歌、單字、挑東西）在 review.html（r135 起）待 Freddy 聽，仍退回瀏覽器語音。**非角色官方圖 22 張已接入**（背景、記憶圖、例詞、拼音、印章貼紙、站圖）；角色圖（沙沙、沙悟淨）仍占位。
- 以下為 v1.4.25 原狀（其中語音／美術敘述以上一條為準）：語音暫全為瀏覽器語音；`audio.js` 的 `TTS_ALT` 只改 TTS 念法（「挑」前加逗號），清單 `design/level5-voice-list.md`。
- **角色圖與其餘仍是占位**（`tools-l5/make_placeholders.py` 產生，同名覆蓋即可），缺圖見 `design/level5-art-todo.md`。**`img/incoming/level5/style-samples/` 只是風格樣張，未接入**。
- 測試：`SHOT_DIR=… node tests/e2e-level5.mjs`（`level5-flow.png` 搭橋中）。

## 第 6 關：五莊觀（v1.4.27-test，已在測試站可玩）
- `LEVEL6`（data.js）：句子「參參愛玩躲貓貓，獅子和草莓來看。」；例詞 ㄕ獅子/手套 ㄖ熱狗/肉圓 ㄗ嘴巴/棕熊 ㄘ草莓/刺蝟；比一比 ㄗ vs ㄘ（只用聽）；拼音 書沙乳擦醋雜（教學前 3 個）；開場旁白「這一關，你和悟空一起接果子。」。企劃 `design/level6-plan.md`。
- 接果：`L.river.kind==='catch'`（`catchHTML`/`catchDrop`/`catchBlock`）。樹上 8 顆 CSS 果子（`.cf-fruit`），答對一顆落進八戒＋沙悟淨抬的籃子（`.cf-fruit.on`）；答錯當顆 `.wob` 掉在地毯彈一下、悟空說「撿起來，再接一次。」不算掉；後 2 題參參扔小果子（`#cthrow`）悟空擋，再念經。`#rwk[data-pos]`＝已接果數（9＝接完）。
- 結局 `ginsengEnding()`（phase `ginseng`）：「好吧，請你們吃。」→ 印章＋「人參果」貼紙；參參進水簾洞（`MON_IN_CAVE.ginseng`），地圖隊伍不新增人。「參」念 ㄕㄣ，`audio.js` 的 `TTS_FIX` 只在 TTS 把「參參」換成「深深」。
- 語音全是瀏覽器語音（`design/level6-voice-list.md`）；美術全是占位（`tools-l6/make_placeholders.py`），缺圖見 `design/level6-art-todo.md`；**角色正式圖未定，style-samples 未接入**。人參果徽章貼紙未做。
- 測試：`SHOT_DIR=… node tests/e2e-level6.mjs`；`e2e-level5.mjs` 末段改為第 6 站解鎖。

- **v1.4.28-test**：第 6 關 6 句 Yui c1 雙 ASR PASS 已接入（五莊觀、點一點發亮的五莊觀、草莓在哪裡？、哪一個是嘴巴的、穩穩的，接到了！、來抓我呀！），其餘 32 句在 review.html（r170 起）待 Freddy 聽。非角色官方圖 23 張已接入（角色圖仍占位）；`.climb.catch` 以 `background-position:50% 52.5%` 對齊官方對戰背景（樹在草地、地毯在石板）；拼音「雜」emoji 改 📦。

## 第 7 關：白虎嶺（v1.4.30-test，已在測試站可玩）
- `LEVEL7`（data.js）：句子「變變愛變裝，雨傘和椰子來看。」；例詞 ㄙ傘/絲瓜 ㄩ雨傘/魚 ㄜ鵝/蛾 ㄝ椰子/葉子；比一比 ㄜ vs ㄝ（只用聽）；拼音 蘇撒哥河女樂；開場旁白「這一關，你和悟空一起認出變變。」。企劃 `design/level7-plan.md`。
- 拆裝扮：`L.river.kind==='dress'`（`dressHTML`/`dressDrop`/`dressPoke`，沿用過河骨架）。變變身上 8 件裝扮（`.ds-item`，emoji＋CSS 鬍子），答對掉一件（`.off`）；答錯變變說「嘻，你認不出來！」、當前這件抖（`.wob`），已掉的不穿回。故事的「後 3 題」＝實作 8 題＋棒戳 2 題＋念經（共 11 題），與第 5／6 關相同。`#rwk[data-pos]`＝已掉件數。
- 結局 `bianEnding()`（phase `bian`）：「好啦，我不騙人了。」→ 印章＋「小花帽」貼紙；變變進水簾洞（`MON_IN_CAVE.bian`），地圖隊伍不新增人。
- **v1.4.30-test**：4 句 Yui c1 雙 ASR 乾淨 PASS 已接入（這一關，你和悟空一起認出變變。／我能認出你！／再一件！／哎呀，被看穿了！），其餘 32 項在 review.html（r212–r253）待 Freddy 聽，仍退回瀏覽器語音（`design/level7-voice-list.md`）。非角色官方圖 23 張＋裝扮道具 8 張（`img/prop-*.png`，`DRESS_POS`／`DRESS_W` 掛位置，`<img>` contain，掉落 `.off`、答錯 `.wob` 照舊）已接入；**變變角色圖仍是占位**（Freddy 挑風格中，style-samples／preview 未接入），見 `design/level7-art-todo.md`。測試：`SHOT_DIR=… node tests/e2e-level7.mjs`；`e2e-level6.mjs` 末段改為第 7 站解鎖。

## 第 8 關：號山（v1.4.31-test，已在測試站可玩）
- `LEVEL8`（data.js）：句子「火火愛玩小火花，杯子和桃子來看。」；例詞 ㄞ愛心/海 ㄟ杯子/黑 ㄠ桃子/貓咪 ㄡ玩偶/豆子；比一比 ㄞ vs ㄟ（只用聽）；拼音 杯桃貓豆來黑（教學前 3 個）；開場旁白「這一關，你和悟空一起熄火花。」。企劃 `design/level8-plan.md`。
- 熄火花：`L.river.kind==='spark'`（`sparkHTML`/`sparkDrop`/`sparkPoke`，沿用拆裝扮骨架）。8 顆小火花（`.sp-spark`，閃亮亮的假火，不燙）；答對沙僧潑水熄一顆（`.out`，山路變亮）；答錯當前這顆劈啪變大（`.wob`）、悟空「再潑一次。」，已熄不重新點燃。**實作對應：8 題熄火花＋2 題仙女棒越變越小（`#sparkler[data-left]` 2→0）＋念經＝11 題**（故事的「後 3 題」）。`#rwk[data-pos]`＝已熄顆數。
- 結局 `huoEnding()`（phase `huo`）：「好啦，我不玩火花了。」→ 火火拿小燈 → 印章＋「小火花」貼紙＋「小水桶」貼紙（紀念品，存檔 id「小水桶」）；火火進水簾洞（`MON_IN_CAVE.huo`），隊伍不新增人。
- 語音全是瀏覽器語音（`design/level8-voice-list.md`）；美術全是占位（`tools-l8/make_placeholders.py`），缺圖見 `design/level8-art-todo.md`。測試：`SHOT_DIR=… node tests/e2e-level8.mjs`；`e2e-level7.mjs` 末段改為第 8 站解鎖。

## Freddy 自錄語音（v1.4.33-test）
- Freddy 本人錄的第 2–4 關 58 條（record.html 錄、wav 在 `/workspace/recordings/freddy-l2-4-wav/`）已覆蓋／新增為 `audio/<key>.mp3`（含原本退回 TTS 的 噢、阿姨、到小島了！、菜園 等）；`audio/lines.json` 的 note 為「v1.4.33：Freddy 本人錄音」。真人聲，不因發音拒收，不要重生成。
- 匯入腳本（可重跑）：`tools/pron-check/.venv/bin/python tools/import-freddy-recordings.py`（loudnorm 兩段式 −19 LUFS／TP −2；<0.6 秒用 RMS 增益；句尾補 0.1 秒；64 kbps 單聲道 44.1k；順便跑兩家 ASR）。報告 `/tmp/xiyouji-level3/record-l24-check.md`（＋`.json`）。原始 wav 不進 repo。

- **v1.4.35 語音（本機 commit，尚未推）**：record-lines 的 16 條 OK 中，最後 2 條 AI 版已接入遊戲（椰子在哪裡？、你看，火火在做什麼呀？；兩家 ASR 皆 1.0 PASS；L8-04 已後處理）；其餘 14 條原本就在遊戲裡。W15「追到了！」因 Freddy 上次錄的檔開頭被切掉，改回 need（需重錄）。現況：need 130、done 57、ok 16；record.html 的「已完成」小字用計算值。

- **v1.4.35-test 第 5–8 關角色美術**：沙沙 4 表情＋沙悟淨、參參 4 表情＋新 `sticker-level6.png`、變變 4 表情、火火 4 表情已接入 `img/`（變變三個裝扮圖 `bian-dress-*.png` 也已複製但遊戲未用）。`DRESS_POS` 改成相對「變變圖」的 %（`x/y/w`，道具放在 `.rv-mon.ds-mon` 裡，隨變變縮放；新頭約占身高 60%，眼 0.30、嘴 0.37–0.40、下巴 0.47、手 0.6）。火火收服畫面（`huoEnding`）不再放占位小燈（huo-tame 自己拿燈）。`.bridge .mon`、`.spark .rv-mon.ds-mon` 縮小並下移，避免沙沙／火火的頭超出場景框。

- **v1.4.36-test 第二批 Freddy 自錄語音**：第 5–8 關 128 條（`/workspace/recordings/freddy-batch2-wav/`）已用 `tools/import-freddy-recordings.py --src … --report record-batch2-check` 轉成 `audio/<key>.mp3`（真人聲，不因發音拒收，不要重生成；報告 /tmp/xiyouji-level3/record-batch2-check.md）。record-lines 現況：done 185、ok 16、need 2（W15「追到了！」開頭被切掉、r171「你看，參參在做什麼呀？」還沒錄）。record.html 預設只顯示這 2 條；done 條目的按鈕「聽目前遊戲用的音（Freddy 錄的）」播的是遊戲現用檔。

- **v1.4.37-test 美術貼合小修正**：第 7 關裝扮道具改放進 `.mon-float`（隨變變搖擺一起動；原本在搖擺層外，臉一晃就對不上）。量測 `bian-normal.png`（421×512）：兩眼中心 (143,153)、(243,156.7)→臉中線 x≈46%、眼線 y≈30.3%（身體中線 50%）。`DRESS_POS` 新值：hat 48,6／flower 72,9／glasses 46,30.3／moustache 45,40.5／scarf 49,56／bow 24,14（bag、gloves 不變）。第 6 關樹上參參 `scale(.62)`→`.82`。`bian-dress-girl/grandma/grandpa.png` 仍不接入。

- **v1.4.38-test 測試版全關卡解鎖**：`game.js` 的 `TEST_UNLOCK_ALL = /-test$/.test(meta app-version)`；為真時 `isOpen` 對所有「有 LEVELS 資料」的站（第 1–8 關）回傳 true，第 9、10 站仍鎖。地圖頂端顯示「測試模式：全部關卡已解鎖」（`.testbanner`，pointer-events:none）；關卡選單的「對戰場」在測試模式也直接顯示。正式版（版本不以 -test 結尾）行為不變。不動存檔與錄音資料。合併正式版時版本號不帶 -test 即自動恢復鎖關。

## 大地圖改版（v1.4.39-test）
- 地圖畫面（`game.js mapScreen`）改成一張很高的長卷（`.scrollmap`，寬 min(100vw,600px)，比例 `MAP_CFG.w:h`＝1080:3240），整頁自然上下捲動（iOS 友善；用 dvh、safe-area）。站點是路上的小圓點（44px，`.station.stn`，保留 `.station/.open/.target/.st-ico/.peaches` 類名；鎖住＝灰＋🔒）＋名稱標籤（左右交替 `MAP_SIDE`）＋蟠桃星；`#wktok` 悟空標記（拿棒悟空＋後面跟著唐僧／八戒／沙悟淨，仍是 `.party .pm.*`）。固定頂列 `.maptop`（標題＋測試模式標籤）；水簾洞鈕在地圖畫面縮小並固定右下。
- 行為：悟空站在「目前站」＝記憶體變數 `mapCur`（最後進入的關；不存檔），沒有則下一個該去的站，再沒有則最後一個開放站。點別站→悟空沿 `MAP_ROAD` 走（`walkRoad`，0.8–1.5 秒，reduced-motion 直接到）→開該關選單；點目前站直接進入。開地圖時自動捲到目前站（約在畫面 60% 處）。`body.dataset.cur`＝目前站 index（測試用）。測試版全解鎖、第 9／10 站（無 LEVELS）鎖住照舊。
- **設定都在 `data.js`**：`MAP_CFG={bg,w,h}`（底圖路徑與像素）、`MAP_ROAD`（道路路徑點 [x,y]，相對地圖圖片 %，由下往上）、`MAP_STATIONS_AT`（第 i 站是 MAP_ROAD 第幾點）、`MAP_SIDE`（標籤放左／右）、`MAP_POS`（自動由前兩者推出）。
- **換毛毛的美術**：把圖放 `img/map-scroll.jpg`（約 1080×3240，無文字，每個地標旁路上留空位）→ `MAP_CFG.bg` 改成 `'img/map-scroll.jpg'`、`w/h` 填實際像素 → 在手機尺寸看，微調 `MAP_ROAD` 的點（站點與悟空走的路都由它決定）和 `MAP_SIDE` → 版本號一起升。占位圖 `img/map-scroll.svg` 由 `python3 tools-map/make_map_scroll.py` 讀 `MAP_ROAD` 重畫（改座標後重跑，毛毛的圖到位後可不再用）。舊 `img/map-10.svg`、`IMG.map` 已不用。
- 測試：`node tests/e2e-map.mjs`（手機 390×844、測試模式＋模擬正式版 1.1.0，截圖到 `SHOT_DIR`，預設 /tmp/xiyouji-level3；Chromium 路徑與 /tmp/pw 寫死）。舊 e2e-level2~7 裡「只有 N 站開」的檢查在測試版本來就因全解鎖而失敗（v1.4.38 起），非本次造成。

## 大地圖正式美術（v1.4.40-test）
- 已換毛毛正式圖 `img/map-scroll.jpg`（1080×3240，JPEG q72 progressive 4:2:0，約 765KB；原檔 `img/incoming/map/map-full.jpg` 不動）。`MAP_CFG={bg:'img/map-scroll.jpg',w:1080,h:3240}`；上面「換毛毛的美術」的步驟已完成，改圖時照同流程。
- 站點＝圖上淡色空地中心（`img/incoming/map/raw/patch_centers.json` 像素 ÷ 1080/3240 → %）。`MAP_ROAD` 50 點是用影像分析（道路色遮罩＋距離變換，站與站之間 Dijkstra 最短路取中心線、smooth、約每 80px 取一點）描出的，每站中心都是路徑點（`MAP_STATIONS_AT=[0,5,12,18,23,29,36,39,45,49]`），悟空沿畫出的彎路走；流沙河一段是順河岸穿過橋附近。`MAP_SIDE` 前 9 站標籤放右、雷音寺放左（避開兩側山、廟、河）。
- 圓點寬 11.8%（相對地圖寬，縮放後仍蓋住半徑 57px 的空地；390 寬約 46px、600 寬約 71px），白邊 3px；圖示 68%；標籤用 `calc(100% + 3px)` 貼在圓點旁；悟空標記腳底在圓點上緣（margin-top:-4.5%）。
- 水簾洞鈕（地圖畫面）縮成 58px、固定右下；`tests/e2e-map-v3.mjs` 每 60px 掃捲動位置，確認它不蓋住任何站點圓點或標籤（390 寬與 820 寬皆 0）。視窗寬度介於 600–700px 時鈕可能壓到地圖右緣的標籤（未測）。
- 測試：`node tests/e2e-map-v3.mjs`（port 預設 19001；截圖 `map-v3*.png` 到 `SHOT_DIR`）；舊 `e2e-map.mjs` 的「站點小於 60px」之類檢查已過時。

## 地圖小修正（v1.4.41-test）
- 悟空標記 `.wktok` 的 `margin-top` 由 -4.5% 改 -6.8%（相對地圖寬，隨縮放）：腳底在圓點上緣之上，圓點與數字／圖示全露出；隊伍往左排，不蓋標籤（標籤在圓點左右、垂直置中）。
- 頂端留白：`body.map-bg #app` 的 `padding-top: calc(74px + safe-area-top)`，捲到頂時地圖（雷音寺屋頂）完整在固定標題列下方；底部不變。
- 寬 600–740px：`.scrollmap` 寬改 `min(600px, 100vw-72px)` 並靠左，右側留 72px 給固定水簾洞鈕（原本 650 寬鈕會壓到右邊標籤）；390 與 ≥741 行為不變。
- 測試：`node tests/e2e-map-v4.mjs`（port 19003；截圖 map-v4*.png 到 /tmp/xiyouji-level3）。

## 第 3 關最後階段版面＋過關語音（v1.4.42-test）
- **版面根因**：唐僧念經挑戰（第 11 題，第 2–8 關共用 `cave.js monkChallenge`）有 6 個選項，`.choices` 是 `flex-wrap:nowrap`、`.choice` `min-width:120px`，6×120＋間距＝約 790px，在 390px 手機把頁面撐到 590px 寬，最左邊的選項跑到畫面外（left=-200）。修：該列加 `.mc`，改成 3×2 排列（`.choices.mc`），375×667／390×700 再縮小格子與唐僧圖，所有選項完整在畫面內（`style.css` 檔尾）。
- **語音**：第 1–8 關所有結局台詞都有 mp3、也在 `AUDIO_FILES`；Chromium 實測（390×844）第 3 關結局 8 句全部播放，`sfx.win()` 不會停語音（只是 oscillator，沒呼叫 stopAll）。可疑點是 iOS 長時間沒點擊後 AudioContext 被暫停／interrupted（過關動畫約 20 秒無手勢），舊程式只 resume 一次、等 350ms，之後直接退回 TTS。修：`ensureRunning` 重試 3 次；context 不能用時有檔也改用 `<audio>`（`makeEl` 即時建）再退 TTS；過關畫面加固定右下角 🔊（`#hear`，點一下重念「○○過關！」，手勢內一定能出聲）。另修兩處語音被截短：勝利兒歌 `sayUpTo` 上限 7000→12000ms（第 3 關兒歌 8.2 秒會被切）、念經完成後「好棒！」等待 700→1000ms（0.88 秒會被「分身們，出來吧！」切掉）。iPhone Safari 無法真機測，只有 Chromium＋模擬 suspended 的 AudioContext。
- **設計上只有字幕、沒有語音的句子**（沒有 `say`，沒有 mp3；若 Freddy 想念出來再錄）：各關過關畫面長字幕（「白龍馬加入隊伍了！蓋上印章，得到小水滴貼紙！」等）、「水水變成白龍馬了！」「呼嚕嚕變成八戒了！」「沙堆縮小了，沙沙要變身！」「分身們手牽手轉圈圈～」「石頭頭變成乖猴子了！蓋上印章！」「悟空得救了！蓋上印章，得到貼紙！」。
- 舊 `tests/e2e-level3.mjs` 仍因地圖改版（找不到 `.mapimg`）失敗，非本次造成。

## 旁白字幕句有檔才播（v1.4.43-test）
- 過關／結局流程中原本只有字幕的 12 句旁白已加進 `record-lines.json`（id `N01`–`N12`，status need，verdict `NARR`，record.html 顯示「旁白（目前沒有聲音）」，依關卡分組；第 1 關新增分組）：石頭頭變成乖猴子了！蓋上印章！／分身們手牽手轉圈圈～（第 1–8 關共用，放第 1 關下）／悟空得救了！…／水水變成白龍馬了！／白龍馬加入隊伍了！…／呼嚕嚕變成八戒了！／八戒加入隊伍了！…／沙堆縮小了，沙沙要變身！／沙悟淨加入隊伍了，五人到齊！…／參參要搬進水簾洞了！…／變變要滾進水簾洞了！…／火火要搬進水簾洞了！…（key＝句子原文，檔 `audio/<key>.mp3`）。
- `audio.js` 新增 `sayFile(句子)`：只有 `audio/<句子>.mp3` 存在才播，沒有檔回傳 false、**不退回裝置 TTS**（只留字幕）；`game.js` 在字幕出現時呼叫，最後一句等念完（上限 7–8 秒）才念「○○過關！」；中途旁白（白龍馬／八戒／沙悟淨）與原本的等待並行。沒有 mp3 時每句多一個 404 請求（可接受）。Freddy 錄好放進 `audio/` 就自動播，不必改程式。
- 另有兩類只在字幕出現、且前後已有相近語音的句子（「追到了！呼嚕嚕用大包子擋住臉！」「到小島了！水水出來了！」「到山頂了！岩岩出來了！」）不算過關／結局，未加入。
