// ============================================================================
// OYUN BAŞI KARAKTER, AİLE VE SENARYO KURULUM EKRANI (SetupModal)
// ============================================================================

import type { GameEngine } from '../core/GameEngine.ts';
import type { Gender, FamilyStatus, DifficultyLevel, GameLengthMode } from '../types/index.ts';
import { NEIGHBORHOOD_TYPES, STARTING_SCENARIOS, FAMILY_TEMPLATES } from '../data/scenarios.ts';
import { TURKEY_PROVINCES } from '../data/turkey_map.ts';
import { SaveManager } from '../core/SaveManager.ts';
import { I18n } from '../core/i18n.ts';
import { escapeHtml } from '../core/sanitize.ts';

const RANDOM_MALE_NAMES = [
  'Ahmet Usta', 'Mehmet Usta', 'Mustafa Usta', 'Kemal Usta', 'Hasan Usta',
  'İbrahim Usta', 'Osman Usta', 'Yusuf Usta', 'Kadir Usta', 'Serkan Usta',
  'Ömer Usta', 'Hakan Usta', 'Sinan Usta', 'Murat Usta', 'Emre Usta'
];
const RANDOM_FEMALE_NAMES = [
  'Ayşe Usta', 'Fatma Usta', 'Zeynep Usta', 'Elif Usta', 'Hatice Usta',
  'Merve Usta', 'Selin Usta', 'Derya Usta', 'Gülşen Usta', 'Esra Usta'
];
const RANDOM_SHOP_PREFIXES = [
  'Meşhur Bereket', 'Öz Anadolu', 'Has Yaprak', 'Tarihi Ocakbaşı', 'Şahane Odun',
  'Altın Şiş', 'Kardeşler', 'Usta Eli', 'Gönül Sofrası', 'Efsane Hatay', 'Padişah'
];
const RANDOM_SHOP_SUFFIXES = ['Döner', 'Yaprak Döner', 'Döner & İskender', 'Döner Evi', 'Dönercisi'];

export class SetupModal {
  public static generateRandomProfile(gameLength: GameLengthMode = 'normal') {
    const gender: Gender = Math.random() < 0.72 ? 'erkek' : 'kadin';
    const namePool = gender === 'erkek' ? RANDOM_MALE_NAMES : RANDOM_FEMALE_NAMES;
    const playerName = namePool[Math.floor(Math.random() * namePool.length)];
    const prefix = RANDOM_SHOP_PREFIXES[Math.floor(Math.random() * RANDOM_SHOP_PREFIXES.length)];
    const suffix = RANDOM_SHOP_SUFFIXES[Math.floor(Math.random() * RANDOM_SHOP_SUFFIXES.length)];
    const shopName = `${prefix} ${suffix}`;
    const age = 20 + Math.floor(Math.random() * 29); // 20 - 48
    const prov = TURKEY_PROVINCES[Math.floor(Math.random() * TURKEY_PROVINCES.length)];
    const hood = NEIGHBORHOOD_TYPES[Math.floor(Math.random() * NEIGHBORHOOD_TYPES.length)];
    const famKeys = Object.keys(FAMILY_TEMPLATES) as FamilyStatus[];
    const familyStatus = famKeys[Math.floor(Math.random() * famKeys.length)];
    const scenario = STARTING_SCENARIOS[Math.floor(Math.random() * STARTING_SCENARIOS.length)];
    const diffs: DifficultyLevel[] = ['kolay', 'normal', 'zor'];
    const difficulty = diffs[Math.floor(Math.random() * diffs.length)];

    return {
      playerName,
      shopName,
      age,
      gender,
      city: prov.name,
      neighborhoodType: hood.id,
      familyStatus,
      scenarioId: scenario.id,
      difficulty,
      gameLength
    };
  }

