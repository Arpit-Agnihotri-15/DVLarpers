#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:?Android SDK required}"
export PATH="$sdk/build-tools/35.0.0:$PATH"
jar="$sdk/platforms/android-35/android.jar"
out="$(mktemp -d)"
mkdir -p "$out/res/drawable" "$out/classes"
cp ../public/icon-192.png "$out/res/drawable/icon.png"
aapt2 compile --dir "$out/res" -o "$out/res.zip"
aapt2 link -I "$jar" --manifest AndroidManifest.xml -o "$out/base.apk" "$out/res.zip"
javac --release 8 -encoding UTF-8 -cp "$jar" -d "$out/classes" MainActivity.java
d8 --lib "$jar" --min-api 26 --output "$out" "$out"/classes/app/dvlarpers/sanjaya/*.class
(cd "$out" && zip -q base.apk classes.dex)
zipalign -f 4 "$out/base.apk" "$out/aligned.apk"
pass="$(openssl rand -hex 24)"
keytool -genkeypair -keystore "$out/preview.p12" -storepass "$pass" -keypass "$pass" -alias preview -keyalg RSA -keysize 2048 -validity 365 -dname 'CN=Sanjaya Preview'
apksigner sign --ks "$out/preview.p12" --ks-pass "pass:$pass" --out Sanjaya-preview.apk "$out/aligned.apk"
apksigner verify --verbose Sanjaya-preview.apk
aapt dump badging Sanjaya-preview.apk | head -n 20 || true
sha256sum Sanjaya-preview.apk > Sanjaya-preview.apk.sha256
