import asyncio, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).resolve().parent / "out"
async def alpha(page, px, py):
    return await page.evaluate("""([x,y])=>{ const P=__mc.P; const c=__mc.E.ctx[P.layers[0].id]; return c.getImageData(x,y,1,1).data[3]; }""", [px,py])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page(); logs=[]
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type=="error" else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1800)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Vertical"); await page.click("text=Crear animación"); await page.wait_for_timeout(700)
        box = await page.locator("#view").bounding_box(); V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
        sp = lambda px,py: (box["x"]+V["x"]+px*V["s"], box["y"]+V["y"]+py*V["s"])
        await page.evaluate("__mc.ST.pen.size=80")
        for y in (300, 700, 1000):   # tres rayas gruesas
            await page.mouse.move(*sp(100,y)); await page.mouse.down(); await page.mouse.move(*sp(620,y), steps=10); await page.mouse.up()
        await page.wait_for_timeout(300)
        print("antes: alpha =", await alpha(page, 360, 300), await alpha(page, 360, 700), await alpha(page, 360, 1000))
        await page.click("#tools [data-t=eraser]")
        await page.evaluate("__mc.ST.eraser.size=120")
        # 1) 50%: ida y vuelta varias veces sobre el mismo lugar, en un solo trazo
        await page.evaluate("__mc.ST.eraser.opacity=0.5")
        await page.mouse.move(*sp(200,300)); await page.mouse.down()
        for _ in range(3):
            await page.mouse.move(*sp(520,300), steps=8); await page.mouse.move(*sp(200,300), steps=8)
        await page.mouse.up(); await page.wait_for_timeout(300)
        print("50% (ida y vuelta x3): alpha centro =", await alpha(page, 360, 300), "(esperado ~128)  | fuera =", await alpha(page, 40, 300))
        await page.screenshot(path=OUT/"50_eraser_soft.png")
        # 2) 20%
        await page.evaluate("__mc.ST.eraser.opacity=0.2")
        await page.mouse.move(*sp(200,700)); await page.mouse.down(); await page.mouse.move(*sp(520,700), steps=10); await page.mouse.up(); await page.wait_for_timeout(300)
        print("20%: alpha =", await alpha(page, 360, 700), "(esperado ~204)")
        # 3) 100% sigue borrando todo
        await page.evaluate("__mc.ST.eraser.opacity=1")
        await page.mouse.move(*sp(200,1000)); await page.mouse.down(); await page.mouse.move(*sp(520,1000), steps=10); await page.mouse.up(); await page.wait_for_timeout(300)
        print("100%: alpha =", await alpha(page, 360, 1000), "(esperado 0)")
        # 4) deshacer x3 restaura
        for _ in range(3):
            await page.click("#bUndo"); await page.wait_for_timeout(250)
        print("tras deshacer: alpha =", await alpha(page, 360, 300), await alpha(page, 360, 700), await alpha(page, 360, 1000))
        # 5) panel de opciones
        await page.click("#side .tb[aria-label='Grosor y opciones']"); await page.wait_for_timeout(250)
        await page.screenshot(path=OUT/"51_eraser_opts.png")
        print("\n".join(logs) or "sin errores en consola")
        await b.close()
asyncio.run(main())
