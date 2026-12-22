import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';

export interface PlatformHooks {
  /** App went to the background (or tab hidden). */
  onBackground: () => void;
  onForeground: () => void;
  /** Android back button. Return false to let the app close. */
  onBack: () => boolean;
}

export function setupPlatform(h: PlatformHooks) {
  // Browser tab switching (and a backup on Android).
  document.addEventListener('visibilitychange', () => (document.hidden ? h.onBackground() : h.onForeground()));

  if (!Capacitor.isNativePlatform()) return;

  // Full-screen (hidden system bars) is handled natively in MainActivity.
  void App.addListener('pause', h.onBackground);
  void App.addListener('resume', h.onForeground);
  void App.addListener('backButton', () => {
    if (!h.onBack()) void App.exitApp();
  });
}

export function hideSplash() {
  if (Capacitor.isNativePlatform()) void SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {});
}
