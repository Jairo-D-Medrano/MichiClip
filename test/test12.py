import asyncio, pathlib, base64, zipfile, io
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).parent / "out"; OUT.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required"])
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page(); logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1500)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Cuadrado"); await page.click("text=Crear animación"); await page.wait_for_timeout(700)
        box = await page.locator("#view").bounding_box(); V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
        sp = lambda x,y: (box["x"]+V["x"]+x*V["s"], box["y"]+V["y"]+y*V["s"])
        W = await page.evaluate("__mc.P.w")
        lay = "const l=__mc.P.layers.find(l=>l.id===__mc.activeLayer); const c=__mc.E.ctx[l.id]"
        alpha = lambda x,y: page.evaluate("([x,y])=>{"+lay+"; return c.getImageData(x,y,1,1).data[3];}",[x,y])
        px = lambda x,y: page.evaluate("""async([x,y])=>{const P=__mc.P; const c=document.createElement('canvas'); c.width=P.w; c.height=P.h; const k=c.getContext('2d'); await __mc.composeFrame(P.frames[__mc.cur],k,P.w,P.h); return [...k.getImageData(x,y,1,1).data].slice(0,3);}""",[x,y])
        await page.evaluate("__mc.ST.color='#0000ff'; __mc.ST.pen.size=40; __mc.ST.pen.smooth=0; __mc.ST.brush='pen'; __mc.ST.sym.mode='off'")
        # 1) dibujar desde fuera de la hoja
        await page.mouse.move(*sp(480,-60)); await page.mouse.down(); await page.mouse.move(*sp(480,500),steps=10); await page.mouse.up(); await page.wait_for_timeout(250)
        print("1) trazo desde fuera (arriba): borde sup", await alpha(480,3), "centro", await alpha(480,300))
        # 2) imagen de fondo por la interfaz
        await page.click("#bMore"); await page.wait_for_timeout(250); await page.click(".menu >> text=Importar imagen o video"); await page.wait_for_timeout(300)
        async with page.expect_file_chooser() as fc:
            await page.click(".imp >> text=Imagen de fondo")
        await (await fc.value).set_files("/tmp/assets/img.png"); await page.wait_for_timeout(1500)
        print("2) capas:", await page.evaluate("__mc.P.layers.map(l=>l.name+':'+l.opacity)"), "pixel fondo (rojo)", await px(10,10), "trazo azul encima", await px(480,300))
        await page.keyboard.press("Control+z"); await page.wait_for_timeout(500)
        print("   undo -> capas", await page.evaluate("__mc.P.layers.length"))
        await page.keyboard.press("Control+y"); await page.wait_for_timeout(500)
        # 3) video
        await page.click("#side .tb[aria-label=Capas]"); await page.mouse.click(5,5)
        await page.evaluate("__mc.goFrame(0)")
        await page.click("#bMore"); await page.wait_for_timeout(250); await page.click(".menu >> text=Importar imagen o video"); await page.wait_for_timeout(300)
        async with page.expect_file_chooser() as fc:
            await page.click(".imp >> text=Video a cuadros")
        await (await fc.value).set_files("/tmp/assets/test.webm"); await page.wait_for_timeout(2500)
        await page.screenshot(path=str(OUT/"t12_video.png"))
        await page.click(".sheet >> text=12 fps"); await page.wait_for_timeout(200)
        await page.click(".sheet >> text=Crear cuadros"); await page.wait_for_timeout(500)
        for i in range(60):
            if await page.locator(".sheet").count()==0: break
            await page.wait_for_timeout(500)
        nf = await page.evaluate("__mc.P.frames.length"); vl = await page.evaluate("__mc.P.layers.find(l=>l.name==='Video')")
        print("3) cuadros:", nf, "capa video:", vl and vl["name"], "todos con video:", await page.evaluate("__mc.P.frames.every(f=>f.has[__mc.P.layers.find(l=>l.name==='Video').id])"))
        a = await px(160,160); await page.evaluate("__mc.goFrame(%d)"%(nf-1)); await page.wait_for_timeout(500); c2 = await px(160,160)
        print("   color cuadro 1 vs último en el centro:", a, c2)
        # 4) tamaño
        await page.evaluate("__mc.goFrame(0)"); await page.wait_for_timeout(300)
        n_before = await page.evaluate("__mc.P.frames.length")
        await page.evaluate("__mc.resizeProject(600,400,'fit',()=>{})"); await page.wait_for_timeout(2500)
        print("4) tamaño:", await page.evaluate("[__mc.P.w,__mc.P.h]"), "cuadros", await page.evaluate("__mc.P.frames.length"), "==", n_before, "pixel esquina (fondo/video)", await px(5,5), "trazo (alto 400 → y=?)", await px(150,208))
        await page.evaluate("__mc.resizeProject(500,500,'crop',()=>{})"); await page.wait_for_timeout(2000)
        print("   crop:", await page.evaluate("[__mc.P.w,__mc.P.h]"))
        # 5) zip
        z = await page.evaluate("""async()=>{ const blob=await __mc.makePngZip(0.5,()=>{}); const u=new Uint8Array(await blob.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=8192) s+=String.fromCharCode.apply(null,u.subarray(i,i+8192)); return btoa(s); }""")
        zb = base64.b64decode(z); zf = zipfile.ZipFile(io.BytesIO(zb))
        print("5) zip:", len(zb), "bytes", "testzip:", zf.testzip(), "archivos", len(zf.namelist()), zf.namelist()[:2], "png ok", zf.read(zf.namelist()[0])[:4]==b'\x89PNG')
        # 6) perspectiva
        await page.evaluate("__mc.goFrame(0)"); await page.wait_for_timeout(300)
        await page.evaluate("__mc.makeTextFloat('HOLA', {x:250,y:250})"); await page.wait_for_timeout(200)
        w0 = await page.evaluate("[__mc.LZ.bw,__mc.LZ.bh]")
        await page.evaluate("__mc.togglePersp()")
        await page.evaluate("(()=>{const q=__mc.LZ.q; q[0][0]+=q[1][0]*0.5; q[1][0]-=q[1][0]*0.5; })()")  # estrecha el borde de arriba
        info = await page.evaluate("({q:__mc.LZ.q.map(a=>a.map(Math.round)), has:!!__mc.LZ.q})")
        await page.screenshot(path=str(OUT/"t12_persp.png"))
        await page.evaluate("__mc.togglePersp()")
        print("6) persp:", info, "bw,bh antes", w0, "después", await page.evaluate("[__mc.LZ.bw,__mc.LZ.bh,!!__mc.LZ.q]"))
        # identidad: warp con esquinas = rectángulo ≈ original
        d = await page.evaluate("""()=>{ const w=120,h=80; const s=document.createElement('canvas'); s.width=w; s.height=h; const x=s.getContext('2d'); const g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,'#f00'); g.addColorStop(1,'#00f'); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle='#0f0'; x.fillRect(30,20,40,30);
          const a=document.createElement('canvas'); a.width=w; a.height=h; a.getContext('2d').drawImage(s,0,0);
          const b=document.createElement('canvas'); b.width=w; b.height=h; __mc.drawWarp(b.getContext('2d'), s, [[0,0],[w,0],[w,h],[0,h]], w, h, 8);
          const da=a.getContext('2d').getImageData(0,0,w,h).data, db=b.getContext('2d').getImageData(0,0,w,h).data; let m=0,bad=0; for(let i=0;i<da.length;i+=4){ const e=Math.abs(da[i]-db[i])+Math.abs(da[i+1]-db[i+1])+Math.abs(da[i+2]-db[i+2])+Math.abs(da[i+3]-db[i+3]); if(e>40) bad++; m=Math.max(m,e);} return {max:m,bad,total:w*h}; }""")
        print("   warp identidad:", d)
        await page.evaluate("__mc.LZ.phase && document.querySelector('#selbar') && 0")
        await page.click("#selbar >> text=Listo"); await page.wait_for_timeout(300)
        # 7) carpetas
        await page.click("#bBack"); await page.wait_for_timeout(800)
        await page.click("#hMore"); await page.wait_for_timeout(250); await page.click(".menu >> text=Nueva carpeta"); await page.wait_for_timeout(300)
        await page.fill(".sheet input", "Mis pruebas"); await page.click(".sheet >> text=Guardar"); await page.wait_for_timeout(400)
        print("7) chips:", await page.locator(".fchip").all_inner_texts(), "| tarjetas visibles (carpeta vacía):", await page.locator(".card").count())
        await page.click(".fchip >> text=Todas"); await page.wait_for_timeout(300)
        await page.click(".card .more"); await page.wait_for_timeout(250); await page.click(".menu >> text=Mover a carpeta"); await page.wait_for_timeout(250)
        await page.click(".sheet .chip >> text=Mis pruebas"); await page.wait_for_timeout(400)
        print("   proyecto.folder =", await page.evaluate("__mc.projects[0].folder"))
        await page.click(".fchip >> text=Sin carpeta"); await page.wait_for_timeout(300); print("   en «Sin carpeta»:", await page.locator(".card").count())
        await page.click(".fchip >> text=Mis pruebas"); await page.wait_for_timeout(300); print("   en «Mis pruebas»:", await page.locator(".card").count())
        await page.screenshot(path=str(OUT/"t12_carpetas.png"))
        print("ERRORES:", logs)
        await b.close()
asyncio.run(main())
