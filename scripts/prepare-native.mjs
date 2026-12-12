import { readFile, writeFile } from 'node:fs/promises';

async function patch(path, transform) {
  let source = await readFile(path, 'utf8');
  const next = transform(source);
  if (next !== source) await writeFile(path, next, 'utf8');
}

await patch('android/app/src/main/AndroidManifest.xml', (source) => {
  const permissions = [
    '    <uses-permission android:name="android.permission.RECORD_AUDIO" />',
    '    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />'
  ].filter((line) => !source.includes(line.match(/android:name="([^"]+)/)[1]));
  if (!permissions.length) return source;
  return source.replace('</manifest>', `${permissions.join('\n')}\n</manifest>`);
});

await patch('ios/App/App/Info.plist', (source) => {
  if (source.includes('<key>NSMicrophoneUsageDescription</key>')) return source;
  return source.replace('<key>LSRequiresIPhoneOS</key>', '<key>NSMicrophoneUsageDescription</key>\n\t<string>Live Voice Forger needs microphone access to process your voice with real-time audio effects.</string>\n\t<key>LSRequiresIPhoneOS</key>');
});

console.log('Native microphone permissions configured.');