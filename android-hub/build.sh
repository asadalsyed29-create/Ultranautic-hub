#!/bin/sh
# Builds the UltraNautic Hub Android app into ../app/UltraNauticHub.apk and writes ../app/version.txt.
# The app is a Trusted Web Activity: the hub runs full screen inside the phone's own Chrome, so it looks and works
# exactly like the hub in Chrome and shares Chrome's saves and sign-in. Needs Gradle, the Android SDK in
# ANDROID_HOME (or local.properties) and the signing key: HUB_KEYSTORE + HUB_KEYPASS (alias hub). Always the same key,
# or phones can't update the app and /.well-known/assetlinks.json stops matching (Chrome's address bar comes back).
# On every release raise versionCode in app/build.gradle AND the ?twa= number in res/values/strings.xml (launch_url).
set -e
cd "$(dirname "$0")"
[ -f local.properties ] || echo "sdk.dir=${ANDROID_HOME:-/opt/asdk}" > local.properties
gradle -q :app:assembleRelease --no-daemon
mkdir -p ../app
cp app/build/outputs/apk/release/app-release.apk ../app/UltraNauticHub.apk
sed -n "s/.*versionCode \([0-9]*\).*/\1/p" app/build.gradle > ../app/version.txt
echo built ../app/UltraNauticHub.apk
