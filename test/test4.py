import asyncio, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).resolve().parent / "out"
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
        # raya gruesa con el lápiz
        await page.click("#side .tb[aria-label='Grosor y opciones']"); await page.wait_for_timeout(200)
        await page.locator(".pop input[type=range]").first.fill("40"); await page.mouse.click(5,5)
        await page.mouse.move(*sp(120,640)); await page.mouse.down(); await page.mouse.move(*sp(600,640), steps=12); await page.mouse.up()
        # borrador
        await page.click("#tools [data-t=eraser]"); await page.wait_for_timeout(200)
        # 1) abrir opciones y mover el deslizador: debe verse el círculo al centro
        await page.click("#side .tb[aria-label='Grosor y opciones']"); await page.wait_for_timeout(200)
        await page.locator(".pop input[type=range]").first.fill("120"); await page.wait_for_timeout(250)
        await page.screenshot(path=OUT/"40_eraser_slider.png")
        vis1 = await page.evaluate("__mc.tool")
        await page.mouse.click(5,5); await page.wait_for_timeout(1700)
        # 2) borrar y ver el círculo en pleno gesto (dedo/lápiz apoyado)
        await page.mouse.move(*sp(250,640)); await page.mouse.down(); await page.mouse.move(*sp(330,640), steps=6)
        await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"41_eraser_stroke.png")
        await page.mouse.up(); await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"42_eraser_after.png")
        await page.wait_for_timeout(1000)
        await page.screenshot(path=OUT/"43_eraser_gone.png")
        # 3) cambiar a lápiz: no debe haber círculo
        print("herramienta:", vis1, "| errores:", "; ".join(logs) or "ninguno")
        await b.close()
asyncio.run(main())
