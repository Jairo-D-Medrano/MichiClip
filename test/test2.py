import asyncio, math, base64, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).resolve().parent / "out"
URL = "http://127.0.0.1:8765/index.html"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page()
        logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type in ("error",) else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto(URL); await page.wait_for_timeout(1800)
        await page.click("#hNew"); await page.wait_for_timeout(300)
        await page.screenshot(path=OUT/"20_new_fps.png")
        await page.click(".sheet >> text=60 fps")
        await page.click("text=Crear animación"); await page.wait_for_timeout(600)
        print("fps del proyecto:", await page.evaluate("__mc.P.fps"), "| boton:", await page.inner_text("#bFps"))
        # 6 cuadros con un punto que se mueve
        for i in range(6):
            await page.evaluate("""async (i)=>{ }""", i)
            box = await page.locator("#view").bounding_box(); V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
            x = box["x"]+V["x"]+(120+i*90)*V["s"]; y = box["y"]+V["y"]+600*V["s"]
            await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x+6,y+6,steps=3); await page.mouse.up()
            await page.wait_for_timeout(150)
            if i<5: await page.click("#bAdd"); await page.wait_for_timeout(250)
        await page.wait_for_timeout(500)
        # popover de velocidad con chips
        await page.click("#bFps"); await page.wait_for_timeout(250)
        await page.screenshot(path=OUT/"21_fps_pop.png")
        await page.click(".pop >> text=30"); await page.wait_for_timeout(250)
        print("tras elegir 30:", await page.inner_text("#bFps"))
        await page.click(".pop >> text=60"); await page.wait_for_timeout(250)
        print("tras elegir 60:", await page.inner_text("#bFps"))
        await page.mouse.click(5,5)
        # velocidad real de reproducción: cuenta cambios de cuadro durante 2 s
        await page.evaluate("""()=>{ window.__ticks=0; const t=document.getElementById('fcount'); let last=t.textContent; new MutationObserver(()=>{ if(t.textContent!==last){last=t.textContent; window.__ticks++;} }).observe(t,{childList:true,characterData:true,subtree:true}); }""")
        await page.click("#bPlay"); await page.wait_for_timeout(2000)
        ticks = await page.evaluate("window.__ticks")
        await page.click("#bPlay")
        print("cambios de cuadro en 2 s con 60 fps:", ticks, "(esperado ~120)")
        # GIF a 60 fps -> mitad de cuadros, duracion correcta
        res = await page.evaluate("""async()=>{ await __mc.flush(); const b=await __mc.makeGif(0.5,()=>{}); const u8=new Uint8Array(await b.arrayBuffer()); let s=''; for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s); }""")
        (OUT/"anim60.gif").write_bytes(base64.b64decode(res))
        from PIL import Image
        im = Image.open(OUT/"anim60.gif"); durs=[]
        for i in range(im.n_frames): im.seek(i); durs.append(im.info.get("duration"))
        print("GIF 60fps: cuadros", im.n_frames, "duraciones ms", durs, "total", sum(durs), "ms (real: 6 cuadros a 60 fps = 100 ms)")
        # video a 60 fps
        res = await page.evaluate("""async()=>{ const b=await __mc.makeVideo(0.5,3,()=>{}); return [b.type,b.size]; }""")
        print("video 60fps x3:", res)
        # exportar desde la UI con 60 fps: mensaje del GIF
        await page.click("#bMore"); await page.wait_for_timeout(150)
        await page.click("text=Exportar video o GIF"); await page.wait_for_timeout(200)
        await page.click(".sheet >> text=GIF animado"); await page.wait_for_timeout(200)
        await page.screenshot(path=OUT/"22_export_gif60.png")
        print("\n".join(logs) or "sin errores en consola")
        await b.close()
asyncio.run(main())
