# Live Voice Forger

A real-time multi-channel voice changer and audio effects studio, available for web, desktop and mobile. Made with AI but doesn't use AI to change your voice; it works like a DAW but works like a voice changer.

Live Voice Forger processes microphone audio locally with the Web Audio API and AudioWorklet DSP. AI helped create the software; AI is not used to transform the user's voice.

## Platforms
- Web: hosted Base44 app and installable Progressive Web App (PWA).
- Windows: Electron desktop installer.
- Android: Capacitor APK.
- iOS: Capacitor project; simulator builds are available from CI. Physical-device/TestFlight/App Store distribution needs Apple signing.

## Offline mode
After the PWA has been installed and opened online at least once, its service worker precaches the built app shell, JavaScript, styles, worklets, icons and bundled audio assets. The audio engine, built-in voice presets, user-created presets, channel settings and DSP run locally.

Offline:
- Microphone input and local Web Audio effects continue to work.
- Multi-channel processing and locally saved presets/settings remain available.
- The community preset library, account login/sync, favorites and preset sharing require an internet connection.
- Remote decorative video/background media may not load.

The Windows, Android and iOS builds package frontend assets inside the app, so the UI and local audio engine do not depend on a network connection. Online Base44 services are contacted only for online account and community-library features.

## Development
Requirements: Node.js 22 and npm.

```bash
npm ci
npm run dev
```

Production build (also generates the offline precache manifest):
```bash
npm run build
npm run preview
```

## Base44 online services
The community preset library and account features use the existing Base44 backend. The app ID and hosted app URL are configured in src/lib/app-params.js with environment-variable overrides.

```bash
VITE_BASE44_APP_ID=6a6b748d5031dd3cdd003811
VITE_BASE44_APP_BASE_URL=https://live-voice-forger-real-time-voice-changer.base44.app
VITE_BASE44_SERVER_URL=https://base44.app
```

Do not commit user tokens, API keys, signing keys, or local .env files.

## Windows desktop
```bash
npm ci
npm run desktop:win
```
Installer output is written to release/. Electron loads the bundled dist frontend locally, rather than opening the hosted website.

## Android
Requirements: JDK 21 and Android SDK.
```bash
npm ci
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```
Debug APK: android/app/build/outputs/apk/debug/app-debug.apk.

## iOS
Requirements: macOS, Xcode and CocoaPods.
```bash
npm ci
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```
A simulator build can be produced unsigned in CI. Installing on physical iPhones or distributing through TestFlight/App Store requires Apple signing certificates and provisioning profiles.

## GitHub Actions
Run workflows manually from the Actions tab, or push a version tag such as v1.0.0 to build platform artifacts. Windows and Android workflows produce installable artifacts. The iOS workflow produces a simulator build; it is not an installable iPhone IPA.

## Audio notes
Microphone access requires permission. Web Audio and AudioWorklet support depends on the device/browser. Test microphone input, output-device selection, Bluetooth routing and latency on actual target hardware. Virtual audio cable routing on Windows remains an OS-level setup.