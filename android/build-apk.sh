#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
sdk=${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}
if [[ -z "$sdk" ]]; then
  echo 'Укажи ANDROID_SDK_ROOT или ANDROID_HOME с установленным Android SDK.' >&2
  exit 1
fi
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
if [[ ! -x "$tools/aapt2" || ! -f "$platform" ]]; then
  echo 'Установи Android SDK Platform 35 и Build-Tools 35.0.0.' >&2
  exit 1
fi

if [[ -n "${JAVA_HOME:-}" ]]; then
  export PATH="$JAVA_HOME/bin:$PATH"
fi
if ! command -v javac >/dev/null || ! command -v jar >/dev/null || ! command -v keytool >/dev/null; then
  echo 'Установи JDK 17 или новее и добавь его bin в PATH либо укажи JAVA_HOME.' >&2
  exit 1
fi

if [[ ! -x node_modules/.bin/tsc || ! -x node_modules/.bin/vite ]]; then
  echo 'Сначала установи зависимости проекта командой npm ci.' >&2
  exit 1
fi

out="$PWD/android/build"
mkdir -p "$out"
work=$(mktemp -d "$out/tmp.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT

node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --mode android --outDir "$work/assets/site"
cp -R android/res "$work/res"
mkdir -p "$work/res/drawable-nodpi" "$work/classes" "$work/dex"
cp public/icon-192.png "$work/res/drawable-nodpi/app_icon.png"

"$tools/aapt2" compile --dir "$work/res" -o "$work/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  -A "$work/assets" -o "$work/unaligned.apk" "$work/res.zip"

javac --release 8 -classpath "$platform" -d "$work/classes" android/src/ru/infatrack/app/*.java
jar cf "$work/classes.jar" -C "$work/classes" .
"$tools/d8" --lib "$platform" --min-api 26 --output "$work/dex" "$work/classes.jar"
zip -q -j "$work/unaligned.apk" "$work/dex/classes.dex"
"$tools/zipalign" -f 4 "$work/unaligned.apk" "$work/aligned.apk"

# Keep this local debug key to install later builds over this one.
key="$out/debug.keystore"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -storetype PKCS12 -storepass android \
    -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
    -dname 'CN=Infa Track Debug,O=Infa Track,C=RU'
fi
"$tools/apksigner" sign --ks "$key" --ks-key-alias androiddebugkey --ks-pass pass:android \
  --out "$work/infa-track.apk" "$work/aligned.apk"
"$tools/apksigner" verify "$work/infa-track.apk"
mv "$work/infa-track.apk" "$out/infa-track.apk"
printf 'APK: %s\n' "$out/infa-track.apk"
