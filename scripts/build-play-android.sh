#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
umask 077

export JAVA_HOME="${JAVA_HOME:-/Users/clem/.openclaw/toolchains/temurin17-mac-x64/Contents/Home}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export HOGYEONG_PLAY_UPLOAD_KEYSTORE="$HOME/.config/hogyeong-crew/play-upload.p12"
export HOGYEONG_PLAY_SIGNING=1

if [[ ! -f "$HOGYEONG_PLAY_UPLOAD_KEYSTORE" ]]; then
  echo 'Play upload keystore is missing; do not generate a replacement for an existing Play app.' >&2
  exit 1
fi

# android/ is generated and ignored by Git; reapply the signing config after prebuild.
npx expo prebuild --platform android --no-install

export HOGYEONG_PLAY_UPLOAD_PASSWORD="$(security find-generic-password \
  -a "$(whoami)" -s 'com.quigmire1.hogyeongcrew.play-upload' -w \
  "$HOME/Library/Keychains/login.keychain-db")"
trap 'unset HOGYEONG_PLAY_UPLOAD_PASSWORD' EXIT
./android/gradlew -p android --no-daemon bundleRelease

mkdir -p builds
cp android/app/build/outputs/bundle/release/app-release.aab builds/hogyeong-crew-play-release.aab
"$JAVA_HOME/bin/jarsigner" -verify builds/hogyeong-crew-play-release.aab 2>&1 | grep -F 'jar verified.'
shasum -a 256 builds/hogyeong-crew-play-release.aab
echo 'Play AAB: builds/hogyeong-crew-play-release.aab'
