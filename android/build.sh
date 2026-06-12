#!/bin/bash

# https://www.hanshq.net/command-line-android.html#native

SDK="$HOME/android_sdk"
KEYSTORE="$HOME/android_keystore"
BUILD_TOOLS="$SDK/build-tools/34.0.0"
PLATFORM="$SDK/platforms/android-34"

mkdir -p build/gen build/obj build/apk

"$BUILD_TOOLS/aapt2" compile \
    --dir res/ \
    -o build/compiled-res.zip

build_apk () {

  "$BUILD_TOOLS/aapt2" link \
      -I "$PLATFORM/android.jar" \
      --manifest AndroidManifest.xml \
      --auto-add-overlay \
      --java build/gen/ \
      -A ../webui/dist/ \
      -o build/naction.unsigned.apk \
      build/compiled-res.zip

  javac -Xlint:deprecation --release 11 -classpath "$PLATFORM/android.jar" -d build/obj \
        build/gen/com/canop2p/naction/R.java java/com/canop2p/naction/*.java

  "$BUILD_TOOLS/d8" --release --lib "$PLATFORM/android.jar" \
        --output build/apk/ build/obj/com/canop2p/naction/*.class

  zip -uj build/naction.unsigned.apk build/apk/classes.dex

  "$BUILD_TOOLS/zipalign" -f -p 4 \
        build/naction.unsigned.apk build/naction.aligned.apk

  "$BUILD_TOOLS/apksigner" sign --ks $KEYSTORE/keystore.jks \
        --ks-key-alias androidkey --ks-pass pass:android \
        --key-pass pass:android --out build/naction.apk \
        build/naction.aligned.apk
}

build_apk
