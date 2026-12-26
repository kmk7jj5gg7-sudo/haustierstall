adb install -r app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n de.pfotania.app/de.haustierstall.app.MainActivity
node android-probe/probe.mjs || true
adb exec-out screencap -p > start.png
echo "::notice::$(cat probe.txt)"
echo "::notice::Abstuerze: $(adb logcat -d | grep -c 'FATAL EXCEPTION')"
