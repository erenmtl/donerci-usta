// ============================================================================
// 📜 PAYLAŞILABİLİR HAYAT & İMPARATORLUK ÖZETİ KARTI (LifeSummaryModal.ts)
// Oyun sonunda veya oyuncunun oyunu bıraktığı herhangi bir anda karakter ve şirket
// istatistiklerini görsel PNG kartı olarak indirir veya metin olarak paylaşır.
// ============================================================================

import type { GameEngine } from '../core/GameEngine.ts';
import type { GameState } from '../types/index.ts';
import { ACHIEVEMENTS } from '../data/achievements.ts';
import { QUEST_CATALOG } from '../data/quests.ts';
import { I18n } from '../core/i18n.ts';
import { escapeHtml } from '../core/sanitize.ts';
import { NativeIOS } from '../core/NativeIOS.ts';

export interface LifeSummaryStats {
  careerTitle: string;
  playerName: string;
  playerAge: number;
  shopName: string;
  city: string;
  year: number;
  day: number;
  daysPerYear: number;
  netWorth: number;
  cash: number;
  peakCash: number;
  totalBranches: number;
  companyBranches: number;
  franchises: number;
  provincesCount: number;
  lifetimeCustomers: number;
  cumulativeProfit: number;
  countryRep: number;
  avgHygiene: number;
  rivalsDefeated: number;
  homegrownManagers: number;
  totalManagers: number;
  questsDone: number;
  questsTotal: number;
  achievementsDone: number;
  achievementsTotal: number;
  familyHarmony: number;
  hasGastronomyStar: boolean;
  hasRdKitchen: boolean;
  hasLivestockFarm: boolean;
  hasWarehouse: boolean;
  successorName?: string;
}

export class LifeSummaryModal {
  public static collectStats(engine: GameEngine): LifeSummaryStats {
    const st: GameState = engine.state;
    const netWorth = engine.getNetWorth();
    const branches = st.branches || [];
    const companyBranches = branches.filter((b) => !b.isFranchise).length;
    const franchises = branches.filter((b) => b.isFranchise).length;
    const provincesCount = new Set(branches.map((b) => b.provinceId)).size;
    const avgHygiene = Math.round(
      branches.reduce((s, b) => s + (b.hygiene || 80), 0) / Math.max(1, branches.length)
    );
    const cumulativeProfit = Math.round(
      branches.reduce((s, b) => s + (b.totalCumulativeProfit || 0), 0)
    );
    const countryRep = Math.round(st.reputation?.countryReputation || 54);
    const hasGastronomyStar = Boolean(st.chainManagement?.gastronomyStarAwarded);
    const hasRdKitchen = Boolean(st.chainManagement?.rdKitchenBuilt);
    const hasLivestockFarm = Boolean(st.chainManagement?.livestockFarmBuilt);
    const hasWarehouse = Boolean(st.chainManagement?.warehouse?.built);
    const rivalsDefeated = Math.max(
      st.careerStats?.rivalsDefeated || 0,
      branches.filter((b) => b.monopolyBonusEarned).length
    );
    const homegrownManagers = Math.max(
      st.careerStats?.homegrownManagersCount || 0,
      (st.chainManagement?.managers || []).filter((m) => m.homegrown).length
    );

    let careerTitle = '🌯 Mahallenin Emektar Döner Ustası';
    if (hasGastronomyStar && branches.length >= 5) {
      careerTitle = '🌟 Altın Şiş Gastronomi Efsanesi';
    } else if (branches.length >= 8 || provincesCount >= 4) {
      careerTitle = '👑 Türkiye Döner İmparatoru';
    } else if (branches.length >= 5) {
      careerTitle = '🏛️ Ulusal Döner Holding Patronu';
    } else if (branches.length >= 3) {
      careerTitle = '🏙️ Şehirlerarası Marka Kurucusu';
    } else if (branches.length === 2) {
      careerTitle = '🏪 Büyüyen Zincir Ustası';
    } else if (netWorth >= 750000) {
      careerTitle = '💰 Semtin Varlıklı Baş Ustası';
    }

    const successor = st.player.successorId
      ? st.family.members.find((m) => m.id === st.player.successorId)?.name
      : undefined;

    return {
      careerTitle,
      playerName: st.player.name,
      playerAge: st.player.age,
      shopName: st.shop.name,
      city: st.player.city,
      year: st.time.year,
      day: st.time.day,
      daysPerYear: st.time.daysPerYear || 30,
      netWorth,
      cash: Math.round(st.finance.cash),
      peakCash: Math.max(Math.round(st.finance.cash), st.careerStats?.peakCash || 0),
      totalBranches: branches.length,
      companyBranches,
      franchises,
      provincesCount,
      lifetimeCustomers: st.quests?.lifetimeCustomersServed || 0,
      cumulativeProfit,
      countryRep,
      avgHygiene,
      rivalsDefeated,
      homegrownManagers,
      totalManagers: (st.chainManagement?.managers || []).length,
      questsDone: (st.quests?.completedQuestIds || []).length,
      questsTotal: QUEST_CATALOG.length,
      achievementsDone: (st.unlockedAchievements || []).length,
      achievementsTotal: ACHIEVEMENTS.length,
      familyHarmony: Math.round(st.family?.familyHarmony ?? st.family?.avgHappiness ?? 84),
      hasGastronomyStar,
      hasRdKitchen,
      hasLivestockFarm,
      hasWarehouse,
      successorName: successor
    };
  }

