#!/bin/sh
# Builds the UltraNautic Hub Android app into ../app/UltraNauticHub.apk with plain Android SDK tools (no Gradle),
# and writes ../app/version.txt (the app offers an update when this number is higher than its own).
# Needs ANDROID_HOME (platforms;android-35, build-tools;35.0.0) and the signing key in KEYSTORE (password in KEYPASS,
# alias hub). Use the same key every time, or phones can't update the app.
set -e
cd "$(dirname "$0")"
SDK=${ANDROID_HOME:-/opt/asdk}; BT=$SDK/build-tools/35.0.0; JAR=$SDK/platforms/android-35/android.jar
rm -rf build && mkdir -p build/res build/classes build/dex
$BT/aapt2 compile --dir res -o build/res/res.zip
$BT/aapt2 link -o build/base.apk -I $JAR --manifest AndroidManifest.xml build/res/res.zip --java build/gen
javac -source 17 -target 17 -nowarn -classpath $JAR -d build/classes $(find src build/gen -name '*.java')
$BT/d8 --release --min-api 29 --lib $JAR --output build/dex $(find build/classes -name '*.class')
cp build/base.apk build/unsigned.apk && (cd build/dex && zip -q ../unsigned.apk classes.dex)
$BT/zipalign -f -p 4 build/unsigned.apk build/aligned.apk
mkdir -p ../app
$BT/apksigner sign --ks "$KEYSTORE" --ks-key-alias hub --ks-pass env:KEYPASS --key-pass env:KEYPASS --out ../app/UltraNauticHub.apk build/aligned.apk
rm -f ../app/UltraNauticHub.apk.idsig
sed -n 's/.*android:versionCode="\([0-9]*\)".*/\1/p' AndroidManifest.xml > ../app/version.txt
rm -rf build
echo built ../app/UltraNauticHub.apk
