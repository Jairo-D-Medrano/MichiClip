#!/usr/bin/env python3
"""Arma index.html (todo en un archivo) a partir de src/."""
import pathlib, sys

ROOT = pathlib.Path(__file__).parent
src = ROOT / "src"
css = (src / "style.css").read_text()
body = (src / "body.html").read_text()
js = (src / "app.js").read_text()

def page(web: bool) -> str:
    extra = '<link rel="icon" href="data:,">\n'
    if web:
        extra = ('<link rel="manifest" href="manifest.webmanifest">\n'
                 '<link rel="icon" href="icons/icon-192.png">\n'
                 '<link rel="apple-touch-icon" href="icons/icon-192.png">\n')
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#8358DD">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>MichiClip</title>
{extra}<style>
{css}
</style>
</head>
<body>
{body}
<script>
{js}
</script>
</body>
</html>
"""

out = ROOT / "dist"
out.mkdir(exist_ok=True)
(out / "index.html").write_text(page(False))
(out / "index-web.html").write_text(page(True))
print("ok", len(page(False)))