  public static buildShareText(s: LifeSummaryStats): string {
    const badges: string[] = [];
    if (s.hasGastronomyStar) badges.push('🌟 Altın Şiş Yıldızı');
    if (s.hasRdKitchen) badges.push('🧪 Ar-Ge Mutfağı');
    if (s.hasLivestockFarm) badges.push('🐄 Besi Çiftliği');
    if (s.hasWarehouse) badges.push('🏭 Merkez Depo');

    return [
      `🌯 DÖNERCİ USTA — HAYAT & İMPARATORLUK ÖZETİ`,
      `━━━━━━━━━━━━━━━━━━━━━━━━`,
      `👤 ${s.playerName} (${s.playerAge} Yaş) — ${s.careerTitle}`,
      `🏪 Marka: ${s.shopName} (${s.city})`,
      `📅 Süre: Yıl ${s.year} • Gün ${s.day}`,
      `💰 Net Servet: ${s.netWorth.toLocaleString('tr-TR')} ₺ (Kasa: ${s.cash.toLocaleString('tr-TR')} ₺)`,
      `🗺️ Zincir: ${s.totalBranches} Lokasyon (${s.companyBranches} Öz Şube • ${s.franchises} Bayi • ${s.provincesCount} İl)`,
      `🍽️ Toplam Müşteri: ${s.lifetimeCustomers.toLocaleString('tr-TR')} kişi`,
      `🇹🇷 Marka İtibarı: ${s.countryRep}/100 • Ort. Hijyen: %${s.avgHygiene}`,
      `⚔️ İflas Ettirilen Rakip: ${s.rivalsDefeated} • 🎖️ Yetişen Müdür: ${s.homegrownManagers}`,
      `🎯 Görev: ${s.questsDone}/${s.questsTotal} • 🏆 Başarım: ${s.achievementsDone}/${s.achievementsTotal} • ❤️ Aile Uyumu: %${s.familyHarmony}`,
      badges.length > 0 ? `🏛️ Holding Unvanları: ${badges.join(' • ')}` : '',
      `🔗 Oyna: https://erenmtl.github.io/donerci-usta/`
    ]
      .filter(Boolean)
      .join('\n');
  }

