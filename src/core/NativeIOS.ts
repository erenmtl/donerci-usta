// ============================================================================
// 🍎 NATIVE iOS (CAPACITOR) KÖPRÜSÜ (NativeIOS.ts)
// StatusBar, SplashScreen, Haptics, Native Share Sheet (PNG + Metin),
// App Lifecycle (Arka Plan Kaydı) ve iOS UserDefaults (Preferences) Yedeklemesi.
// Web ve Vitest ortamlarında sıfır hata ile zarif şekilde geri düşer.
// ============================================================================

import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';

const PERSISTED_KEYS = [
  'donerci_usta_autosave',
  'donerci_usta_save_slot1',
  'donerci_usta_save_slot2',
  'donerci_usta_save_slot3',
  'donerci_usta_lang'
];

export class NativeIOS {
  private static initialized = false;

  public static isNative(): boolean {
    try {
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  }

  public static isIOS(): boolean {
    try {
      return Capacitor.getPlatform() === 'ios';
    } catch {
      return false;
    }
  }

  /**
   * Uygulama açılışında GameEngine yüklenmeden önce çağrılır.
   * iOS WKWebView bellek temizliği nedeniyle localStorage silindiyse
   * native UserDefaults (Preferences) yedeğinden kayıtları geri yükler.
   */
  public static async hydrateSavesFromNative(): Promise<void> {
    if (!this.isNative() || typeof localStorage === 'undefined') return;
    try {
      for (const key of PERSISTED_KEYS) {
        const localVal = localStorage.getItem(key);
        if (!localVal) {
          const { value } = await Preferences.get({ key });
          if (value) {
            localStorage.setItem(key, value);
          }
        }
      }
    } catch (err) {
      console.warn('Native iOS kayıt geri yükleme uyarısı:', err);
    }
  }

  public static mirrorSaveToNative(key: string, value: string): void {
    if (!this.isNative()) return;
    Preferences.set({ key, value }).catch(() => {});
  }

  public static removeNativeSave(key: string): void {
    if (!this.isNative()) return;
    Preferences.remove({ key }).catch(() => {});
  }

  public static async initNativeShell(
    theme: 'dark' | 'light',
    onBackground: () => void,
    onForeground?: () => void
  ): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (typeof document !== 'undefined') {
      if (this.isNative()) {
        document.documentElement.classList.add('capacitor-native');
      }
      if (this.isIOS()) {
        document.documentElement.classList.add('ios-native');
      }

      // iOS Safari & WKWebView için güvenilir arka plan kayıt tetikleyicileri
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
          onBackground();
        } else {
          onForeground?.();
        }
      });
      window.addEventListener('pagehide', () => onBackground());
    }

    if (!this.isNative()) return;

    await this.syncStatusBarTheme(theme);

    try {
      await App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          onBackground();
        } else {
          onForeground?.();
        }
      });
    } catch {
      // ignore on unsupported platforms
    }

    try {
      await SplashScreen.hide();
    } catch {
      // ignore if splash already hidden
    }
  }

  public static async syncStatusBarTheme(theme: 'dark' | 'light'): Promise<void> {
    if (!this.isNative()) return;
    try {
      // Koyu arka plan (#09121b) üstünde açık (beyaz) saat/pil ikonları -> Style.Dark
      // Açık arka plan (#eef3f8) üstünde koyu (siyah) saat/pil ikonları -> Style.Light
      await StatusBar.setStyle({
        style: theme === 'light' ? Style.Light : Style.Dark
      });
      if (!this.isIOS()) {
        await StatusBar.setBackgroundColor({
          color: theme === 'light' ? '#eef3f8' : '#09121b'
        });
      }
    } catch {
      // ignore on web
    }
  }

  public static hapticTap(level: 'light' | 'medium' | 'heavy' = 'light'): void {
    if (!this.isNative()) return;
    const style =
      level === 'heavy'
        ? ImpactStyle.Heavy
        : level === 'medium'
          ? ImpactStyle.Medium
          : ImpactStyle.Light;
    Haptics.impact({ style }).catch(() => {});
  }

  public static hapticNotify(kind: 'success' | 'warning' | 'error' = 'success'): void {
    if (!this.isNative()) return;
    const type =
      kind === 'error'
        ? NotificationType.Error
        : kind === 'warning'
          ? NotificationType.Warning
          : NotificationType.Success;
    Haptics.notification({ type }).catch(() => {});
  }

  public static async shareText(title: string, text: string): Promise<boolean> {
    if (this.isNative()) {
      try {
        await Share.share({
          title,
          text,
          dialogTitle: title
        });
        return true;
      } catch {
        return false;
      }
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * iOS WKWebView'da <a download> çalışmadığı için PNG kartını cihaz önbelleğine yazıp
   * yerel iOS Paylaşım Ekranı (Fotoğraflara Kaydet / WhatsApp / Instagram / AirDrop) ile açar.
   */
  public static async sharePngDataUrl(
    dataUrl: string,
    filename: string,
    title: string
  ): Promise<boolean> {
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

    if (this.isNative()) {
      try {
        const written = await Filesystem.writeFile({
          path: filename,
          data: base64Data,
          directory: Directory.Cache
        });
        await Share.share({
          title,
          url: written.uri,
          dialogTitle: title
        });
        return true;
      } catch (err) {
        console.warn('Native PNG paylaşımı başarısız:', err);
        return false;
      }
    }

    // Mobil Safari / Modern tarayıcılarda Web Share API (files) desteği
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title, files: [file] });
          return true;
        }
      }
    } catch {
      // Kullanıcı iptal ettiyse veya desteklenmiyorsa standart indirmeye düş
    }
    return false;
  }
}
