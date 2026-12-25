#!/bin/sh
# Builds the UltraNautic Hub Android app into ../app/UltraNauticHub.apk and writes ../app/version.txt (the app offers a
# one-tap update when that number is higher than its own). The app is the hub in its own WebView (no Chrome), plus
# notifications through Firebase Cloud Messaging. Needs Gradle, the Android SDK in ANDROID_HOME (or local.properties)
# and the signing key: HUB_KEYSTORE + HUB_KEYPASS (alias hub). Always the same key, or phones can't update the app.
# On every release raise versionCode in app/build.gradle.
set -e
cd "$(dirname "$0")"
[ -f local.properties ] || echo "sdk.dir=${ANDROID_HOME:-/opt/asdk}" > local.properties
gradle -q :app:assembleRelease --no-daemon
mkdir -p ../app
cp app/build/outputs/apk/release/app-release.apk ../app/UltraNauticHub.apk
sed -n "s/.*versionCode \([0-9]*\).*/\1/p" app/build.gradle > ../app/version.txt
echo built ../app/UltraNauticHub.apk
