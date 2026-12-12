import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.livevoiceforger.mobile',
  appName: 'Live Voice Forger',
  webDir: 'dist',
  android: { allowMixedContent: false },
  ios: { contentInset: 'automatic' }
};

export default config;