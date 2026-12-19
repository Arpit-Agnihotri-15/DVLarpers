#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p src/main/{assets,res/drawable}
cp ../public/icon-192.png src/main/res/drawable/icon.png
cp ../public/{scene.jpg,label.png} src/main/assets/
cp ../docs/phone.png src/main/assets/code.png
curl -fsSL --retry 3 https://github.com/Megvii-BaseDetection/YOLOX/releases/download/0.1.1rc0/yolox_nano.onnx -o src/main/assets/nano.onnx
echo 'c789161ed43c8269fcd4e67c67eeeb4e80c622da2eb296a20bc6007bd18a0b7d  src/main/assets/nano.onnx' | sha256sum -c -
python3 - <<'PY'
import re
s=open('../src/services/yolo.ts').read().split('const hindi:')[1].split('};')[0]
rows=re.findall(r'^  "?([^":]+)"?: "([^"]+)",',s,re.M)
assert len(rows)==80,len(rows)
open('src/main/assets/labels.txt','w').writelines(a+'|'+b+'\n' for a,b in rows)
PY
gradle --no-daemon assembleRelease assembleDebug bundleRelease
cp build/outputs/apk/release/*unsigned.apk Sanjaya-unsigned.apk
cp build/outputs/bundle/release/*.aab Sanjaya-unsigned.aab
cp build/outputs/apk/debug/*.apk test.apk
"$ANDROID_HOME/build-tools/35.0.0/aapt" dump badging Sanjaya-unsigned.apk > badging.txt
! grep -q 'android.permission.INTERNET' badging.txt
