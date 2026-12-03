import asyncio, pathlib
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parent
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width":400,"height":400})
        await pg.goto("http://127.0.0.1:8765/index.html"); await pg.wait_for_timeout(1500)
        cat = await pg.evaluate("document.querySelector('#homeLogo svg').outerHTML")
        inner = cat.replace('<svg ', '<svg x="{x}" y="{y}" width="{s}" height="{s}" ', 1)
        def svg(size, bg, rx, scale):  # scale: tamaño del gato relativo
            s = size*scale; x = (size-s)/2; y = (size-s)/2 + size*0.01
            body = inner.replace('{x}',str(x)).replace('{y}',str(y)).replace('{s}',str(s))
            rect = f'<rect width="{size}" height="{size}" rx="{rx}" fill="{bg}"/>' if bg else ''
            return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">{rect}{body}</svg>'
        async def render(markup, size, path):
            await pg.set_viewport_size({"width":size,"height":size})
            await pg.set_content(f'<html><body style="margin:0;background:transparent">{markup}</body></html>')
            await pg.screenshot(path=str(path), omit_background=True, clip={"x":0,"y":0,"width":size,"height":size})
        out = R/'assets'; out.mkdir(exist_ok=True)
        # web / manifest
        (R/'assets'/'web').mkdir(exist_ok=True)
        await render(svg(512,'#9B6FE3',112,0.92), 512, out/'web'/'icon-512.png')
        await render(svg(192,'#9B6FE3',42,0.92), 192, out/'web'/'icon-192.png')
        # android legacy (cuadrado redondeado) y round
        dens = {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}
        (out/'android').mkdir(exist_ok=True)
        for d,s in dens.items():
            (out/'android'/d).mkdir(exist_ok=True)
            await render(svg(s,'#9B6FE3',s*0.22,0.92), s, out/'android'/d/'ic_launcher.png')
            # redondo
            await render(svg(s,'#9B6FE3',s/2,0.80), s, out/'android'/d/'ic_launcher_round.png')
        # adaptivo: primer plano 432 px (108dp@xxxhdpi), gato en la zona segura (~58%)
        await render(svg(432,None,0,0.60), 432, out/'android'/'ic_launcher_foreground.png')
        await b.close()
asyncio.run(main())
