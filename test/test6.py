import asyncio, pathlib
from playwright.async_api import async_playwright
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
        T = lambda: page.evaluate("__mc.tool")
        C = lambda: page.evaluate("__mc.ST.color")
        # 1) borrador + color reciente => lápiz
        await page.click("#tools [data-t=eraser]"); print("1) herramienta:", await T())
        await page.click("#side .recs button >> nth=0"); await page.wait_for_timeout(150)
        print("   tras tocar un color reciente:", await T(), "| color", await C())
        # 2) borrador + paleta => lápiz
        await page.click("#tools [data-t=eraser]")
        await page.click("#side .tb[aria-label=Color]"); await page.wait_for_timeout(200)
        await page.click(".cpop .csw >> nth=9"); await page.wait_for_timeout(150)
        print("2) borrador + paleta =>", await T(), "| color", await C())
        # 3) balde -> borrador -> color => vuelve al balde
        await page.click("#tools [data-t=fill]"); await page.click("#tools [data-t=eraser]")
        await page.click("#side .tb[aria-label=Color]"); await page.wait_for_timeout(200)
        await page.click(".cpop .csw >> nth=12"); await page.wait_for_timeout(150)
        print("3) balde -> borrador -> color =>", await T(), "(esperado fill)")
        # 4) con el lápiz, elegir color no cambia nada
        await page.click("#tools [data-t=pen]")
        await page.click("#side .tb[aria-label=Color]"); await page.wait_for_timeout(200)
        await page.click(".cpop .csw >> nth=8"); await page.wait_for_timeout(150)
        print("4) lápiz + color =>", await T(), "| color de la raya:", await C())
        # 5) cuentagotas desde el borrador => lápiz con el color tomado
        await page.mouse.move(*sp(100,400)); await page.mouse.down(); await page.mouse.move(*sp(600,400), steps=8); await page.mouse.up()
        await page.click("#side .tb[aria-label=Color]"); await page.wait_for_timeout(200)
        await page.click(".cpop .csw >> nth=0"); await page.wait_for_timeout(150)   # negro
        await page.click("#tools [data-t=eraser]"); await page.click("#tools [data-t=picker]")
        await page.mouse.click(*sp(300,400)); await page.wait_for_timeout(250)
        print("5) borrador -> cuentagotas sobre la raya =>", await T(), "| color", await C())
        # 6) borrador sigue siendo borrador si NO se elige color
        await page.click("#tools [data-t=eraser]"); await page.mouse.move(*sp(300,400)); await page.mouse.down(); await page.mouse.move(*sp(400,400), steps=4); await page.mouse.up()
        print("6) usar el borrador no cambia de herramienta:", await T())
        print("\n".join(logs) or "sin errores en consola")
        await b.close()
asyncio.run(main())
