import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.donerciusta.app',
  appName: 'Dönerci Usta',
  webDir: 'docs',
  ios: {
    contentInset: 'never',
    backgroundColor: '#09121b',
    preferredContentMode: 'mobile',
    allowsLinkPreview: false,
    scrollEnabled: false
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1400,
      launchAutoHide: true,
      backgroundColor: '#09121b',
      showSpinner: false
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#09121b',
      overlaysWebView: true
    }
  }
};

export default config;
