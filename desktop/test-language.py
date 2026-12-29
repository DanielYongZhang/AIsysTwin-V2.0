"""Exercise the signed bundle's viewer with a local bridge and a synthetic project, offline."""
import base64
import json
from pathlib import Path
import struct
import subprocess
from uuid import uuid4
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
viewer = root / "build/stage/AIsysTwin.app/Contents/Resources/window.html"
fixture = root / "build" / f"language-{uuid4().hex}.aistwin"
published = fixture.with_suffix(".html")
mesh = struct.pack("<36I", 0x31545341, 0, 1, 1, 1, 1, 3, 0, 0, 0, 1, 0, *([0]*6),
                   0, 0, 0, 0xffffff, 3, 3, *([0]*9), 0, 1, 2)
studio = {"devices": [{"id": "EV1", "name": "打开模型", "type": "charger", "suggested": True,
                       "at": [0, 0, 0], "status": ["取消"], "fields": []}],
          "chat": [{"role": "user", "text": "private chat"}]}
meta = {"changes": "{}", "source": "", "selected": 0, "name": "另存项目", "studio": json.dumps(studio)}
header = json.dumps(meta).encode()
try:
    fixture.write_bytes(b"AISTWIN1" + struct.pack("<I", len(header)) + header + mesh)
    subprocess.run(["node", str(root / "publish-offline.mjs"), str(fixture), str(published), "en"], check=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
        tab = browser.new_page(offline=True, viewport={"width": 960, "height": 650})
        tab.set_default_timeout(5000)
        errors = []
        tab.on("pageerror", lambda e: errors.append(str(e)))
        tab.add_init_script("window.sent=[];window.webkit={messageHandlers:{host:{postMessage:m=>sent.push(m)}}}")
        tab.goto(viewer.as_uri())
        lang = tab.locator("#language")
        prompt = tab.locator("#aiPanel textarea")
        prompt.fill("新建项目")
        lang.select_option("zh-TW")
        assert tab.inner_text("#open") == "開啟模型"
        lang.select_option("en")
        assert prompt.input_value() == "新建项目"
        assert tab.inner_text("#open") == "Open Model"
        assert tab.evaluate("document.body.scrollWidth <= innerWidth && document.querySelector('header').scrollWidth<=innerWidth")
        tab.click("#open")
        assert tab.evaluate("sent.some(x=>x.action==='open') && sent.some(x=>x.action==='language'&&x.language==='en')")
        tab.reload()
        assert lang.input_value() == "en"
        tab.click(".hello button")
        assert prompt.input_value().startswith("Add a simulated")
        tab.evaluate("""([mesh,meta])=>{
            receive('begin',{length:atob(mesh).length});receive('chunk',{offset:0,text:mesh});receive('done',meta);
        }""", [base64.b64encode(mesh).decode(), meta])
        tab.click('[data-right="inspect"]')
        tab.click("#hide")
        assert tab.inner_text("#hide") == "Show"
        lang.select_option("zh-TW")
        assert tab.inner_text("#hide") == "顯示"
        assert tab.inner_text("#name") == "另存项目"
        tab.click("#hide")
        assert tab.inner_text("#hide") == "隱藏"
        lang.select_option("en")
        tab.click('[data-left="devices"]')
        tab.click("#deviceList summary")
        tab.click("#deviceList button")
        tab.wait_for_selector("#sensorCard")
        assert tab.inner_text("#sensorCard b") == "打开模型"
        assert tab.inner_text("#sensorCard .value") == "取消"
        assert "Charger" in tab.inner_text("#sensorCard .facts")
        assert "Simulated data" in tab.inner_text("#sensorCard .facts")
        lang.select_option("zh-TW")
        assert "充電樁" in tab.inner_text("#sensorCard .facts")
        assert tab.inner_text("#sensorCard b") == "打开模型"
        tab.goto(published.as_uri())
        tab.wait_for_selector("#stage canvas")
        assert lang.input_value() == "en"
        assert not tab.evaluate("'chat' in JSON.parse(atob(offline.studio))")
        assert "Charger" in tab.text_content("#layerBox")
        tab.locator("#deviceList button").evaluate("el=>el.click()")
        assert "Suggested position" in tab.inner_text("#sensorCard .facts")
        assert "Simulated data, not field readings" in tab.inner_text("#sensorCard .facts")
        lang.select_option("zh-CN")
        assert "充电桩" in tab.text_content("#layerBox")
        assert "模拟数据，非现场读数" in tab.inner_text("#sensorCard .facts")
        assert tab.inner_text("#isolate") == "单独查看"
        assert not errors, errors
        browser.close()
    print("Language selection, persistence, actions, project content and offline publication OK")
finally:
    fixture.unlink(missing_ok=True)
    published.unlink(missing_ok=True)
