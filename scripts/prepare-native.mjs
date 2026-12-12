import { access, readFile, writeFile } from 'node:fs/promises';

async function patchIfPresent(path, transform) {
  try {
    await access(path);
  } catch {
    return;
  }

  const source = await readFile(path, 'utf8');
  const next = transform(source);
  if (next !== source) await writeFile(path, next, 'utf8');
}

await patchIfPresent('android/app/src/main/AndroidManifest.xml', (source) => {
  const permissions = [
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS'
  ];
  let next = source;
  for (const permission of permissions) {
    if (!next.includes(`android:name="${permission}"`)) {
      next = next.replace('</manifest>', `    <uses-permission android:name="${permission}" />\\n</manifest>`);
    }
  }
  return next;
});

await patchIfPresent('ios/App/App/Info.plist', (source) => {
  if (source.includes('<key>NSMicrophoneUsageDescription</key>')) return source;
  const key = '<key>LSRequiresIPhoneOS</key>';
  if (!source.includes(key)) throw new Error('Could not find LSRequiresIPhoneOS in iOS Info.plist');
  return source.replace(key, '<key>NSMicrophoneUsageDescription</key>\\n\\t<string>Live Voice Forger needs microphone access to process your voice with real-time audio effects.</string>\\n\\t<key>LSRequiresIPhoneOS</key>');
});

console.log('Native microphone permissions configured for available platforms.');
