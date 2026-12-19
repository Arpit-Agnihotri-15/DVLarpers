#!/usr/bin/env bash
set -eu
adb install -r android/test.apk
app=app.dvlarpers.sanjaya.mobile
adb shell am start -W -n "$app/app.dvlarpers.sanjaya.MainActivity"
check() {
  echo "Checking $1"
  for i in {1..5}; do
    adb shell uiautomator dump /sdcard/s.xml >/dev/null || continue
    adb exec-out cat /sdcard/s.xml > /tmp/ui.xml
    if grep -iq "$1" /tmp/ui.xml; then return 0; fi
    sleep 1
  done
  cat /tmp/ui.xml
  adb logcat -d -s AndroidRuntime
  exit 1
}
tap(){
  check "$1"
  read x y <<< "$(python3 - "$1" <<'PY'
import sys,xml.etree.ElementTree as ET,re
node=next(n for n in ET.parse('/tmp/ui.xml').iter() if n.get('text')==sys.argv[1])
a,b,c,d=map(int,re.findall(r'\d+',node.get('bounds')))
print((a+c)//2,(b+d)//2)
PY
)"
  adb shell input tap "$x" "$y"
}
tap 'Describe a photo'
tap 'Try sample'
check chair
tap 'Back to home'
tap 'Read text'
tap 'Try sample'
check MANGO
tap 'Back to home'
tap 'Scan a code'
tap 'Try sample'
check sanjaya-dvlarpers
tap 'Back to home'
adb shell pm grant "$app" android.permission.CAMERA
tap 'Live detection'
tap 'Start camera'
check 'Stop camera'
check ' ms'
tap 'Stop camera'
check 'Camera stopped'
