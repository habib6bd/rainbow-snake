import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.rainbowsnake.kids',
  appName: 'Rainbow Snake',
  webDir: 'dist',
  android: {
    // No remote debugging of the WebView in release builds.
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#3ccf7a',
      showSpinner: false,
    },
  },
};

export default config;
