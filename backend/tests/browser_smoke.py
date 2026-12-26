import tempfile
from pathlib import Path

import cv2
from playwright.sync_api import sync_playwright, expect
from ultralytics.utils import ASSETS


with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
    clip = Path(folder) / "sample.webm"
    frame = cv2.imread(str(ASSETS / "bus.jpg"))
    writer = cv2.VideoWriter(str(clip), cv2.VideoWriter_fourcc(*"VP80"), 10, (540, 720))
    for _ in range(100):
        writer.write(cv2.resize(frame, (540, 720)))
    writer.release()
    browser = p.chromium.launch(channel="msedge", args=[
        "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    page = browser.new_page()
    page.on("pageerror", lambda error: print(error))
    page.goto("http://127.0.0.1:5173")
    try:
        for mode in ["simulation", "file", "webcam"]:
            if mode != "simulation":
                page.get_by_text("Configure", exact=True).click()
                page.locator("select[name=mode]").select_option(mode)
                if mode == "file":
                    page.locator("input[type=file]").set_input_files(clip)
                page.get_by_text("Apply & start").click()
            expect(page.locator("header")).to_contain_text("Stop", timeout=60000)
            count = int(page.locator("section").first.locator("div").inner_text())
            print(mode, count)
            if mode != "webcam":
                assert count > 0
            page.get_by_text("Stop", exact=True).click()
    except Exception:
        print(page.locator("body").inner_text()[:500])
        raise
    finally:
        browser.close()
