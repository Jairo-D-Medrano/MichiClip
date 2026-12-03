import asyncio, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).parent / "out"; OUT.mkdir(exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page(); logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1500)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Cuadrado"); await page.click("text=Crear animación"); await page.wait_for_timeout(700)
        # --- preparar 2 capas con colores conocidos en el cuadro 1
        await page.evaluate("""()=>{const P=__mc.P,E=__mc.E; const a=P.layers[0]; E.ctx[a.id].fillStyle='#ff0000'; E.ctx[a.id].fillRect(100,100,300,300); E.dirty.add(a.id);}""")
        await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(150)
        await page.click(".lbtns button >> text=Nueva"); await page.wait_for_timeout(300)
        await page.evaluate("""()=>{const P=__mc.P,E=__mc.E; const l=P.layers[1]; E.ctx[l.id].fillStyle='#ffff00'; E.ctx[l.id].fillRect(250,250,400,400); E.dirty.add(l.id);}""")
        await page.evaluate("__mc.flush()")
        px = lambda x, y: page.evaluate("""async([x,y])=>{const P=__mc.P; const c=document.createElement('canvas'); c.width=P.w; c.height=P.h; const k=c.getContext('2d'); await __mc.composeFrame(P.frames[__mc.cur],k,P.w,P.h); return [...k.getImageData(x,y,1,1).data].slice(0,4);}""", [x, y])
        print("1) normal: rojo solo", await px(150,150), "| solape (sobre rojo, amarillo encima)", await px(300,300), "| amarillo solo", await px(500,500), "| fondo", await px(10,10))
        # --- modo multiplicar en capa 2
        await page.select_option(".layers select", "multiply"); await page.wait_for_timeout(300)
        print("2) multiplicar: solape (rojo*amarillo = rojo)", await px(300,300), "| amarillo sobre blanco", await px(500,500), "| meta:", await page.locator(".lrow.on .lname small").inner_text())
        await page.screenshot(path=str(OUT / "t9_capas.png"))
        await page.select_option(".layers select", "source-over"); await page.wait_for_timeout(200)
        # --- recorte
        await page.click(".layers .switch >> nth=1"); await page.wait_for_timeout(300)
        print("3) recortada: solape", await px(300,300), "(amarillo) | amarillo fuera del rojo (debe verse blanco)", await px(500,500), "| rojo solo", await px(150,150))
        await page.click(".layers .switch >> nth=1"); await page.wait_for_timeout(200)
        # --- bloqueo de transparencia en capa 2: pintar fuera y dentro
        await page.click(".layers .switch >> nth=0"); await page.wait_for_timeout(200)
        print("4) alock:", await page.evaluate("!!__mc.P.layers[1].alock"))
        await page.mouse.click(5,5); await page.wait_for_timeout(200)
        box = await page.locator("#view").bounding_box(); V = await page.evaluate("({s:__mc.V.s,x:__mc.V.x,y:__mc.V.y})")
        sp = lambda x,y: (box["x"]+V["x"]+x*V["s"], box["y"]+V["y"]+y*V["s"])
        await page.evaluate("__mc.ST.color='#0000ff'; __mc.ST.pen.size=40; __mc.ST.pen.opacity=1")
        await page.mouse.move(*sp(100,800)); await page.mouse.down(); await page.mouse.move(*sp(600,800),steps=6); await page.mouse.up(); await page.wait_for_timeout(200)  # fuera del amarillo (y=800)
        await page.mouse.move(*sp(300,500)); await page.mouse.down(); await page.mouse.move(*sp(600,500),steps=6); await page.mouse.up(); await page.wait_for_timeout(250)  # dentro del amarillo
        al = lambda x,y: page.evaluate("""([x,y])=>{const l=__mc.P.layers[1]; return [...__mc.E.ctx[l.id].getImageData(x,y,1,1).data];}""",[x,y])
        print("   fuera del amarillo (debe seguir transparente):", await al(300,800), "| dentro (debe ser azul):", await al(400,500))
        await page.click(".layers .switch >> nth=0") if False else None
        # --- duración: frame 2 y 3
        await page.evaluate("__mc.P.layers[1].alock=false")
        await page.click("#bAdd"); await page.wait_for_timeout(400)
        await page.click("#bAdd"); await page.wait_for_timeout(400)
        await page.evaluate("__mc.goFrame(1)"); await page.wait_for_timeout(300)
        await page.click(".fr.cur"); await page.wait_for_timeout(250)   # menu del cuadro
        await page.click(".menu >> text=Duración de este cuadro"); await page.wait_for_timeout(250)
        await page.click(".topt .chip >> text=×3"); await page.wait_for_timeout(500)
        print("5) hold:", await page.evaluate("__mc.P.frames.map(f=>f.hold||1)"), "| insignia:", await page.locator("#strip .fr .hold").all_inner_texts())
        r = await page.evaluate("""async()=>{ const g=await __mc.makeGif(0.25,()=>{}); const u=new Uint8Array(await g.arrayBuffer()); const d=[]; for(let i=0;i<u.length-8;i++) if(u[i]==0x21&&u[i+1]==0xF9&&u[i+2]==4) d.push(u[i+4]|(u[i+5]<<8)); return d; }""")
        print("   retardos del GIF (centésimas) a 12 fps:", r, "(esperado [8,25,9] aprox)")
        await page.evaluate("__mc.P.fps=12")
        # deshacer cambia la duración
        await page.click("#bUndo"); await page.wait_for_timeout(500)
        print("   tras deshacer:", await page.evaluate("__mc.P.frames.map(f=>f.hold||1)"))
        await page.click("#bRedo"); await page.wait_for_timeout(500)
        print("   tras rehacer:", await page.evaluate("__mc.P.frames.map(f=>f.hold||1)"))
        # --- visor
        await page.click("#bMore"); await page.wait_for_timeout(200)
        await page.click(".menu >> text=Visor de cuadros"); await page.wait_for_timeout(500)
        await page.screenshot(path=str(OUT / "t9_visor.png"))
        cells = page.locator(".fgrid .fc")
        print("6) visor: celdas", await cells.count())
        await cells.nth(0).click(); await cells.nth(1).click(); await page.wait_for_timeout(200)
        await page.click(".fbar button >> text=Copiar"); await page.wait_for_timeout(500)
        print("   copiados:", await page.evaluate("__mc.FC().frames.length"), "| holds", await page.evaluate("__mc.FC().frames.map(f=>f.hold)"))
        await page.click(".fbar button >> text=Pegar"); await page.wait_for_timeout(1000)
        print("   tras pegar: cuadros", await page.evaluate("__mc.P.frames.length"), "holds", await page.evaluate("__mc.P.frames.map(f=>f.hold||1)"))
        # contenido del cuadro pegado (índice 2) tiene rojo?
        has = await page.evaluate("""async()=>{await __mc.goFrame(2); await new Promise(r=>setTimeout(r,400)); const P=__mc.P; const c=document.createElement('canvas'); c.width=P.w;c.height=P.h; const k=c.getContext('2d'); await __mc.composeFrame(P.frames[2],k,P.w,P.h); return [...k.getImageData(150,150,1,1).data].slice(0,3);}""")
        print("   cuadro pegado conserva el rojo:", has)
        await page.screenshot(path=str(OUT / "t9_visor2.png"))
        # seleccionar todos menos uno y mover/duplicar/borrar
        await page.click(".fbar button >> text=Todos"); await page.wait_for_timeout(200)
        await page.click(".fbar button >> text=Duplicar"); await page.wait_for_timeout(1500)
        print("   tras duplicar todos:", await page.evaluate("__mc.P.frames.length"))
        await page.click(".fbar button >> text=Borrar"); await page.wait_for_timeout(800)
        print("   tras borrar los duplicados seleccionados:", await page.evaluate("__mc.P.frames.length"))
        # mover
        c2 = page.locator(".fgrid .fc")
        await c2.nth(0).click(); await page.click(".fbar button >> text=Mover ▶"); await page.wait_for_timeout(700)
        print("   tras mover el 1º a la derecha, holds:", await page.evaluate("__mc.P.frames.map(f=>f.hold||1)"))
        await page.click("#bMore") if False else None
        # duración de grupo inline
        c2 = page.locator(".fgrid .fc"); await c2.nth(2).click()
        await page.click(".fbar button >> text=Duración"); await page.wait_for_timeout(200)
        await page.click(".sheet .topt .chip >> text=×2"); await page.wait_for_timeout(600)
        print("   duración de grupo ×2:", await page.evaluate("__mc.P.frames.map(f=>f.hold||1)"))
        await page.screenshot(path=str(OUT / "t9_visor3.png"))
        await page.click(".sheet .ib"); await page.wait_for_timeout(300)
        # --- pegar en otra animación de distinto tamaño
        await page.click("#bBack"); await page.wait_for_timeout(600)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Horizontal"); await page.click("text=Crear animación"); await page.wait_for_timeout(800)
        await page.click("#bMore"); await page.wait_for_timeout(200); await page.click(".menu >> text=Visor de cuadros"); await page.wait_for_timeout(400)
        await page.click(".fbar button >> text=Pegar"); await page.wait_for_timeout(1500)
        print("7) pegar en animación horizontal:", await page.evaluate("[__mc.P.w,__mc.P.h,__mc.P.frames.length]"), "(esperado 1280,720 y 1+2)")
        r2 = await page.evaluate("""async()=>{await __mc.goFrame(1); await new Promise(r=>setTimeout(r,500)); const P=__mc.P; const c=document.createElement('canvas'); c.width=P.w;c.height=P.h; const k=c.getContext('2d'); await __mc.composeFrame(P.frames[1],k,P.w,P.h); const d=k.getImageData(0,0,P.w,P.h).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]>200&&d[i+1]<60) n++; return n;}""")
        print("   píxeles rojos en el cuadro pegado (escalado):", r2)
        await page.screenshot(path=str(OUT / "t9_visor4.png"))
        print("errores:", logs)
        await b.close()
asyncio.run(main())
