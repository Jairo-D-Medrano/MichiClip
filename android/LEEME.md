# MichiClip 1.9 — proyecto de Android Studio

App para animar cuadro por cuadro. Hermana de MichiBook (paquete distinto: `com.michiclip.app`), así que se instala **al lado** de MichiBook sin tocar tus notas.

## Cómo compilar el APK (PC con Windows)
1. Abre Android Studio y elige **Open** → selecciona **esta carpeta** (la que tiene `settings.gradle.kts`).
2. Si pregunta, toca **Trust Project**.
3. Espera a que termine **Gradle sync** (la primera vez descarga cosas; necesita internet).
4. Menú **Build → Generate App Bundles or APKs → Generate APKs**.
5. Cuando termine, toca **locate**. El archivo está en `app/build/outputs/apk/debug/app-debug.apk`.
6. Pásalo al teléfono (cable, Drive, WhatsApp…) y ábrelo para instalar.

## Avisos que puedes ignorar
- Si sugiere actualizar el Android Gradle Plugin: **Remind me later**.
- Avisos de «Gradle Daemon toolchain»: **Ignore**.

## Actualizar más adelante
Compila desde la **misma PC** e instala encima. **Nunca desinstales** la app: se borrarían tus animaciones. Antes de actualizar, en MichiClip usa **⋯ → Guardar copia del proyecto**.

## Dónde se guardan los archivos
- Video, GIF e imagen: **Descargas › MichiClip** (botón «Guardar») o por «Compartir».
- Copias de seguridad: archivos `.michiclip` en la misma carpeta. Se abren desde la pantalla de inicio (⋯ → Abrir copia).

## Datos técnicos
- WebView (Java) que abre la app desde `assets/index.html`. Sin permisos de internet. Solo pide el micrófono (RECORD_AUDIO) cuando tocas «Grabar voz» en Audio y voz.
- minSdk 24 · targetSdk 34 · compileSdk 35 · AGP 8.9.1 · Gradle 8.14.3 · Java 17
- Incluye `implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22"))` en `app/build.gradle.kts` para evitar «Duplicate class kotlin…».
