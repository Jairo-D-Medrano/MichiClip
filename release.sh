#!/bin/bash
# Uso: ./release.sh VERSION VERSIONCODE     (ejemplo: ./release.sh 2.0 12)
# Arma dist/, actualiza android/ y web/ con esa versión y crea los zips en out/.
set -e
V=$1; VC=$2; D=$(date +%F)
[ -z "$V" ] || [ -z "$VC" ] && { echo "Uso: ./release.sh VERSION VERSIONCODE"; exit 1; }
cd "$(dirname "$0")"
sed -i "s/const VERSION = '[0-9.]*';/const VERSION = '$V';/" src/app.js
node --check src/app.js
python3 build.py >/dev/null
sed -i "1s/MichiClip [0-9.]*/MichiClip $V/" android/LEEME.md
sed -i "s/versionCode = [0-9]*/versionCode = $VC/; s/versionName = \"[0-9.]*\"/versionName = \"$V\"/" android/app/build.gradle.kts
sed -i "s/const CACHE = 'michiclip-v[0-9]*'/const CACHE = 'michiclip-v$VC'/" web/sw.js
cp dist/index.html android/app/src/main/assets/index.html
cp dist/index-web.html web/index.html
mkdir -p out
rm -rf /tmp/mc-rel && mkdir -p /tmp/mc-rel
cp -r android /tmp/mc-rel/MichiClip-android-v$V && cp -r web /tmp/mc-rel/MichiClip-web-v$V
(cd /tmp/mc-rel && zip -qr "$OLDPWD/out/MichiClip-android-v$V-$D.zip" MichiClip-android-v$V && zip -qr "$OLDPWD/out/MichiClip-web-v$V-$D.zip" MichiClip-web-v$V)
ls -la out | grep "v$V-"
