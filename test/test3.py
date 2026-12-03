import asyncio, base64, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).resolve().parent / "out"
URL = "http://127.0.0.1:8765/index.html"
async def new_with(page, w, h, shot=None):
    await page.click("#hNew"); await page.wait_for_timeout(250)
    await page.click(".sheet >> text=Personalizado"); await page.wait_for_timeout(150)
    inputs = page.locator(".sheet input[type=number]")
    await inputs.nth(0).fill(str(w)); await inputs.nth(1).fill(str(h))
    if shot: await page.screenshot(path=OUT/shot)
    await page.locator(".sheet input[type=number]").nth(1).blur()
    await page.wait_for_timeout(100)
    await page.click("text=Crear animación"); await page.wait_for_timeout(700)
    return await page.evaluate("[__mc.P.w, __mc.P.h]")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page(); logs=[]
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type=="error" else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto(URL); await page.wait_for_timeout(1800)
        # 1) tamaño pedido normal, impar
        print("801x555 ->", await new_with(page, 801, 555, "30_custom_sheet.png"))
        box = await page.locator("#view").bounding_box(); V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
        x = box["x"]+V["x"]+400*V["s"]; y = box["y"]+V["y"]+270*V["s"]
        await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+120*V["s"],y+40*V["s"],steps=8); await page.mouse.up()
        await page.wait_for_timeout(300)
        await page.screenshot(path=OUT/"31_custom_editor.png")
        # exportar video y gif con tamaño impar
        r = await page.evaluate("""async()=>{ await __mc.flush(); const g=await __mc.makeGif(1,()=>{}); const v=await __mc.makeVideo(1,1,()=>{}); return [g.size, v.type, v.size]; }""")
        print("export gif/video:", r)
        await page.click("#bBack"); await page.wait_for_timeout(700)
        await page.screenshot(path=OUT/"32_home_custom.png")
        # 2) demasiado grande: 3000x3000 -> ajustado
        print("3000x3000 ->", await new_with(page, 3000, 3000))
        await page.click("#bBack"); await page.wait_for_timeout(500)
        # 3) muy chico y muy ancho
        print("10x50 ->", await new_with(page, 10, 50))
        await page.click("#bBack"); await page.wait_for_timeout(500)
        print("2000x1500 ->", await new_with(page, 2000, 1500))
        await page.click("#bBack"); await page.wait_for_timeout(500)
        # 4) recuerda el último tamaño
        await page.click("#hNew"); await page.wait_for_timeout(250)
        print("recordado:", await page.evaluate("[...document.querySelectorAll('.sheet input[type=number]')].map(i=>i.value)"), "| formato activo:", await page.evaluate("document.querySelector('.fmt.on b').textContent"))
        await page.click(".sheet >> text=1080 × 1920"); await page.wait_for_timeout(100)
        await page.click(".sheet button[aria-label='Intercambiar ancho y alto']"); await page.wait_for_timeout(100)
        print("1080x1920 + intercambiar:", await page.evaluate("[...document.querySelectorAll('.sheet input[type=number]')].map(i=>i.value)"))
        await page.screenshot(path=OUT/"33_custom_quick.png")
        # 5) presets siguen bien
        await page.click(".sheet >> text=Vertical"); await page.click("text=Crear animación"); await page.wait_for_timeout(600)
        print("preset Vertical ->", await page.evaluate("[__mc.P.w, __mc.P.h]"))
        print("\n".join(logs) or "sin errores en consola")
        await b.close()
asyncio.run(main())
