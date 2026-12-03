import asyncio, json, sys, collections
from playwright.async_api import async_playwright
SCRIPT = sys.argv[1] if len(sys.argv)>1 else "gif"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        ctx = await b.new_context(viewport={"width": 390, "height": 800}, device_scale_factor=2, has_touch=True)
        page = await ctx.new_page()
        await page.goto("http://127.0.0.1:8765/index.html"); await page.wait_for_timeout(1800)
        await page.click("#hNew"); await page.wait_for_timeout(250)
        await page.click(".sheet >> text=Vertical"); await page.click("text=Crear animación"); await page.wait_for_timeout(900)
        for _ in range(2):
            await page.click("#side .tb[aria-label=Capas]"); await page.wait_for_timeout(150)
            await page.click(".lbtns button >> text=Nueva"); await page.wait_for_timeout(300); await page.mouse.click(5,5); await page.wait_for_timeout(150)
        N=30
        for i in range(N):
            await page.evaluate("""(i)=>{const P=__mc.P,E=__mc.E; P.layers.forEach((l,k)=>{const x=E.ctx[l.id]; x.fillStyle=['#e53950','#3b6fe0','#2a9d6b'][k]; for(let j=0;j<14;j++){x.globalAlpha=.8; x.beginPath(); x.arc(100+((i*37+j*91+k*200)%500), 150+((i*53+j*131+k*300)%1000), 40+((j*17)%60),0,7); x.fill();} x.globalAlpha=1; E.dirty.add(l.id);});}""", i)
            await page.evaluate("__mc.flush()")
            if i < N-1: await page.click("#bAdd"); await page.wait_for_timeout(100)
        await page.wait_for_timeout(1200)
        cdp = await ctx.new_cdp_session(page)
        await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", {"interval": 200})
        await cdp.send("Profiler.start")
        if SCRIPT=="gif":
            t = await page.evaluate("async()=>{const t=performance.now(); await __mc.makeGif(1,()=>{}); return Math.round(performance.now()-t)}")
        else:
            t = await page.evaluate("async()=>{const t=performance.now(); await __mc.makeVideo(1,1,()=>{}); return Math.round(performance.now()-t)}")
        prof = (await cdp.send("Profiler.stop"))["profile"]
        print("tiempo total ms:", t)
        nodes = {n["id"]: n for n in prof["nodes"]}
        self_t = collections.Counter()
        dt = prof["timeDeltas"]
        for sid, d in zip(prof["samples"], dt):
            n = nodes[sid]; cf = n["callFrame"]; self_t[(cf["functionName"] or "(anon)")+":"+str(cf["lineNumber"])] += d
        tot = sum(self_t.values())
        for k,v in self_t.most_common(12): print(f"{v/1000:8.0f} ms  {100*v/tot:5.1f}%  {k}")
        await b.close()
asyncio.run(main())
