# MichiClip

App para animar **cuadro por cuadro** en el teléfono (algo como FlipaClip, con diseño propio). Hermana de MichiBook. Funciona como app de Android (WebView) y como app web instalable (PWA) en PC y teléfono.

Versión actual: **1.9** (versionCode 11)

> 🐱 Creada con la ayuda de una inteligencia artificial (**Claude**, de Anthropic) y abierta para todas las personas que quieran usarla, aprenderla o mejorarla para trabajar y crear sus animaciones.

## Qué tiene
- Lápiz con 7 pinceles, borrador, relleno, formas, texto, lazo (con perspectiva), cuentagotas, simetría y regla
- Hasta 6 capas con modos de mezcla, recorte y bloqueo de transparencia; papel cebolla; cuadrícula
- Cuadros con duración propia, visor de cuadros con selección múltiple, copiar y pegar entre animaciones
- Audio: varias pistas, voz grabada, sincronía y video con sonido
- Importar imagen o video (para calcar), cambiar el tamaño del lienzo, carpetas de animaciones
- Exportar a video (MP4/WebM), GIF (con transparencia), imagen o secuencia PNG en .zip
- Copias de seguridad `.michiclip`; todo se guarda en el aparato (IndexedDB), sin internet

## Estructura
```
src/          código fuente (app.js, style.css, body.html)
build.py      junta src/ en dist/index.html (Android) y dist/index-web.html (web)
release.sh    sube la versión, arma android/ y web/ y crea los zips en out/
android/      proyecto de Android Studio (com.michiclip.app, WebView en Java)
web/          versión web instalable (manifest, service worker, íconos)
assets/       ilustraciones usadas para generar los íconos
tools_icons.py  genera los íconos
test/         pruebas con Playwright + Chrome (tamaño de teléfono 390×800)
```

## Compilar el APK (Windows, Android Studio)
1. Abre Android Studio → **Open** → la carpeta `android/` (la que tiene `settings.gradle.kts`) → **Trust Project**.
2. Espera el **Gradle sync** (necesita internet la primera vez).
3. **Build → Generate App Bundles or APKs → Generate APKs**.
4. El archivo queda en `android/app/build/outputs/apk/debug/app-debug.apk`.

Para actualizar la app en el teléfono, compila desde la **misma PC** e instala encima. **No desinstales**: se borrarían las animaciones. Antes, en MichiClip: ⋯ → Guardar copia.

> Nota: el APK nunca se ha compilado ni probado en un teléfono real. El Java (`MainActivity.java`) cambió en la 1.8 para pedir el micrófono; si Gradle falla ahí, revisa ese archivo.

## Usarla en PC (versión web)
Sube la carpeta `web/` a cualquier hosting con https (Cloudflare Pages, GitHub Pages, Netlify…). En Chrome o Edge aparece «Instalar app». Los dibujos se guardan en ese navegador; para pasarlos a otro aparato usa **Guardar copia (.michiclip)** y **Abrir copia**.

## Desarrollo
```bash
python3 build.py                 # arma dist/
cd dist && python3 -m http.server 8765
pip install playwright           # y Chrome instalado
python3 test/test10.py           # ejemplo de prueba
./release.sh 2.0 12              # nueva versión (VERSION VERSIONCODE)
```
Las pruebas esperan el servidor en `http://127.0.0.1:8765/index.html` (carpeta `dist/`). `test/gifhash.py` compara hashes de GIF de referencia para detectar cambios en la salida.

## Licencia
[MIT](LICENSE): puedes usarla, copiarla, modificarla y compartirla, incluso para trabajo comercial, solo conservando el aviso de la licencia.

## Contribuir
Todas las ideas y mejoras son bienvenidas: abre un *issue* con lo que falta o un *pull request*. Ideas pendientes: fotogramas clave con movimiento entre ellos, que el fondo importado siga en los cuadros nuevos, mover y escalar un cuadro o capa entera, y probar bien el APK en distintos teléfonos.
