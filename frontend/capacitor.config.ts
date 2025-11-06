import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.voyagerbot.app',
  appName: 'Voyager Bot',
  webDir: 'out',
  server: {
    androidScheme: 'http'
  }
};

export default config;
