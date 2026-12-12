"""把 record-screen.json 併進 record-lines.json（status／verdict／reason）。
status：done＝Freddy 已錄（第 2–4 關 58 條）；need＝第 5–8 關 SUSPECT／BAD；ok＝第 5–8 關 OK。"""
import json
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]
FREDDY = Path("/workspace/recordings/freddy-l2-4-wav/manifest.json")
lines = json.loads((REPO / "record-lines.json").read_text())
scr = json.loads((REPO / "record-screen.json").read_text())
done = {i["id"] for i in json.loads(FREDDY.read_text())["items"] if i.get("recorded")}
n = {"done": 0, "need": 0, "ok": 0}
for x in lines:
    if x["id"] in done:
        x["status"] = "done"
        x.pop("verdict", None); x.pop("reason", None)
    else:
        s = scr[x["id"]]
        x["verdict"], x["reason"] = s["verdict"], s["reason"]
        x["status"] = "ok" if s["verdict"] == "OK" else "need"
    n[x["status"]] += 1
(REPO / "record-lines.json").write_text(json.dumps(lines, ensure_ascii=False, indent=1) + "\n")
print(n)
