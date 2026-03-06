import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fms.app',
  appName: 'FMS',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
