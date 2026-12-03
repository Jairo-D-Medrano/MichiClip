import asyncio, base64, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).parent / "out"; OUT.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page(); logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1800)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Vertical"); await page.click("text=Crear animación"); await page.wait_for_timeout(700)
        box = await page.locator("#view").bounding_box(); V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
        sp = lambda px, py: (box["x"] + V["x"] + px * V["s"], box["y"] + V["y"] + py * V["s"])
        async def stroke(a, c):
            await page.mouse.move(*sp(*a)); await page.mouse.down(); await page.mouse.move(*sp(*c), steps=6); await page.mouse.up(); await page.wait_for_timeout(200)
        alpha = lambda lname, x, y: page.evaluate("""([n,x,y])=>{const P=__mc.P, l=P.layers.find(l=>l.name===n); if(!l) return null; return __mc.E.ctx[l.id].getImageData(x,y,1,1).data[3];}""", [lname, x, y])
        names = lambda: page.evaluate("__mc.P.layers.map(l=>l.name+(l.locked?'🔒':'')+'/'+l.opacity)")
        # --- capa 1: trazo grueso en cuadro 1
        await page.evaluate("__mc.ST.pen.size=40"); 
        await stroke((100, 300), (500, 300))
        print("1) alpha capa 1 en (300,300):", await alpha("Capa 1", 300, 300))
        # --- nueva capa y trazo en ella
        await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(200)
        await page.screenshot(path=str(OUT / "t7_capas_popover.png"))
        await page.click(".lbtns button >> text=Nueva"); await page.wait_for_timeout(400)
        await page.mouse.click(5, 5); await page.wait_for_timeout(200)
        await stroke((300, 200), (300, 500))
        print("2) capas:", await names(), "| alpha capa 2 (300,400):", await alpha("Capa 2", 300, 400))
        # --- cuadro 2 con algo en cada capa
        await page.click("#bAdd"); await page.wait_for_timeout(500)
        await stroke((100, 700), (500, 700))
        print("3) cuadro", await page.evaluate("__mc.cur + 1"), "capa activa:", await page.evaluate("__mc.P.layers.find(l=>l.id===1) ? 0 : 0"))
        # --- bloquear capa activa y tratar de dibujar
        await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(200)
        await page.click(".lbtns button >> text=Bloquear"); await page.wait_for_timeout(200)
        print("4) tras bloquear:", await names())
        await page.mouse.click(5, 5); await page.wait_for_timeout(200)
        before = await alpha("Capa 2", 300, 900)
        await stroke((100, 900), (500, 900))
        print("   alpha antes/después de dibujar en capa bloqueada:", before, await alpha("Capa 2", 300, 900), "| aviso:", (await page.inner_text("#toast")).strip())
        # borrar capa bloqueada también
        await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(200)
        await page.click(".lbtns button >> text=Liberar"); await page.wait_for_timeout(200)
        print("   tras liberar:", await names())
        await page.mouse.click(5, 5)
        # --- duplicar capa 2
        await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(200)
        await page.click(".lbtns button >> text=Duplicar"); await page.wait_for_timeout(900)
        print("5) tras duplicar:", await names(), "| activa:", await page.evaluate("__mc.P.layers.find(l=>l.id===(document.querySelector('.lrow.on')?0:0))?0:0"))
        await page.screenshot(path=str(OUT / "t7_capas_dup.png"))
        await page.mouse.click(5, 5); await page.wait_for_timeout(200)
        print("   alpha copia cuadro 2 (300,700) en 'Copia de Capa 2':", await alpha("Copia de Capa 2", 300, 700), "(la capa 2 tiene trazo en (300,700)? ->", await alpha("Capa 2", 300, 700), ")")
        await page.evaluate("__mc.goFrame(0)"); await page.wait_for_timeout(700)
        print("   cuadro 1: alpha copia (300,400):", await alpha("Copia de Capa 2", 300, 400), "| original:", await alpha("Capa 2", 300, 400))
        # --- fusionar copia con la de abajo (Capa 2)
        await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(200)
        await page.click(".lbtns button >> text=Fusionar"); await page.wait_for_timeout(1200)
        print("6) tras fusionar:", await names(), "| toast:", (await page.inner_text("#toast")).strip())
        print("   alpha fusionada cuadro 1 (300,400):", await alpha("Capa 2", 300, 400))
        await page.evaluate("__mc.goFrame(1)"); await page.wait_for_timeout(700)
        print("   alpha fusionada cuadro 2 (300,700):", await alpha("Capa 2", 300, 700))
        await page.mouse.click(5, 5); await page.wait_for_timeout(200)
        # --- deshacer fusión
        await page.click("#bUndo"); await page.wait_for_timeout(1000)
        print("7) deshacer fusión:", await names())
        await page.click("#bRedo"); await page.wait_for_timeout(1000)
        print("   rehacer:", await names())
        # --- teclas arriba/abajo cambian de capa
        await page.keyboard.press("ArrowDown"); await page.wait_for_timeout(150)
        print("8) tras flecha abajo capa activa:", await page.evaluate("__mc.P.layers.findIndex(l=>document.querySelector('#side .badge').textContent==String(__mc.P.layers.indexOf(l)+1))+1"), "(badge)", await page.inner_text("#side .badge"))
        await page.keyboard.press("ArrowUp"); await page.wait_for_timeout(150)
        print("   tras flecha arriba:", await page.inner_text("#side .badge"))
        await page.keyboard.press("o"); print("   O (papel cebolla):", await page.evaluate("__mc.ST.onion.on")); await page.keyboard.press("o")
        # --- cuadrícula
        await page.click("#bMore"); await page.wait_for_timeout(200)
        await page.click(".menu >> text=Cuadrícula"); await page.wait_for_timeout(250)
        await page.click(".switch"); await page.wait_for_timeout(250)
        await page.screenshot(path=str(OUT / "t7_grid_pop.png"))
        print("9) grid on:", await page.evaluate("__mc.ST.grid.on"), "size", await page.evaluate("__mc.ST.grid.size"))
        await page.mouse.click(5, 120); await page.wait_for_timeout(300)
        await page.screenshot(path=str(OUT / "t7_grid.png"))
        # --- lazo doble toque
        await page.click("#tools [data-t=lasso]"); await page.wait_for_timeout(150)
        for _ in range(2):
            await page.mouse.move(*sp(300, 300)); await page.mouse.down(); await page.mouse.up(); await page.wait_for_timeout(120)
        print("10) tras doble toque con el lazo, fase:", await page.evaluate("__mc.LZ.phase"))
        await page.screenshot(path=str(OUT / "t7_lazo.png"))
        await page.click("#selbar button >> text=Listo"); await page.wait_for_timeout(300)
        # --- exportar: abrir hoja y capturar
        await page.evaluate("__mc.ST.grid.on=false")
        await page.click("#bMore"); await page.wait_for_timeout(200)
        await page.click(".menu >> text=Exportar"); await page.wait_for_timeout(300)
        await page.click(".chip >> text=GIF animado"); await page.wait_for_timeout(200)
        await page.screenshot(path=str(OUT / "t7_export_gif.png"))
        await page.click(".chip >> text=Video"); await page.wait_for_timeout(200)
        await page.screenshot(path=str(OUT / "t7_export_video.png"))
        print("11) chips de video:", await page.locator(".sheet .chip").all_inner_texts())
        await page.mouse.click(5, 5)
        # --- exportar real vía funciones
        r = await page.evaluate("""async()=>{
          const out={};
          const g1 = await __mc.makeGif(0.5, ()=>{}, {transparent:true});
          out.gifT = g1.size;
          const u = new Uint8Array(await g1.arrayBuffer());
          out.hdr = String.fromCharCode(...u.slice(0,6));
          // buscar GCE con flag transparente
          let found=0; for (let i=0;i<u.length-8;i++) if (u[i]==0x21&&u[i+1]==0xF9&&u[i+2]==4) { found++; out.flag = u[i+3]; out.tidx = u[i+6]; }
          out.gce = found;
          // decodificar con el navegador y revisar el píxel de fondo
          const bm = await createImageBitmap(g1); const c=document.createElement('canvas'); c.width=bm.width; c.height=bm.height; const x=c.getContext('2d'); x.drawImage(bm,0,0);
          out.size=[bm.width,bm.height];
          out.bgAlpha = x.getImageData(5,5,1,1).data[3];
          out.inkAlpha = x.getImageData(Math.round(300*0.5),Math.round(300*0.5),1,1).data[3];
          const g2 = await __mc.makeGif(0.5, ()=>{});
          const bm2 = await createImageBitmap(g2); const c2=document.createElement('canvas'); c2.width=bm2.width; c2.height=bm2.height; const x2=c2.getContext('2d'); x2.drawImage(bm2,0,0);
          out.bgAlphaOpaque = x2.getImageData(5,5,1,1).data[3];
          return out; }""")
        print("12) GIF transparente:", r)
        r = await page.evaluate("""async()=>{
          const mime = __mc.videoMime(); if(!mime) return 'sin video';
          const v = await __mc.makeVideo(1, 1, ()=>{}, {target:[1080,1080]});
          return {type:v.type, size:v.size};
        }""")
        print("13) video con ajuste Instagram cuadrado:", r)
        print("errores:", logs)
        await b.close()
asyncio.run(main())
