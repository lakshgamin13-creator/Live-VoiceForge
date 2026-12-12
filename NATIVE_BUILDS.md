# Native and offline builds

Live Voice Forger ships its frontend inside each native package. Electron loads the local `dist/index.html`; Capacitor uses the bundled web assets. These builds do not open the hosted website as their application shell.

## Offline behavior

- The local Web Audio/AudioWorklet engine, built-in voice presets, channel/effect processing and saved local configurations run without a network connection.
- The PWA precaches every production file under `dist/`, including JavaScript, CSS, audio worklets, icons and the three bundled music beds.
- Windows, Android and iOS builds package the frontend and music beds locally.
- Base44 login, cloud account data, favorites, community preset browsing and preset sharing require internet access.
- Remote decorative video/background media may not appear offline.
- Install and launch the PWA once while online so its service worker can install and populate the offline cache.

## PWA

Run `npm run build`, deploy the contents of `dist/` to an HTTPS host, then open the app online once. Use the browser's Install command on desktop/Android, or Share → Add to Home Screen on iPhone/iPad.

## Windows

On Windows, run `npm ci` and `npm run desktop:win`. The installer is written to `release/`.

## Android

Requirements: JDK 21 and Android SDK.

```bash
npm ci
npm run build
npx cap add android
node scripts/prepare-native.mjs
npx cap sync android
cd android
./gradlew assembleDebug
```

The debug APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.

## iOS

Requirements: macOS, Xcode and CocoaPods.

```bash
npm ci
npm run build
npx cap add ios
node scripts/prepare-native.mjs
npx cap sync ios
npx cap open ios
```

A simulator build can be produced unsigned. Installing on physical iPhones or distributing through TestFlight/App Store requires Apple signing certificates and provisioning profiles.

## GitHub Actions

Use the Actions tab to run the Windows installer, Android APK, or iOS simulator workflows. Push a version tag (for example `v1.0.0`) to run all three. The iOS workflow artifact is a simulator build, not an iPhone-installable IPA.

## Microphone and audio

The app requests microphone permission. Web Audio and AudioWorklet behavior, device selection, Bluetooth routing and latency must be tested on physical target devices. Windows virtual audio cable routing remains an OS-level configuration.