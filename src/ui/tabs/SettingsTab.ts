// ============================================================================
// ⚙️ KAYIT SLOTLARI VE AYARLAR SEKMESİ (SettingsTab.ts)
// ============================================================================

import type { GameEngine } from '../../core/GameEngine.ts';
import { SaveManager } from '../../core/SaveManager.ts';
import { SetupModal } from '../SetupModal.ts';
import { I18n } from '../../core/i18n.ts';
import { escapeHtml } from '../../core/sanitize.ts';

export class SettingsTab {
  public static render(
    container: HTMLElement,
    root: HTMLElement,
    engine: GameEngine,
    onRefresh: () => void,
    onFullReset: () => void,
    onToast: (title: string, text: string, type?: 'info' | 'success' | 'warning' | 'danger') => void,
    onOpenLifeSummary?: () => void,
    onOpenFeedback?: () => void
  ): void {
    const slots = SaveManager.getSlotsMeta();
    const daysPerYear = engine.state.time.daysPerYear || 30;
    const lengthLabel = daysPerYear === 14 ? 'Hızlı (14 Gün/Yıl)' : daysPerYear === 120 ? 'Uzun (120 Gün/Yıl)' : 'Normal (30 Gün/Yıl)';

    container.innerHTML = `
      <div class="panel-scroll">
        <div class="section-title">
          <h2>⚙️ Kayıt Slotları, Tema ve Yeni Oyun</h2>
        </div>

        <div class="card-grid" style="margin-bottom:18px;">
          ${slots
            .map(
              (s) => `
            <div class="game-card">
              <div class="card-head">
                <div class="card-title">💾 ${s.label}</div>
                <span class="badge ${s.exists ? 'badge-success' : 'badge-neutral'}">${s.exists ? 'Dolu' : 'Boş'}</span>
              </div>
              ${
                s.exists
                  ? `<div style="font-size:0.82rem;color:var(--text-secondary);">
                      <strong>${escapeHtml(s.shopName)}</strong> (${escapeHtml(s.playerName)})<br/>
                      Yıl ${s.year} • Gün ${s.day} • Kasa: ${Math.round(s.cash || 0).toLocaleString('tr-TR')} ₺<br/>
                      <span style="font-size:0.74rem;color:var(--text-muted);">Kayıt: ${escapeHtml(s.savedAt)}</span>
                    </div>`
                  : `<div style="font-size:0.82rem;color:var(--text-muted);">Bu slota henüz kayıt yapılmadı.</div>`
              }
              <div style="display:flex;gap:6px;margin-top:auto;">
                <button class="btn btn-primary btn-sm" data-save-slot="${s.slotId}">💾 Kaydet</button>
                <button class="btn btn-sm" data-load-slot="${s.slotId}" ${!s.exists ? 'disabled' : ''}>📂 Yükle</button>
                <button class="btn btn-danger btn-sm" data-del-slot="${s.slotId}" ${!s.exists ? 'disabled' : ''}>🗑️</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="game-card" style="margin-bottom:18px;">
          <div class="card-head">
            <div class="card-title">🌍 Oyun Dili / Game Language (Global)</div>
            <span class="badge badge-info">${I18n.getLang() === 'en' ? '🇬🇧 English Active' : '🇹🇷 Türkçe Aktif'}</span>
          </div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">
            Oyunu Türkçe veya İngilizce (Global) olarak anında değiştirebilirsiniz. Üst bardaki <strong>TR / EN</strong> tuşunu da kullanabilirsiniz.
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;">
            <button class="btn ${I18n.getLang() === 'tr' ? 'btn-primary' : 'btn-outline'} btn-sm" data-set-lang="tr">🇹🇷 Türkçe (TR)</button>
            <button class="btn ${I18n.getLang() === 'en' ? 'btn-primary' : 'btn-outline'} btn-sm" data-set-lang="en">🇬🇧 English (Global EN)</button>
          </div>
        </div>

        <div class="dashboard-2col" style="margin-bottom:18px;">
          <div class="game-card" style="border-color:var(--accent-secondary);">
            <div class="card-head">
              <div class="card-title">📜 Paylaşılabilir Hayat & İmparatorluk Özeti</div>
              <span class="badge badge-warning">${lengthLabel}</span>
            </div>
            <div style="font-size:0.83rem;color:var(--text-secondary);">
              Oyunu bıraktığınız herhangi bir anda veya emekli olurken karakterinizin ve şirketinizin tüm istatistiklerini görsel PNG kartı olarak indirin veya paylaşın!
            </div>
            <div>
              <button class="btn btn-primary btn-sm" id="btn-settings-life-summary">📜 Hayat Özeti Kartını Görüntüle & Paylaş</button>
            </div>
          </div>

          <div class="game-card" style="border-color:var(--sky);">
            <div class="card-head">
              <div class="card-title">💬 Geri Bildirim & Hata Bildirimi</div>
              <span class="badge badge-info">Tek Tıkla Gönder</span>
            </div>
            <div style="font-size:0.83rem;color:var(--text-secondary);">
              Oyundaki fikirlerinizi, yeni özellik taleplerinizi veya gördüğünüz hataları kolayca geliştiriciye iletin.
            </div>
            <div>
              <button class="btn btn-outline btn-sm" id="btn-settings-feedback">💬 Geri Bildirim Formunu Aç</button>
            </div>
          </div>
        </div>

        <div class="game-card">
          <div class="card-title">🔄 Yeni Oyun Başlat & Gizlilik</div>
          <div style="font-size:0.84rem;color:var(--text-secondary);">
            Farklı bir şehir (81 İl), aile durumu veya başlangıç senaryosu ile sıfırdan yeni bir döner dükkanı kurmak isterseniz aşağıdaki butonu kullanabilirsiniz. Tüm kayıtlarınız yalnızca kendi cihazınızda saklanır.
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <button class="btn btn-danger" id="btn-new-game-modal">🔥 Yeni Karakter & Dükkan Kurulum Ekranını Aç</button>
            <a class="btn btn-outline btn-sm" href="./privacy.html" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">🔒 Gizlilik Politikası</a>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-save-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = (btn as HTMLElement).getAttribute('data-save-slot');
        if (slotId && SaveManager.saveSlot(slotId, engine.state)) {
          onToast('Oyun Kaydedildi 💾', `${slotId.toUpperCase()} üzerine başarıyla kaydedildi.`, 'success');
          onRefresh();
        }
      });
    });

    container.querySelectorAll('[data-load-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = (btn as HTMLElement).getAttribute('data-load-slot');
        if (!slotId) return;
        const loaded = SaveManager.loadSlot(slotId);
        if (loaded) {
          engine.state = loaded;
          engine.recalculateShopStats();
          onToast('Kayıt Yüklendi 📂', `${loaded.shop.name} yüklendi.`, 'info');
          onFullReset();
        }
      });
    });

    container.querySelectorAll('[data-del-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = (btn as HTMLElement).getAttribute('data-del-slot');
        if (slotId) {
          SaveManager.deleteSlot(slotId);
          onRefresh();
        }
      });
    });

    container.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = (btn as HTMLElement).getAttribute('data-set-lang') as 'tr' | 'en';
        if (lang) {
          I18n.setLang(lang);
          onFullReset();
        }
      });
    });

    container.querySelector('#btn-settings-life-summary')?.addEventListener('click', () => {
      onOpenLifeSummary?.();
    });

    container.querySelector('#btn-settings-feedback')?.addEventListener('click', () => {
      onOpenFeedback?.();
    });

    container.querySelector('#btn-new-game-modal')?.addEventListener('click', () => {
      engine.setSpeed(0);
      SetupModal.render(root, engine, () => {
        onFullReset();
      });
    });
  }
}
