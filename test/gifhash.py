import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1800)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Vertical"); await page.click("text=Crear animación"); await page.wait_for_timeout(900)
        for i in range(8):
            await page.evaluate("""(i)=>{const P=__mc.P,E=__mc.E; const l=P.layers[0]; const x=E.ctx[l.id]; x.clearRect(0,0,P.w,P.h);
              for(let j=0;j<20;j++){ x.fillStyle=`hsl(${(j*47+i*31)%360},70%,${40+(j*7)%40}%)`; x.globalAlpha=0.5+((j*13)%50)/100; x.beginPath(); x.arc(100+((i*37+j*91)%500), 150+((i*53+j*131)%900), 30+((j*17)%70),0,7); x.fill(); }
              x.globalAlpha=1; E.dirty.add(l.id);}""", i)
            await page.evaluate("__mc.flush()")
            if i<7: await page.click("#bAdd"); await page.wait_for_timeout(120)
        await page.wait_for_timeout(800)
        r = await page.evaluate("""async()=>{
          const h = async blob => { const d = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()); return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16)+':'+blob.size; };
          const a = await __mc.makeGif(0.5,()=>{}); const b2 = await __mc.makeGif(0.5,()=>{},{transparent:true}); const c = await __mc.makeGif(1,()=>{});
          return [await h(a), await h(b2), await h(c)];}""")
        print("hashes:", r)
        await b.close()
asyncio.run(main())
