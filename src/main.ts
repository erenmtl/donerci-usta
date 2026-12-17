// ============================================================================
// DÖNERCİ USTA - UYGULAMA GİRİŞ NOKTASI (main.ts)
// ============================================================================

import { GameEngine } from './core/GameEngine.ts';
import { UIManager } from './ui/UIManager.ts';
import { SaveManager } from './core/SaveManager.ts';
import { NativeIOS } from './core/NativeIOS.ts';

window.addEventListener('DOMContentLoaded', async () => {
  const appRoot = document.getElementById('app');
  if (!appRoot) {
    throw new Error('#app kök elementi bulunamadı!');
  }

  // iOS WKWebView bellek temizliği olduysa UserDefaults yedeğinden kayıtları geri yükle
  await NativeIOS.hydrateSavesFromNative();

  const engine = new GameEngine();
  const ui = new UIManager(appRoot, engine);

  let speedBeforeBackground: 0 | 1 | 2 | 4 = 0;

  await NativeIOS.initNativeShell(
    engine.state.theme || 'dark',
    () => {
      // Uygulama arka plana geçerken bekleyen otomatik kaydı anında diske yaz ve zamanı duraklat
      if (engine.state.initialized) {
        SaveManager.saveAuto(engine.state, true);
        if (engine.state.time.speed > 0) {
          speedBeforeBackground = engine.state.time.speed;
          engine.setSpeed(0);
        }
      }
    },
    () => {
      // Ön plana dönünce önceki oyun hızını geri yükle
      if (engine.state.initialized && speedBeforeBackground > 0 && engine.state.time.speed === 0) {
        engine.setSpeed(speedBeforeBackground);
        speedBeforeBackground = 0;
        ui.updateTopBarLive();
      }
    }
  );

  // Hata ayıklama ve konsol erişimi için global referans
  (window as any).__DONERCI_USTA__ = { engine, ui };
});
