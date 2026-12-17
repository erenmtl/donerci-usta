// ============================================================================
// 💬 ÜYELİKSİZ DOĞRUDAN GERİ BİLDİRİM MODALI (FeedbackModal.ts)
// Oyuncuların GitHub veya herhangi bir hesaba giriş yapmadan doğrudan oyun
// içinden tek tıkla geliştirici e-postasına (FormSubmit AJAX) mesaj göndermesini sağlar.
// ============================================================================

import type { GameEngine } from '../core/GameEngine.ts';
import { I18n } from '../core/i18n.ts';

export const FEEDBACK_CONFIG = {
  recipientEmail: 'iletisim.donerciusta1@gmail.com',
  // FormSubmit AJAX köprüsü: Oyuncular için sıfır üyelik, doğrudan e-postaya tablo formatında iletim
  formSubmitAjaxUrl: 'https://formsubmit.co/ajax/iletisim.donerciusta1@gmail.com'
};

export class FeedbackModal {
  public static open(
    layer: HTMLElement,
    engine: GameEngine,
    onToast: (title: string, text: string, type?: 'info' | 'success' | 'warning' | 'danger') => void
  ): void {
    const st = engine.state;
    let selectedCategory = '💡 Özellik Önerisi';
    let selectedRating = 5;
    let isSubmitting = false;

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
              <span class="badge badge-success" style="margin-bottom:4px;">💬 ÜYELİKSİZ HIZLI GERİ BİLDİRİM</span>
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
            <label class="form-label">İsim veya E-posta (İsteğe Bağlı)</label>
            <input id="fb-sender" type="text" class="form-input" maxlength="80" placeholder="Anonim kalabilir veya dönüş isterseniz e-postanızı yazabilirsiniz" />
          </div>

          <div class="form-group">
            <label class="form-label">Mesajınız / Öneriniz</label>
            <textarea id="fb-message" class="form-input" rows="4" maxlength="2000" placeholder="Oyunda beğendiğiniz şeyleri, gördüğünüz bir hatayı veya görmek istediğiniz yeni bir özelliği kısaca yazın..." style="resize:vertical;min-height:92px;"></textarea>
          </div>

          <!-- Bot koruması (gizli honeypot) -->
          <input type="text" id="fb-honey" style="display:none;" tabindex="-1" autocomplete="off" />

          <label style="display:flex;align-items:center;gap:8px;font-size:0.78rem;color:var(--text-secondary);cursor:pointer;">
            <input type="checkbox" id="fb-include-diag" checked />
            Oyun & cihaz bilgisini ekle (Gün ${st.time.day}, ${st.branches?.length || 1} Şube, ${window.innerWidth}x${window.innerHeight}, ${I18n.getLang().toUpperCase()})
          </label>

          <div id="fb-status-box" style="display:none;padding:10px 12px;border-radius:10px;font-size:0.82rem;font-weight:700;"></div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
            <button class="btn btn-primary" style="flex:1;" id="btn-fb-send-direct">
              🚀 Gönder (Üyelik Gerektirmez)
            </button>
            <button class="btn btn-outline btn-sm" id="btn-fb-mailto" title="E-posta uygulamanızla gönderin">
              📧 Mail Uygulaması
            </button>
            <button class="btn btn-outline btn-sm" id="btn-fb-copy">
              📋 Kopyala
            </button>
          </div>
          <div style="font-size:0.73rem;color:var(--text-muted);">
            Üyelik veya giriş gerekmez; mesajınız doğrudan geliştirici ekibine (<strong>${FEEDBACK_CONFIG.recipientEmail}</strong>) güvenli şekilde iletilir.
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

    const buildPayload = () => {
      const sender = ((layer.querySelector('#fb-sender') as HTMLInputElement)?.value || '').trim();
      const msg = ((layer.querySelector('#fb-message') as HTMLTextAreaElement)?.value || '').trim();
      const honey = ((layer.querySelector('#fb-honey') as HTMLInputElement)?.value || '').trim();
      const incDiag = (layer.querySelector('#fb-include-diag') as HTMLInputElement)?.checked ?? true;
      const diag = incDiag
        ? `Yıl ${st.time.year} • Gün ${st.time.day} (${st.time.daysPerYear || 30}g/yıl) • ${st.branches?.length || 1} Şube • Ekran ${window.innerWidth}x${window.innerHeight} • Dil: ${I18n.getLang().toUpperCase()}`
        : 'Paylaşılmadı';

      const plainText = [
        `Kategori: ${selectedCategory}`,
        `Puan: ${'★'.repeat(selectedRating)}${'☆'.repeat(5 - selectedRating)} (${selectedRating}/5)`,
        sender ? `Gönderen: ${sender}` : 'Gönderen: Anonim Oyuncu',
        '',
        'Mesaj:',
        msg || '(Mesaj girilmedi)',
        '',
        `Oyun Teşhis Bilgisi: ${diag}`
      ].join('\n');

      return { sender, msg, honey, diag, plainText };
    };

    const showStatus = (text: string, isError: boolean) => {
      const box = layer.querySelector('#fb-status-box') as HTMLElement | null;
      if (!box) return;
      box.style.display = 'block';
      box.style.background = isError ? 'rgba(214,69,69,0.14)' : 'rgba(56,211,159,0.14)';
      box.style.border = `1px solid ${isError ? 'var(--danger-light)' : 'var(--emerald)'}`;
      box.style.color = isError ? 'var(--danger-light)' : 'var(--emerald)';
      box.textContent = text;
    };

    layer.querySelector('#btn-fb-send-direct')?.addEventListener('click', async () => {
      if (isSubmitting) return;
      const { sender, msg, honey, diag } = buildPayload();
      if (!msg) {
        onToast('Mesaj Boş', 'Lütfen göndermeden önce kısaca düşüncenizi yazın.', 'warning');
        return;
      }

      const sendBtn = layer.querySelector('#btn-fb-send-direct') as HTMLButtonElement | null;
      isSubmitting = true;
      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.textContent = '⏳ Gönderiliyor...';
      }

      try {
        const res = await fetch(FEEDBACK_CONFIG.formSubmitAjaxUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            _subject: `[Dönerci Usta] ${selectedCategory} (${selectedRating}/5 ★)`,
            _template: 'table',
            _captcha: 'false',
            _honey: honey,
            Kategori: selectedCategory,
            Puan: `${selectedRating}/5 ★`,
            Gonderen: sender || 'Anonim Oyuncu',
            Mesaj: msg,
            Oyun_Teshis: diag
          })
        });

