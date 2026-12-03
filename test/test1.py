import asyncio, sys, math, base64, pathlib
from playwright.async_api import async_playwright

OUT = pathlib.Path(__file__).resolve().parent / "out"; OUT.mkdir(exist_ok=True)
URL = "http://127.0.0.1:8765/index.html"

async def stroke(page, pts, steps=1):
    await page.mouse.move(*pts[0]); await page.mouse.down()
    for p in pts[1:]:
        await page.mouse.move(*p, steps=steps)
    await page.mouse.up()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required"])
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page()
        logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}"))
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto(URL)
        await page.wait_for_timeout(400)
        await page.screenshot(path=OUT/"00_splash.png")
        await page.wait_for_timeout(1400)
        await page.screenshot(path=OUT/"01_home_empty.png")
        await page.click("#hNew")
        await page.wait_for_timeout(300)
        await page.screenshot(path=OUT/"02_new.png")
        await page.click("text=Crear animación")
        await page.wait_for_timeout(600)
        await page.screenshot(path=OUT/"03_editor.png")
        box = await page.locator("#view").bounding_box()
        V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
        def sp(px, py):  # proyecto -> pantalla
            return (box["x"] + V["x"] + px * V["s"], box["y"] + V["y"] + py * V["s"])
        # círculo
        pts = [sp(360 + 150*math.cos(t/40*2*math.pi), 500 + 150*math.sin(t/40*2*math.pi)) for t in range(41)]
        await stroke(page, pts)
        await stroke(page, [sp(200, 900), sp(520, 900)], steps=10)
        await page.wait_for_timeout(300)
        await page.screenshot(path=OUT/"04_drawn.png")
        # relleno dentro del círculo
        await page.click("#tools [data-t=fill]")
        await page.mouse.click(*sp(360, 500))
        await page.wait_for_timeout(200)
        # nuevo cuadro
        await page.click("#bAdd")
        await page.wait_for_timeout(400)
        await page.click("#tools [data-t=pen]")
        pts = [sp(400 + 150*math.cos(t/40*2*math.pi), 600 + 150*math.sin(t/40*2*math.pi)) for t in range(41)]
        await stroke(page, pts)
        await page.wait_for_timeout(500)
        await page.screenshot(path=OUT/"05_frame2_onion.png")
        # lazo
        await page.click("#tools [data-t=lasso]")
        await stroke(page, [sp(220, 420), sp(600, 420), sp(600, 800), sp(220, 800), sp(220, 430)], steps=6)
        await page.wait_for_timeout(200)
        a = sp(400, 600); bpt = sp(400, 300)
        await stroke(page, [a, bpt], steps=8)
        await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"06_lasso.png")
        await page.click("#selbar >> text=Listo")
        await page.wait_for_timeout(200)
        # duplicar y otro cuadro
        await page.click("#bDup")
        await page.wait_for_timeout(600)
        # undo/redo
        n_before = await page.evaluate("__mc.P.frames.length")
        await page.click("#bUndo"); await page.wait_for_timeout(500)
        n_after = await page.evaluate("__mc.P.frames.length")
        await page.click("#bRedo"); await page.wait_for_timeout(500)
        n_redo = await page.evaluate("__mc.P.frames.length")
        print("frames before/after undo/redo", n_before, n_after, n_redo)
        # capas
        await page.click("#side .tb[aria-label=Capas]")
        await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"07_layers.png")
        await page.mouse.click(5, 5)
        # color
        await page.click("#side .tb[aria-label=Color]")
        await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"08_colors.png")
        await page.mouse.click(5, 5)
        # play
        await page.click("#bPlay")
        await page.wait_for_timeout(700)
        await page.screenshot(path=OUT/"09_playing.png")
        await page.click("#bPlay")
        await page.wait_for_timeout(300)
        # frame menu
        await page.click("#strip .fr.cur")
        await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"10_framemenu.png")
        await page.mouse.click(5, 5)
        # exportar GIF
        res = await page.evaluate("""async () => { await __mc.flush(); const b = await __mc.makeGif(0.5, ()=>{}); const u8 = new Uint8Array(await b.arrayBuffer()); let s=''; for (let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s); }""")
        (OUT/"anim.gif").write_bytes(base64.b64decode(res))
        vm = await page.evaluate("__mc.videoMime()")
        print("video mime:", vm)
        if vm:
            res = await page.evaluate("""async () => { const b = await __mc.makeVideo(0.5, 1, ()=>{}); const u8 = new Uint8Array(await b.arrayBuffer()); let s=''; for (let i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return [b.type, btoa(s)]; }""")
            ext = "mp4" if res[0] == "video/mp4" else "webm"
            (OUT/("anim."+ext)).write_bytes(base64.b64decode(res[1]))
            print("video", res[0], len(base64.b64decode(res[1])))
        # export sheet UI
        await page.click("#bMore"); await page.wait_for_timeout(150)
        await page.click("text=Exportar video o GIF"); await page.wait_for_timeout(200)
        await page.click(".sheet >> text=GIF animado"); await page.wait_for_timeout(100)
        await page.click(".sheet >> text=Crear"); await page.wait_for_timeout(2500)
        await page.screenshot(path=OUT/"11_export.png")
        await page.click(".sheet .sh-h button")
        # volver al inicio
        await page.click("#bBack")
        await page.wait_for_timeout(800)
        await page.screenshot(path=OUT/"12_home.png")
        # reabrir y verificar persistencia
        await page.reload(); await page.wait_for_timeout(1500)
        await page.click(".card .th")
        await page.wait_for_timeout(800)
        info = await page.evaluate("({n:__mc.P.frames.length, has: __mc.P.frames.map(f=>Object.keys(f.has).length)})")
        print("after reload:", info)
        await page.screenshot(path=OUT/"13_reopen.png")
        # landscape
        await page.set_viewport_size({"width": 800, "height": 390})
        await page.wait_for_timeout(400)
        await page.screenshot(path=OUT/"14_landscape.png")
        print("\n".join(logs) or "no console output")
        await b.close()

asyncio.run(main())
