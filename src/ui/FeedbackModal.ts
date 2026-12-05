// ============================================================================
// 💬 KOLAY GERİ BİLDİRİM MODALI (FeedbackModal.ts)
// Tek tıkla GitHub Issues (veya opsiyonel Formspree/Web3Forms e-posta köprüsü)
// üzerinden otomatik oyun teşhis bilgileriyle geri bildirim gönderir.
// ============================================================================

import type { GameEngine } from '../core/GameEngine.ts';
import { I18n } from '../core/i18n.ts';

export const FEEDBACK_CONFIG = {
  githubRepo: 'erenmtl/donerci-usta',
  // İsterseniz ücretsiz bir Formspree (https://formspree.io) veya Web3Forms endpoint'i
  // ekleyerek oyuncuların GitHub hesabı olmadan doğrudan e-postanıza tek tıkla yazmasını sağlayabilirsiniz:
  formspreeEndpoint: ''
};

export class FeedbackModal {
  public static open(
    layer: HTMLElement,
    engine: GameEngine,
    onToast: (title: string, text: string, type?: 'info' | 'success' | 'warning' | 'danger') => void
  ): void {
    const st = engine.state;
    let selectedCategory = '💡 Özellik Önerisi';
    let selectedLabel = 'enhancement';
    let selectedRating = 5;

    const categories = [
      { id: 'bug', label: '🐞 Hata / Bug' },
      { id: 'enhancement', label: '💡 Özellik Önerisi' },
      { id: 'balance', label: '⚖️ Ekonomi / Denge' },
      { id: 'mobile', label: '📱 Mobil / Arayüz' }
    ];

    layer.innerHTML = `
      <div class="modal-backdrop" id="feedback-backdrop">
        <div class="modal-box" style="max-width:580px;border-color:var(--sky);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <span class="badge badge-info" style="margin-bottom:4px;">💬 OYUNCU GERİ BİLDİRİMİ</span>
              <h2 style="font-size:1.25rem;font-weight:900;">Fikrini Paylaş veya Hata Bildir</h2>
            </div>
            <button class="btn btn-sm" id="btn-close-feedback">✖ Kapat</button>
          </div>

          <div class="form-group">
            <label class="form-label">Konu Kategorisi</label>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${categories
                .map(
                  (c, idx) => `
                <button class="btn btn-sm ${idx === 1 ? 'btn-primary' : ''}" data-fb-cat="${c.id}" data-fb-label="${c.label}">
                  ${c.label}
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Oyun Puanın</label>
            <div style="display:flex;gap:6px;" id="fb-stars">
              ${[1, 2, 3, 4, 5]
                .map(
                  (star) => `
                <button class="btn btn-sm btn-primary" data-fb-star="${star}" style="min-width:40px;">★ ${star}</button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Mesajınız / Öneriniz</label>
            <textarea id="fb-message" class="form-input" rows="4" placeholder="Oyunda beğendiğiniz şeyleri, gördüğünüz bir hatayı veya görmek istediğiniz yeni bir özelliği kısaca yazın..." style="resize:vertical;min-height:92px;"></textarea>
          </div>

          <label style="display:flex;align-items:center;gap:8px;font-size:0.78rem;color:var(--text-secondary);cursor:pointer;">
            <input type="checkbox" id="fb-include-diag" checked />
            Oyun & cihaz bilgisini ekle (Gün ${st.time.day}, ${st.branches?.length || 1} Şube, ${window.innerWidth}x${window.innerHeight}, ${I18n.getLang().toUpperCase()})
          </label>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <button class="btn btn-primary" style="flex:1;" id="btn-fb-send-github">
              🚀 Gönder (GitHub Geri Bildirim Kutusu)
            </button>
            <button class="btn btn-outline btn-sm" id="btn-fb-copy">
              📋 Mesajı Kopyala
            </button>
          </div>
          <div style="font-size:0.73rem;color:var(--text-muted);">
            Tüm geri bildirimler doğrudan <strong>github.com/${FEEDBACK_CONFIG.githubRepo}/issues</strong> geliştirici panosuna düzenli ve etiketli olarak düşer.
          </div>
        </div>
      </div>
    `;

    I18n.translateDOM(layer);

    const close = () => {
      layer.innerHTML = '';
    };
    layer.querySelector('#btn-close-feedback')?.addEventListener('click', close);
    layer.querySelector('#feedback-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'feedback-backdrop') close();
    });

    layer.querySelectorAll('[data-fb-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedLabel = (btn as HTMLElement).getAttribute('data-fb-cat') || 'enhancement';
        selectedCategory = (btn as HTMLElement).getAttribute('data-fb-label') || '💡 Özellik Önerisi';
        layer.querySelectorAll('[data-fb-cat]').forEach((b) => b.classList.remove('btn-primary'));
        btn.classList.add('btn-primary');
      });
    });

    layer.querySelectorAll('[data-fb-star]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedRating = Number((btn as HTMLElement).getAttribute('data-fb-star')) || 5;
        layer.querySelectorAll('[data-fb-star]').forEach((b) => {
          const val = Number((b as HTMLElement).getAttribute('data-fb-star'));
          b.classList.toggle('btn-primary', val <= selectedRating);
        });
      });
    });

    const buildBody = () => {
      const msg = ((layer.querySelector('#fb-message') as HTMLTextAreaElement)?.value || '').trim();
      const incDiag = (layer.querySelector('#fb-include-diag') as HTMLInputElement)?.checked ?? true;
      const lines = [
        `**Kategori:** ${selectedCategory}`,
        `**Puan:** ${'★'.repeat(selectedRating)}${'☆'.repeat(5 - selectedRating)} (${selectedRating}/5)`,
        '',
        `**Mesaj:**`,
        msg || '(Mesaj girilmedi)'
      ];
      if (incDiag) {
        lines.push(
          '',
          '---',
          `**Oyun Teşhis Bilgisi:** Yıl ${st.time.year} • Gün ${st.time.day} (${st.time.daysPerYear || 30}g/yıl) • ${st.branches?.length || 1} Şube • Ekran ${window.innerWidth}x${window.innerHeight} • Dil: ${I18n.getLang().toUpperCase()}`
        );
      }
      return { msg, body: lines.join('\n') };
    };

    layer.querySelector('#btn-fb-send-github')?.addEventListener('click', async () => {
      const { msg, body } = buildBody();
      if (!msg) {
        onToast('Mesaj Boş', 'Lütfen göndermeden önce kısaca düşüncenizi yazın.', 'warning');
        return;
      }

      // Eğer Formspree/Web3Forms e-posta endpoint'i tanımlandıysa uygulama içinden doğrudan gönder
      if (FEEDBACK_CONFIG.formspreeEndpoint) {
        try {
          const res = await fetch(FEEDBACK_CONFIG.formspreeEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              category: selectedCategory,
              rating: selectedRating,
              message: body
            })
          });
          if (res.ok) {
            onToast('Geri Bildiriminiz İletildi ✅', 'Teşekkürler! Mesajınız geliştiriciye ulaştı.', 'success');
            close();
            return;
          }
        } catch {
          // Ağ hatası olursa GitHub Issues bağlantısına düş
        }
      }

      const title = `[${selectedCategory}] ${msg.slice(0, 60)}`;
      const url = `https://github.com/${FEEDBACK_CONFIG.githubRepo}/issues/new?title=${encodeURIComponent(
        title
      )}&body=${encodeURIComponent(body)}&labels=${encodeURIComponent(selectedLabel)}`;
      window.open(url, '_blank', 'noopener,noreferrer');
      onToast('Geri Bildirim Penceresi Açıldı 🚀', 'Desteğiniz için teşekkür ederiz!', 'success');
      close();
    });

    layer.querySelector('#btn-fb-copy')?.addEventListener('click', async () => {
      const { body } = buildBody();
      try {
        await navigator.clipboard.writeText(body);
        onToast('Kopyalandı 📋', 'Geri bildirim metni panoya kopyalandı.', 'success');
      } catch {
        window.prompt('Geri bildirim metnini kopyalayın:', body);
      }
    });
  }
}