        let ok = res.ok;
        if (ok) {
          try {
            const json = await res.json();
            if (json && json.success === 'false') ok = false;
          } catch {
            // JSON parse başarısız olsa da HTTP 200 başarılı kabul edilir
          }
        }

        if (ok) {
          onToast('Geri Bildiriminiz İletildi ✅', 'Teşekkürler! Mesajınız geliştiriciye doğrudan ulaştı.', 'success');
          close();
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      } catch {
        isSubmitting = false;
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.textContent = '🚀 Tekrar Dene';
        }
        showStatus(
          'Bağlantı veya reklam engelleyici doğrudan gönderimi durdurdu. Aşağıdaki "📧 Mail Uygulaması" veya "📋 Kopyala" butonunu kullanabilirsiniz.',
          true
        );
      }
    });

    layer.querySelector('#btn-fb-mailto')?.addEventListener('click', () => {
      const { msg, plainText } = buildPayload();
      if (!msg) {
        onToast('Mesaj Boş', 'Lütfen göndermeden önce kısaca düşüncenizi yazın.', 'warning');
        return;
      }
      const subject = `[Dönerci Usta] ${selectedCategory} (${selectedRating}/5 ★)`;
      const mailtoUrl = `mailto:${FEEDBACK_CONFIG.recipientEmail}?subject=${encodeURIComponent(
        subject
      )}&body=${encodeURIComponent(plainText)}`;
      window.location.href = mailtoUrl;
      onToast('E-posta Uygulaması Açılıyor 📧', 'Hazır mesajınızı tek tıkla gönderebilirsiniz.', 'info');
    });

    layer.querySelector('#btn-fb-copy')?.addEventListener('click', async () => {
      const { plainText } = buildPayload();
      try {
        await navigator.clipboard.writeText(plainText);
        onToast('Kopyalandı 📋', `Geri bildirim metni kopyalandı (${FEEDBACK_CONFIG.recipientEmail}).`, 'success');
      } catch {
        showStatus(`Kopyalamak için mesaj kutusundaki metni seçip ${FEEDBACK_CONFIG.recipientEmail} adresine gönderebilirsiniz.`, false);
      }
    });
  }
}
