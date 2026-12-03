import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=3, has_touch=True)
        page = await ctx.new_page(); logs=[]
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type=="error" else None)
        t0 = None
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1500)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Vertical"); await page.click("text=Crear animación"); await page.wait_for_timeout(700)
        print("bcMax lienzo 720x1280:", await page.evaluate("__mc.bcMax()"))
        # animación larga falsa: 300 cuadros vacíos
        await page.evaluate("""()=>{const P=__mc.P; for(let i=0;i<299;i++) P.frames.push({id:'f'+i, has:{}});}""")
        await page.evaluate("document.querySelector('#bPlay').click()")
        await page.wait_for_timeout(2500)
        r = await page.evaluate("""()=>{const PL=__mc.PL; const b=PL.bmp.filter(x=>x); return {hechos:b.length, w:b[0]&&b[0].width, h:b[0]&&b[0].height, idx:PL.idx}}""")
        print("reproducción de 300 cuadros:", r, "| MB estimados:", round(r['hechos']*r['w']*r['h']*4/1e6))
        await page.evaluate("document.querySelector('#bPlay').click()"); await page.wait_for_timeout(300)
        print("errores:", logs)
        await b.close()
asyncio.run(main())
