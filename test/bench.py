import asyncio, json, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page(); logs=[]
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1800)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Personalizado"); await page.wait_for_timeout(200)
        await page.evaluate("""()=>{const i=[...document.querySelectorAll('.sheet input')]; }""")
        await page.click(".sheet >> text=1080×1920") if await page.locator(".sheet >> text=1080×1920").count() else None
        await page.click("text=Crear animación"); await page.wait_for_timeout(900)
        print("lienzo:", await page.evaluate("[__mc.P.w,__mc.P.h]"))
        # 3 capas
        for _ in range(2):
            await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(150)
            await page.click(".lbtns button >> text=Nueva"); await page.wait_for_timeout(300); await page.mouse.click(5,5); await page.wait_for_timeout(150)
        N=40
        for i in range(N):
            await page.evaluate("""(i)=>{const P=__mc.P,E=__mc.E; P.layers.forEach((l,k)=>{const x=E.ctx[l.id]; x.fillStyle=['#e53950','#3b6fe0','#2a9d6b'][k]; for(let j=0;j<14;j++){x.globalAlpha=.8; x.beginPath(); x.arc(150+((i*37+j*91+k*200)%800), 200+((i*53+j*131+k*300)%1500), 60+((j*17)%80),0,7); x.fill();} x.globalAlpha=1; E.dirty.add(l.id);});}""", i)
            await page.evaluate("__mc.flush()")
            if i < N-1:
                await page.click("#bAdd"); await page.wait_for_timeout(120)
        await page.wait_for_timeout(1500)
        print("cuadros:", await page.evaluate("__mc.P.frames.length"))
        R = {}
        # goFrame frío/caliente
        R["goFrame(0) tras otros"] = await page.evaluate("async()=>{const t=performance.now(); await __mc.goFrame(0); return Math.round(performance.now()-t)}")
        R["goFrame(1)"] = await page.evaluate("async()=>{const t=performance.now(); await __mc.goFrame(1); return Math.round(performance.now()-t)}")
        R["goFrame(20) frío"] = await page.evaluate("async()=>{const t=performance.now(); await __mc.goFrame(20); return Math.round(performance.now()-t)}")
        # flush de 3 capas
        R["flush 3 capas ms"] = await page.evaluate("""async()=>{const P=__mc.P,E=__mc.E; P.layers.forEach(l=>E.dirty.add(l.id)); const t=performance.now(); await __mc.flush(); return Math.round(performance.now()-t)}""")
        # trazo: 300 movimientos
        R["trazo 300 moves (total ms)"] = await page.evaluate("""async()=>{
          const v=document.querySelector('#view'); const r=v.getBoundingClientRect();
          const mk=(t,x,y)=>new PointerEvent(t,{pointerId:7,pointerType:'pen',clientX:x,clientY:y,pressure:.6,bubbles:true,button:0,buttons:t=='pointerup'?0:1});
          __mc.setTool('pen'); __mc.ST.pen.size=30;
          const t0=performance.now();
          v.dispatchEvent(mk('pointerdown', r.left+120, r.top+150));
          for(let i=0;i<300;i++){ v.dispatchEvent(mk('pointermove', r.left+120+ i*0.8 + 40*Math.sin(i/9), r.top+150+i*1.6)); }
          const t1=performance.now();
          v.dispatchEvent(mk('pointerup', r.left+300, r.top+500));
          const t2=performance.now();
          return [Math.round(t1-t0), Math.round(t2-t1)];
        }""")
        # relleno grande
        R["relleno (ms)"] = await page.evaluate("""async()=>{
          const v=document.querySelector('#view'); const r=v.getBoundingClientRect();
          const mk=(t,x,y)=>new PointerEvent(t,{pointerId:8,pointerType:'touch',clientX:x,clientY:y,bubbles:true,button:0,buttons:t=='pointerup'?0:1});
          __mc.setTool('fill');
          const t0=performance.now(); v.dispatchEvent(mk('pointerdown', r.left+60, r.top+60)); v.dispatchEvent(mk('pointerup', r.left+60, r.top+60));
          await new Promise(r=>setTimeout(r,0)); return Math.round(performance.now()-t0);
        }""")
        await page.evaluate("__mc.flush()"); await page.wait_for_timeout(500)
        R["regenAllThumbs 40 (ms)"] = await page.evaluate("""async()=>{const t=performance.now(); const P=__mc.P; document.querySelector('#side .tb[aria-label=Capas]').click(); await new Promise(r=>setTimeout(r,200)); const e=document.querySelector('.lrow .eye'); e.click(); e.click(); document.querySelector('#scrim').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); return 0}""")
        await page.wait_for_timeout(100)
        R["GIF 0.5 (ms)"] = await page.evaluate("async()=>{const t=performance.now(); const g=await __mc.makeGif(0.5,()=>{}); return [Math.round(performance.now()-t), g.size]}")
        R["GIF 1 (ms)"] = await page.evaluate("async()=>{const t=performance.now(); const g=await __mc.makeGif(1,()=>{}); return [Math.round(performance.now()-t), g.size]}")
        R["GIF transp 0.5 (ms)"] = await page.evaluate("async()=>{const t=performance.now(); const g=await __mc.makeGif(0.5,()=>{},{transparent:true}); return [Math.round(performance.now()-t), g.size]}")
        R["memoria JS MB"] = await page.evaluate("performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null")
        for k,v in R.items(): print(f"{k}: {v}")
        print("errores:", logs)
        await b.close()
asyncio.run(main())