  public static renderCanvasPng(s: LifeSummaryStats): string {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Arka plan koyu gece mavisi + altın ışıltı
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, '#09121b');
    bg.addColorStop(0.5, '#122436');
    bg.addColorStop(1, '#0b1621');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);

    // Altın çerçeve
    ctx.strokeStyle = '#f5c76b';
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, 1016, 1286);

    ctx.strokeStyle = 'rgba(56, 211, 159, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 984, 1254);

    // Üst başlık
    ctx.fillStyle = '#38d39f';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('DÖNERCİ USTA • HAYAT & İMPARATORLUK ÖZET KARTI', 80, 110);

    ctx.fillStyle = '#f5c76b';
    ctx.font = '900 54px sans-serif';
    ctx.fillText(s.shopName.slice(0, 28), 80, 185);

    ctx.fillStyle = '#f1f6fa';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`${s.playerName} (${s.playerAge} Yaş) • ${s.city}`, 80, 240);

    ctx.fillStyle = '#63b3ed';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(s.careerTitle, 80, 290);

    ctx.fillStyle = '#a8bed1';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(`Yıl ${s.year} • Gün ${s.day} (${s.daysPerYear} Gün/Yıl)   |   Ülke İtibarı: ${s.countryRep}/100   |   Hijyen: %${s.avgHygiene}`, 80, 340);

    // Ayırıcı çizgi
    ctx.fillStyle = 'rgba(245, 199, 107, 0.45)';
    ctx.fillRect(80, 368, 920, 3);

    // 2x4 İstatistik Kutuları
    const cards = [
      { label: 'NET SERVET', val: `${s.netWorth.toLocaleString('tr-TR')} ₺`, sub: `Kasa: ${s.cash.toLocaleString('tr-TR')} ₺`, col: '#38d39f' },
      { label: 'ZİNCİR BÜYÜKLÜĞÜ', val: `${s.totalBranches} ŞUBE`, sub: `${s.companyBranches} Öz Şube • ${s.franchises} Bayi • ${s.provincesCount} İl`, col: '#f5c76b' },
      { label: 'TOPLAM MÜŞTERİ', val: `${s.lifetimeCustomers.toLocaleString('tr-TR')}`, sub: 'Tüm şubelerde servis edilen', col: '#63b3ed' },
      { label: 'ZİNCİR TOPLAM KÂR', val: `${s.cumulativeProfit.toLocaleString('tr-TR')} ₺`, sub: `Zirve Nakit: ${s.peakCash.toLocaleString('tr-TR')} ₺`, col: '#38d39f' },
      { label: 'REKABET & YÖNETİM', val: `${s.rivalsDefeated} Rakip İflası`, sub: `${s.totalManagers} Müdür (${s.homegrownManagers} Çıraktan Yetişme)`, col: '#f68773' },
      { label: 'GÖREV & BAŞARIM', val: `${s.questsDone}/${s.questsTotal} Görev`, sub: `${s.achievementsDone}/${s.achievementsTotal} Başarım Rozeti`, col: '#b794f4' },
      { label: 'AİLE & MİRAS', val: `%${s.familyHarmony} Aile Uyumu`, sub: s.successorName ? `2. Kuşak Veliaht: ${s.successorName}` : 'Aile Ocağı Tütüyor', col: '#f5c76b' },
      { label: 'PRESTİJ & HOLDİNG', val: s.hasGastronomyStar ? 'ALTIN ŞİŞ YILDIZI' : `İtibar ${s.countryRep}/100`, sub: [s.hasWarehouse ? 'Depo' : '', s.hasRdKitchen ? 'Ar-Ge' : '', s.hasLivestockFarm ? 'Çiftlik' : ''].filter(Boolean).join(' • ') || 'Yükselen Marka', col: '#38d39f' }
    ];

    cards.forEach((c, i) => {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const x = 80 + colIdx * 475;
      const y = 405 + rowIdx * 185;
      const w = 445;
      const h = 158;

      ctx.fillStyle = '#142535';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#233a4f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);

      ctx.fillStyle = c.col;
      ctx.fillRect(x, y, 8, h);

      ctx.fillStyle = '#a8bed1';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(c.label, x + 28, y + 42);

      ctx.fillStyle = c.col;
      ctx.font = '900 38px sans-serif';
      ctx.fillText(c.val.slice(0, 20), x + 28, y + 96);

      ctx.fillStyle = '#cbd8e6';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(c.sub.slice(0, 38), x + 28, y + 134);
    });

    // Alt İmza
    ctx.fillStyle = 'rgba(245, 199, 107, 0.35)';
    ctx.fillRect(80, 1175, 920, 2);

    ctx.fillStyle = '#f5c76b';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('🌯 erenmtl.github.io/donerci-usta', 80, 1230);

    ctx.fillStyle = '#a8bed1';
    ctx.font = '600 22px sans-serif';
    ctx.fillText('Türkiye Bayileşme, Aile & Döner İmparatorluğu Simülasyonu', 80, 1272);

    return canvas.toDataURL('image/png');
  }

  public static open(
    layer: HTMLElement,
    engine: GameEngine,
    onToast: (title: string, text: string, type?: 'info' | 'success' | 'warning' | 'danger') => void,
    onNewGame?: () => void
  ): void {
    const s = this.collectStats(engine);
    const shareText = this.buildShareText(s);

    layer.innerHTML = `
      <div class="modal-backdrop" id="life-summary-backdrop">
        <div class="modal-box" style="max-width:780px;border-color:var(--accent-secondary);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <span class="badge badge-warning" style="margin-bottom:6px;">📜 PAYLAŞILABİLİR KARİYER & HAYAT ÖZETİ</span>
              <h2 style="font-size:1.38rem;font-weight:900;color:var(--accent-secondary);">🌯 ${escapeHtml(s.shopName)}</h2>
              <div style="font-size:0.86rem;color:var(--text-secondary);font-weight:700;">
                ${escapeHtml(s.playerName)} (${s.playerAge} Yaş) • ${escapeHtml(s.city)} • <strong>${escapeHtml(s.careerTitle)}</strong>
              </div>
            </div>
            <button class="btn btn-sm" id="btn-close-life-summary">✖ Kapat</button>
          </div>

          <!-- PAYLAŞILABİLİR ÖZET POSTER ÖNİZLEMESİ -->
          <div style="background:linear-gradient(145deg, #0d1b29, #162b40);border:2px solid var(--accent-secondary);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;border-bottom:1px solid rgba(245,199,107,0.28);padding-bottom:8px;">
              <span style="font-weight:900;color:var(--emerald);font-size:0.8rem;">📅 YIL ${s.year} • GÜN ${s.day} (${s.daysPerYear} GÜN/YIL)</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${s.hasGastronomyStar ? `<span class="badge badge-success">🌟 Altın Şiş Yıldızı</span>` : ''}
                ${s.hasRdKitchen ? `<span class="badge badge-info">🧪 Ar-Ge</span>` : ''}
                ${s.hasLivestockFarm ? `<span class="badge badge-info">🐄 Besi Çiftliği</span>` : ''}
                ${s.hasWarehouse ? `<span class="badge badge-warning">🏭 Merkez Depo</span>` : ''}
              </div>
            </div>

            <div class="kpi-strip" style="margin-bottom:0;">
              <div class="kpi-box">
                <span class="kpi-label">NET SERVET</span>
                <span class="kpi-value" style="color:var(--emerald);">${s.netWorth.toLocaleString('tr-TR')} ₺</span>
                <span class="kpi-sub">Kasa: ${s.cash.toLocaleString('tr-TR')} ₺</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">ZİNCİR & ŞUBELER</span>
                <span class="kpi-value" style="color:var(--accent-secondary);">${s.totalBranches} Lokasyon</span>
                <span class="kpi-sub">${s.companyBranches} Öz • ${s.franchises} Bayi • ${s.provincesCount} İl</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">TOPLAM MÜŞTERİ</span>
                <span class="kpi-value" style="color:var(--sky);">${s.lifetimeCustomers.toLocaleString('tr-TR')}</span>
                <span class="kpi-sub">Ülke İtibarı: ${s.countryRep}/100</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">KÜMÜLATİF KÂR</span>
                <span class="kpi-value" style="color:var(--emerald);">${s.cumulativeProfit.toLocaleString('tr-TR')} ₺</span>
                <span class="kpi-sub">Ort. Hijyen: %${s.avgHygiene}</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">REKABET & KADRO</span>
                <span class="kpi-value">${s.rivalsDefeated} Rakip İflası</span>
                <span class="kpi-sub">${s.totalManagers} Müdür (${s.homegrownManagers} Çıraktan)</span>
              </div>
              <div class="kpi-box">
                <span class="kpi-label">GÖREV & AİLE</span>
                <span class="kpi-value">${s.questsDone}/${s.questsTotal} Görev</span>
                <span class="kpi-sub">Başarım ${s.achievementsDone}/${s.achievementsTotal} • Aile %${s.familyHarmony}</span>
              </div>
            </div>
          </div>

          <!-- PAYLAŞIM & DIŞA AKTARMA AKSİYONLARI -->
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;align-items:center;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" id="btn-download-life-png">🖼️ Kartı PNG Olarak İndir</button>
              <button class="btn btn-success btn-sm" id="btn-share-life-text">📤 Paylaş / Özeti Kopyala</button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${
                onNewGame
                  ? `<button class="btn btn-danger btn-sm" id="btn-retire-and-restart">👑 Emekli Ol & Yeni Kariyer</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </div>
    `;

    I18n.translateDOM(layer);

    const close = () => {
      layer.innerHTML = '';
    };
    layer.querySelector('#btn-close-life-summary')?.addEventListener('click', close);
    layer.querySelector('#life-summary-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'life-summary-backdrop') close();
    });

    layer.querySelector('#btn-download-life-png')?.addEventListener('click', async () => {
      const dataUrl = this.renderCanvasPng(s);
      if (!dataUrl) {
        onToast('Hata', 'Kart görseli oluşturulamadı.', 'warning');
        return;
      }
      const filename = `donerci-usta-hayat-ozeti-yil-${s.year}.png`;
      // iOS & mobil cihazlarda yerel Paylaşım Ekranı (Fotoğraflara Kaydet / WhatsApp / Instagram)
      const sharedNatively = await NativeIOS.sharePngDataUrl(
        dataUrl,
        filename,
        `Dönerci Usta — ${s.shopName} Hayat Özeti`
      );
      if (sharedNatively) {
        onToast('Kart Hazır 🖼️', 'Paylaşım menüsünden "Görüntüyü Kaydet" ile galerinize kaydedebilir veya paylaşabilirsiniz!', 'success');
        return;
      }
      // Masaüstü tarayıcılar için doğrudan PNG indirme
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onToast('Kart İndirildi 🖼️', 'Paylaşılabilir hayat özeti kartı PNG olarak indirildi!', 'success');
    });

    layer.querySelector('#btn-share-life-text')?.addEventListener('click', async () => {
      const shared = await NativeIOS.shareText(`Dönerci Usta — ${s.shopName} Hayat Özeti`, shareText);
      if (shared) {
        onToast('Paylaşıldı 📤', 'Hayat özetiniz paylaşıldı!', 'success');
        return;
      }
      try {
        await navigator.clipboard.writeText(shareText);
        onToast('Panoya Kopyalandı 📋', 'Hayat özetiniz kopyalandı! WhatsApp, X veya Discord üzerinden yapıştırıp paylaşabilirsiniz.', 'success');
      } catch {
        // WKWebView içinde window.prompt yerine temiz satır içi seçilebilir metin kutusu göster
        const box = layer.querySelector('.modal-box');
        if (box && !box.querySelector('#life-summary-copy-fallback')) {
          const ta = document.createElement('textarea');
          ta.id = 'life-summary-copy-fallback';
          ta.className = 'form-input';
          ta.rows = 5;
          ta.readOnly = true;
          ta.value = shareText;
          box.appendChild(ta);
          ta.focus();
          ta.select();
        }
        onToast('Metni Seçip Kopyalayın 📋', 'Aşağıdaki kutudan özetinizi kopyalayabilirsiniz.', 'info');
      }
    });

    layer.querySelector('#btn-retire-and-restart')?.addEventListener('click', () => {
      if (engine.state.careerStats) {
        engine.state.careerStats.retired = true;
      }
      close();
      onNewGame?.();
    });
  }
}
