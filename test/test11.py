import asyncio, pathlib
from playwright.async_api import async_playwright
OUT = pathlib.Path(__file__).parent / "out"; OUT.mkdir(exist_ok=True)
WAV = """async(args)=>{const [sec,hz]=args; const sr=8000,n=Math.floor(sec*sr),buf=new ArrayBuffer(44+n*2),v=new DataView(buf);
const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.round(Math.sin(2*Math.PI*hz*i/sr)*12000),true);
const b=new Blob([buf],{type:'audio/wav'}); const t=await __mc.addAudioBlob(b,'tono.wav'); return t;}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required","--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True, permissions=["microphone"])
        page = await ctx.new_page(); logs = []
        page.on("console", lambda m: logs.append(f"[{m.type}] {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: logs.append(f"[pageerror] {e}"))
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1500)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Cuadrado"); await page.click("text=Crear animación"); await page.wait_for_timeout(700)
        # 4 cuadros a 12 fps = 0.33 s ; bajar fps para durar más
        await page.evaluate("__mc.P.fps=4")
        for i in range(3):
            await page.evaluate("document.querySelector('#bAdd, [aria-label=\"Nuevo cuadro\"]') && 0")
        # agrega cuadros con atajo del strip
        await page.click(".fr.add"); await page.wait_for_timeout(300); await page.click(".fr.add"); await page.wait_for_timeout(300)
        print("cuadros", await page.evaluate("__mc.P.frames.length"))
        t = await page.evaluate(WAV, [2, 440]); print("1) pista", t["name"], round(t["dur"],2))
        # menú -> Audio y voz
        await page.click("#bMore"); await page.wait_for_timeout(250)
        await page.click(".menu >> text=Audio y voz"); await page.wait_for_timeout(500)
        await page.screenshot(path=str(OUT/"t11_audio.png"))
        print("   pistas en sheet:", await page.locator(".atrack").count())
        # mover inicio
        await page.evaluate("__mc.P.audio[0].off=0.5")
        await page.click(".sheet .sh-h button"); await page.wait_for_timeout(200)
        # 2) reproducción con audio
        await page.evaluate("__mc.startPlay()"); await page.wait_for_timeout(1200)
        print("2) fuentes sonando:", await page.evaluate("__mc.AU.src.length"), "estado ctx", await page.evaluate("__mc.AU.ctx.state"))
        await page.evaluate("__mc.startPlay()"); await page.wait_for_timeout(300)
        print("   al parar:", await page.evaluate("__mc.AU.src.length"))
        # 3) exportar video con audio
        r = await page.evaluate("""async()=>{ const blob=await __mc.makeVideo(0.5,1,()=>{}); const ab=await blob.arrayBuffer(); const c=new AudioContext(); let info=null; try{ const buf=await c.decodeAudioData(ab.slice(0)); const d=buf.getChannelData(0); let s=0; for(let i=0;i<d.length;i++) s+=d[i]*d[i]; info={dur:buf.duration, rms:Math.sqrt(s/d.length)}; }catch(e){ info='err '+e.message; } return {type:blob.type,size:blob.size,info}; }""")
        print("3) video con audio:", r)
        r2 = await page.evaluate("""async()=>{ const keep=__mc.P.audio; __mc.P.audio=[]; const blob=await __mc.makeVideo(0.5,1,()=>{}); __mc.P.audio=keep; const ab=await blob.arrayBuffer(); const c=new AudioContext(); try{ await c.decodeAudioData(ab.slice(0)); return 'decodifica (tiene audio?)'; }catch(e){ return 'sin audio: '+e.message; } }""")
        print("   sin pistas:", r2)
        # 4) gc: recargar proyecto conserva el audio
        await page.evaluate("__mc.flush()"); await page.wait_for_timeout(600)
        await page.reload(); await page.wait_for_timeout(1500)
        await page.click(".card .th"); await page.wait_for_timeout(1200)
        print("4) tras recargar: pistas", await page.evaluate("(__mc.P.audio||[]).length"), "buffer ok", await page.evaluate("(async()=>{const l=await __mc.loadAllBufs(); return l.length? l[0][1].duration: 0})()"))
        # 5) grabar voz (micrófono falso)
        await page.click("#bMore"); await page.wait_for_timeout(250)
        await page.click(".menu >> text=Audio y voz"); await page.wait_for_timeout(400)
        await page.click(".sheet >> text=Grabar voz"); await page.wait_for_timeout(2200)
        print("5) grabando:", await page.evaluate("!!__mc.AU.rec"), "barra:", await page.locator("#recbar").count(), "playing", await page.evaluate("document.body.classList.contains('playing')"))
        await page.screenshot(path=str(OUT/"t11_grabando.png"))
        await page.click("#recbar button"); await page.wait_for_timeout(1500)
        print("   pistas ahora:", await page.evaluate("__mc.P.audio.map(a=>a.name+':'+a.dur.toFixed(1)+'@'+a.off)"), "barra", await page.locator("#recbar").count())
        print("ERRORES:", logs)
        await b.close()
asyncio.run(main())