  public static render(container: HTMLElement, engine: GameEngine, onComplete: () => void): void {
    const slots = SaveManager.getSlotsMeta().filter((s) => s.exists);

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box" style="max-width:820px;">
          <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid var(--border-color);padding-bottom:12px;flex-wrap:wrap;gap:8px;">
            <div style="display:flex;align-items:center;gap:12px;">
              <img src="./favicon-64.png" alt="Dönerci Usta" width="48" height="48" style="border-radius:50%;border:2px solid var(--accent-secondary);box-shadow:0 4px 12px rgba(245,199,107,0.3);flex-shrink:0;" />
              <div>
                <h1 style="font-size:1.55rem;font-weight:900;color:var(--accent-secondary);">DÖNERCİ USTA</h1>
                <p style="font-size:0.86rem;color:var(--text-secondary);font-weight:700;">
                  Mahalle Esnafı, Aile ve Döner İmparatorluğu Simülasyonu
                </p>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button id="btn-setup-lang" class="btn btn-outline btn-sm" style="font-weight:800;">
                ${I18n.getLang() === 'en' ? '🇹🇷 Türkçe' : '🇬🇧 English'}
              </button>
              <span class="badge badge-warning">Yeni Oyun Kurulumu</span>
            </div>
          </div>

          <!-- HIZLI BAŞLA & RASTGELE KARAKTER BARI -->
          <div class="game-card" style="background:linear-gradient(135deg, rgba(56,211,159,0.12), rgba(245,199,107,0.12));border-color:var(--emerald);padding:12px 14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
              <div>
                <div style="font-weight:900;font-size:0.95rem;color:var(--emerald);">⚡ Hızlı Başla (Rastgele Karakter & Dükkan)</div>
                <div style="font-size:0.78rem;color:var(--text-secondary);">Formla uğraşmadan rastgele bir usta, 81 ilden bir şehir ve senaryo ile anında ocağı yak!</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button id="btn-randomize-setup" class="btn btn-outline btn-sm">🎲 Rastgele Doldur</button>
                <button id="btn-quick-start" class="btn btn-success btn-sm" style="font-weight:900;">⚡ Hızlı Başla</button>
              </div>
            </div>
          </div>

          ${
            slots.length > 0
              ? `
            <div class="game-card" style="background:var(--accent-soft);border-color:var(--accent-primary);">
              <div class="card-title">💾 Kayıtlı Oyununuz Bulundu</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${slots
                  .map(
                    (s) => `
                  <button class="btn btn-primary btn-sm" data-load-slot="${s.slotId}">
                    📂 ${escapeHtml(s.label)}: ${escapeHtml(s.shopName)} (Gün ${s.day} - ${Math.round(s.cash || 0).toLocaleString('tr-TR')} ₺)
                  </button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;">
            <div class="form-group">
              <label class="form-label">Ustanın Adı Soyadı</label>
              <input id="setup-name" class="form-input" type="text" value="Ahmet Usta" maxlength="28" />
            </div>
            <div class="form-group">
              <label class="form-label">Döner Dükkanının Tabelası</label>
              <input id="setup-shop" class="form-input" type="text" value="Meşhur Bereket Döner" maxlength="32" />
            </div>
            <div class="form-group">
              <label class="form-label">Başlangıç Yaşı (18 - 55)</label>
              <input id="setup-age" class="form-input" type="number" min="18" max="55" value="32" />
            </div>
            <div class="form-group">
              <label class="form-label">Cinsiyet</label>
              <select id="setup-gender" class="form-select">
                <option value="erkek">Erkek Usta</option>
                <option value="kadin">Kadın Usta</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Başlangıç Şehri (81 İl)</label>
              <select id="setup-city" class="form-select">
                ${TURKEY_PROVINCES.map(
                  (p) =>
                    `<option value="${p.name}" ${p.id === 'istanbul' ? 'selected' : ''}>${p.plate} - ${p.name} (${p.region})</option>`
                ).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Zorluk & Enflasyon Seviyesi</label>
              <select id="setup-diff" class="form-select">
                <option value="kolay">Kolay (Düşük Enflasyon, Bol Sermaye)</option>
                <option value="normal" selected>Normal (Gerçekçi Türkiye Ekonomisi)</option>
                <option value="zor">Zor (Yüksek Enflasyon & Sert Rekabet)</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">📅 Oyun Uzunluğu (1 Yıl Kaç Gün?)</label>
              <select id="setup-game-length" class="form-select">
                <option value="hizli">⚡ Hızlı — 1 Yıl = 14 Gün (2 Hafta)</option>
                <option value="normal" selected>⚖️ Normal — 1 Yıl = 30 Gün (Önerilen)</option>
                <option value="uzun">🏛️ Uzun / Klasik — 1 Yıl = 120 Gün</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Mahalle Tipi (Müşteri Profilini ve Kirayı Belirler)</label>
            <select id="setup-hood" class="form-select">
              ${NEIGHBORHOOD_TYPES.map(
                (n) => `<option value="${n.id}">${n.name} (Kira Çarpanı: x${n.rentMultiplier})</option>`
              ).join('')}
            </select>
            <div id="hood-desc" style="font-size:0.8rem;color:var(--text-secondary);margin-top:3px;">
              ${NEIGHBORHOOD_TYPES[0].description}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Aile Durumu (Ev Giderlerini, Hikayeyi ve Gelecekte İşi Devralacak Çocukları Etkiler)</label>
            <select id="setup-family" class="form-select">
              ${Object.entries(FAMILY_TEMPLATES)
                .map(
                  ([k, v]) =>
                    `<option value="${k}" ${k === 'evli_cocuklu' ? 'selected' : ''}>${v.label} (Baz Ev Kirası: ${v.houseRentBase.toLocaleString('tr-TR')} ₺/ay)</option>`
                )
                .join('')}
            </select>
            <div id="family-desc" style="font-size:0.8rem;color:var(--text-secondary);margin-top:3px;">
              ${FAMILY_TEMPLATES.evli_cocuklu.description}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Başlangıç Hikayesi & Sermaye Senaryosu</label>
            <div class="card-grid" id="scenario-cards" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));">
              ${STARTING_SCENARIOS.map(
                (sc, idx) => `
                <div class="game-card scenario-choice ${idx === 0 ? 'selected' : ''}" data-scenario="${sc.id}" style="cursor:pointer;border-width:2px;${idx === 0 ? 'border-color:var(--accent-secondary);background:var(--accent-soft);' : ''}">
                  <div class="card-head">
                    <span class="card-title">${sc.title}</span>
                  </div>
                  <div style="font-size:0.78rem;color:var(--text-secondary);">${sc.story}</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
                    <span class="badge badge-success">💵 ${sc.startingCash.toLocaleString('tr-TR')} ₺</span>
                    ${
                      sc.startingDebt > 0
                        ? `<span class="badge badge-danger">🏦 Borç: ${sc.startingDebt.toLocaleString('tr-TR')} ₺</span>`
                        : `<span class="badge badge-info">Borçsuz</span>`
                    }
                    <span class="badge badge-warning">⭐ İtibar: ${sc.startingReputation}</span>
                  </div>
                </div>
              `
              ).join('')}
            </div>
          </div>

          <button id="btn-start-game" class="btn btn-primary btn-block" style="padding:13px;font-size:1.05rem;">
            🔥 Ocağın Ateşini Yak ve Dükkanı Aç!
          </button>
        </div>
      </div>
    `;

    let chosenScenarioId = STARTING_SCENARIOS[0].id;

    // Mahalle açıklaması güncelleme
    const hoodSelect = container.querySelector('#setup-hood') as HTMLSelectElement;
    const hoodDesc = container.querySelector('#hood-desc') as HTMLElement;
    hoodSelect?.addEventListener('change', () => {
      const found = NEIGHBORHOOD_TYPES.find((n) => n.id === hoodSelect.value);
      if (found && hoodDesc) {
        hoodDesc.textContent = I18n.t(found.description);
      }
    });

    // Aile açıklaması güncelleme
    const famSelect = container.querySelector('#setup-family') as HTMLSelectElement;
    const famDesc = container.querySelector('#family-desc') as HTMLElement;
    famSelect?.addEventListener('change', () => {
      const found = FAMILY_TEMPLATES[famSelect.value as FamilyStatus];
      if (found && famDesc) {
        famDesc.textContent = I18n.t(found.description);
      }
    });

    // Dil değiştirme butonu
    container.querySelector('#btn-setup-lang')?.addEventListener('click', () => {
      I18n.toggleLang();
      this.render(container, engine, onComplete);
    });

    I18n.translateDOM(container);

    // Senaryo kartı seçimi
    container.querySelectorAll('.scenario-choice').forEach((card) => {
      card.addEventListener('click', () => {
        container.querySelectorAll('.scenario-choice').forEach((c) => {
          (c as HTMLElement).style.borderColor = 'var(--border-color)';
          (c as HTMLElement).style.background = 'var(--bg-card)';
        });
        const el = card as HTMLElement;
        el.style.borderColor = 'var(--accent-secondary)';
        el.style.background = 'var(--accent-soft)';
        chosenScenarioId = el.getAttribute('data-scenario') || STARTING_SCENARIOS[0].id;
      });
    });

    // Kayıtlı slot yükleme
    container.querySelectorAll('[data-load-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = (btn as HTMLElement).getAttribute('data-load-slot');
        if (!slotId) return;
        const loaded = SaveManager.loadSlot(slotId);
        if (loaded) {
          engine.state = loaded;
          engine.recalculateShopStats();
          engine.startLoop();
          onComplete();
        }
      });
    });

    // Rastgele Doldur butonu
    container.querySelector('#btn-randomize-setup')?.addEventListener('click', () => {
      const lengthSel = container.querySelector('#setup-game-length') as HTMLSelectElement;
      const gl = ((lengthSel?.value || 'normal') as GameLengthMode);
      const prof = this.generateRandomProfile(gl);
      (container.querySelector('#setup-name') as HTMLInputElement).value = prof.playerName;
      (container.querySelector('#setup-shop') as HTMLInputElement).value = prof.shopName;
      (container.querySelector('#setup-age') as HTMLInputElement).value = String(prof.age);
      (container.querySelector('#setup-gender') as HTMLSelectElement).value = prof.gender;
      (container.querySelector('#setup-city') as HTMLSelectElement).value = prof.city;
      (container.querySelector('#setup-diff') as HTMLSelectElement).value = prof.difficulty;
      if (hoodSelect) {
        hoodSelect.value = prof.neighborhoodType;
        hoodSelect.dispatchEvent(new Event('change'));
      }
      if (famSelect) {
        famSelect.value = prof.familyStatus;
        famSelect.dispatchEvent(new Event('change'));
      }
      chosenScenarioId = prof.scenarioId;
      container.querySelectorAll('.scenario-choice').forEach((c) => {
        const el = c as HTMLElement;
        const isChosen = el.getAttribute('data-scenario') === chosenScenarioId;
        el.style.borderColor = isChosen ? 'var(--accent-secondary)' : 'var(--border-color)';
        el.style.background = isChosen ? 'var(--accent-soft)' : 'var(--bg-card)';
      });
    });

    // Hızlı Başla (Rastgele Karakterle Anında Oyuna Gir)
    container.querySelector('#btn-quick-start')?.addEventListener('click', () => {
      const lengthSel = container.querySelector('#setup-game-length') as HTMLSelectElement;
      const gl = ((lengthSel?.value || 'normal') as GameLengthMode);
      const prof = this.generateRandomProfile(gl);
      engine.startNewGame(prof);
      onComplete();
    });

    // Oyunu Başlat
    const startBtn = container.querySelector('#btn-start-game');
    startBtn?.addEventListener('click', () => {
      const playerName = (container.querySelector('#setup-name') as HTMLInputElement)?.value || 'Ahmet Usta';
      const shopName = (container.querySelector('#setup-shop') as HTMLInputElement)?.value || 'Meşhur Dönerci';
      const age = Math.max(18, Math.min(55, Number((container.querySelector('#setup-age') as HTMLInputElement)?.value) || 32));
      const gender = ((container.querySelector('#setup-gender') as HTMLSelectElement)?.value || 'erkek') as Gender;
      const city = (container.querySelector('#setup-city') as HTMLSelectElement)?.value || 'İstanbul';
      const difficulty = ((container.querySelector('#setup-diff') as HTMLSelectElement)?.value || 'normal') as DifficultyLevel;
      const gameLength = ((container.querySelector('#setup-game-length') as HTMLSelectElement)?.value || 'normal') as GameLengthMode;
      const neighborhoodType = hoodSelect?.value || NEIGHBORHOOD_TYPES[0].id;
      const familyStatus = (famSelect?.value || 'evli_cocuklu') as FamilyStatus;

      engine.startNewGame({
        playerName,
        shopName,
        age,
        gender,
        city,
        neighborhoodType,
        familyStatus,
        scenarioId: chosenScenarioId,
        difficulty,
        gameLength
      });
      onComplete();
    });
  }
}
