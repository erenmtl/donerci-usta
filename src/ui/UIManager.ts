// ============================================================================
// ANA ARAYÜZ YÖNETİCİSİ (UIManager) - Sosyal Çevre Menüsü, Organik Olaylar & Scroll Koruma
// ============================================================================

import type { GameEngine } from '../core/GameEngine.ts';
import type { DailyLedgerEntry } from '../types/index.ts';
import { bus } from '../core/EventBus.ts';
import { SaveManager } from '../core/SaveManager.ts';
import { SetupModal } from './SetupModal.ts';
import { LifeSummaryModal } from './LifeSummaryModal.ts';
import { FeedbackModal } from './FeedbackModal.ts';
import { ChartRenderer } from '../render/ChartRenderer.ts';
import { FURNITURE_CATALOG, WALL_STYLES, FLOOR_STYLES, SHOP_UPGRADES } from '../data/furniture.ts';
import { INGREDIENTS, SUPPLIER_TIERS } from '../data/ingredients.ts';
import { RECIPES } from '../data/recipes.ts';
import { STREET_NPCS } from '../data/npcs.ts';
import { ACHIEVEMENTS, INVESTMENT_CATALOG, LOAN_PACKAGES } from '../data/achievements.ts';
import { SPECIAL_CALENDAR_DAYS, type GameEventDef } from '../data/events.ts';
import { NEIGHBORHOOD_TYPES } from '../data/scenarios.ts';
import { TURKEY_PROVINCES, getDistrictsForProvince } from '../data/turkey_map.ts';
import { ReputationSystem } from '../core/ReputationSystem.ts';
import { QuestSystem } from '../core/QuestSystem.ts';
import { BranchSystem } from '../core/BranchSystem.ts';
import { ManagementSystem } from '../core/ManagementSystem.ts';
import { MapRenderer } from '../render/MapRenderer.ts';
import { I18n } from '../core/i18n.ts';
import { escapeHtml } from '../core/sanitize.ts';
import { NativeIOS } from '../core/NativeIOS.ts';
import { QUEST_CATALOG } from '../data/quests.ts';
import { HqTab } from './tabs/HqTab.ts';
import { QuestsTab } from './tabs/QuestsTab.ts';
import { LedgerTab } from './tabs/LedgerTab.ts';
import { SettingsTab } from './tabs/SettingsTab.ts';
import { MapTab } from './tabs/MapTab.ts';
import { ShopTab } from './tabs/ShopTab.ts';
import { StreetTab } from './tabs/StreetTab.ts';
import { MenuTab } from './tabs/MenuTab.ts';
import { InventoryTab } from './tabs/InventoryTab.ts';
import { StaffTab } from './tabs/StaffTab.ts';
import { FamilyTab } from './tabs/FamilyTab.ts';
import { FinanceTab } from './tabs/FinanceTab.ts';

export type TabId = 'dukkan' | 'genel_merkez' | 'harita' | 'gorevler' | 'sokak' | 'menu' | 'depo' | 'personel' | 'aile' | 'yatirim' | 'defter' | 'ayarlar';

interface NavTabItem {
  id: TabId;
  icon: string;
  label: string;
  shortLabel: string;
  badge?: string | number;
}

export class UIManager {
  private root: HTMLElement;
  public engine: GameEngine;
  public activeTab: TabId = 'dukkan';
  public shopSubTab: 'operasyon' | 'dekorasyon' | 'genisletme' = 'operasyon';
  public financeSubTab: 'yatirim' | 'ortaklik' | 'veresiye' | 'banka' = 'yatirim';
  public menuCategoryFilter: 'tumu' | 'ogrenci_favorisi' | 'sanayi_esnaf' | 'aile_klasik' | 'turist_gurme' = 'tumu';
  public selectedStreetNpcId: string = STREET_NPCS[0].id;
  private tickCounter = 0;

  constructor(root: HTMLElement, engine: GameEngine) {
    this.root = root;
    this.engine = engine;

    this.subscribeEvents();
    this.boot();
  }

  private subscribeEvents(): void {
    bus.on('time:tick', () => {
      this.tickCounter += 1;
      this.updateTopBarLive();
      this.updateBoundDataElements();
      if (this.activeTab === 'dukkan' && this.shopSubTab === 'operasyon' && this.tickCounter % 6 === 0) {
        this.updateLiveDashboardCharts();
      }
    });
    bus.on('state:stats_updated', () => {
      this.updateTopBarLive();
      this.updateBoundDataElements();
    });
    bus.on('ui:rerender_tab', () => {
      this.updateTopBarLive();
      this.updateNavHighlight();
      this.renderActiveTab(true);
    });
    bus.on('state:updated', () => {
      this.updateTopBarLive();
      this.updateNavHighlight();
      this.renderActiveTab(true); // Scroll pozisyonunu koruyarak güncelle!
    });
    bus.on('toast:show', (payload) => this.showToast(payload.title, payload.text, payload.type));
    bus.on('event:triggered', (ev: GameEventDef) => this.showRandomEventModal(ev));
    bus.on('day:finished', (entry: DailyLedgerEntry) => this.showEndOfDayModal(entry));
  }

  public boot(): void {
    document.documentElement.setAttribute('data-theme', this.engine.state.theme || 'dark');

    if (!this.engine.state.initialized) {
      SetupModal.render(this.root, this.engine, () => {
        this.renderMainShell();
      });
    } else {
      this.engine.startLoop();
      this.renderMainShell();
    }
  }

  public formatClock(minuteOfDay: number): string {
    const totalMin = Math.floor(minuteOfDay);
    const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
    const mm = String(totalMin % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  private getPhaseLabel(phase: string): string {
    const map: Record<string, string> = {
      sabah_hazirlik: 'Sabah Hazırlık',
      acilis: 'Açılış Servisi',
      ogle_yogunlugu: 'Öğle Yoğunluğu',
      aksam_servisi: 'Akşam Servisi',
      kapanis: 'Kapanış & Hesap'
    };
    return map[phase] || phase;
  }

  // ==========================================================================
  // ANA İSKELET (ÜST BAR, YATAY PİLL MENÜ, İÇERİK ALANI)
  // ==========================================================================

  public renderMainShell(): void {
    const st = this.engine.state;
    document.documentElement.setAttribute('data-theme', st.theme);
    document.documentElement.setAttribute('data-phase', st.time.phase);
    const repHud = ReputationSystem.getHudReputationInfo(st, this.activeTab);

    this.root.innerHTML = `
      <header class="top-bar">
        <div class="brand-cluster">
          <img src="./favicon-64.png" alt="Dönerci Usta" width="34" height="34" style="border-radius:50%;border:1.5px solid var(--accent-secondary);flex-shrink:0;" />
          <div>
            <span class="brand-live-tag">CANLI • TÜRKİYE BAYİLEŞME & ESNAF SİMÜLASYONU</span>
            <div class="brand-logo" id="top-shop-title">${escapeHtml(st.shop.name)}</div>
          </div>
          ${
            (st.branches?.length || 1) > 1
              ? `
            <select id="top-branch-switcher" class="form-select" style="padding:4px 10px;font-size:0.78rem;border-radius:999px;background:var(--bg-card);border-color:var(--accent-secondary);">
              ${st.branches
                .map(
                  (b) =>
                    `<option value="${escapeHtml(b.id)}" ${b.id === st.activeBranchId ? 'selected' : ''}>🏪 ${escapeHtml(b.provinceName)} • ${escapeHtml(b.districtName)} (${b.neighborhoodReputation}★)</option>`
                )
                .join('')}
            </select>
          `
              : `<span class="brand-sub" id="top-player-tag">${escapeHtml(st.player.name)} (${st.player.age}) • ${escapeHtml(st.player.city)}</span>`
          }
        </div>

        <div class="stats-cluster">
          <div class="stat-pill money" title="Kasadaki Nakit Para">
            <span class="stat-label">KASA</span>
            <span class="stat-val" id="top-cash">${Math.round(st.finance.cash).toLocaleString('tr-TR')} ₺</span>
          </div>
          <div class="stat-pill" style="border-color:rgba(245,199,107,0.4);" title="${repHud.secondarySummary}">
            <span class="stat-label" id="top-rep-label" style="color:var(--accent-secondary);">${repHud.contextLabel}</span>
            <span class="stat-val" id="top-rep">${repHud.primaryValue}</span>
          </div>
          <div class="stat-pill" title="Aktif Şube Sayısı / Görevlerle Açılan Maksimum Şube Hakkı">
            <span class="stat-label">ŞUBE</span>
            <span class="stat-val" id="top-branches" style="color:var(--sky);">${st.branches?.length || 1}/${st.quests?.maxAllowedBranches === 99 ? '∞' : st.quests?.maxAllowedBranches || 1}</span>
          </div>
          <div class="stat-pill inflation" title="Güncel Enflasyon Endeksi">
            <span class="stat-label">ENFLASYON</span>
            <span class="stat-val" id="top-inflation">x${st.finance.inflationIndex.toFixed(2)}</span>
          </div>
          <div class="stat-pill" title="Aktif Şube Hijyen Puanı">
            <span class="stat-label">HİJYEN</span>
            <span class="stat-val" id="top-hyg">%${Math.round(st.shop.hygiene)}</span>
          </div>
          <div class="stat-pill" title="Usta Enerjisi">
            <span class="stat-label">ENERJİ</span>
            <span class="stat-val" id="top-energy">%${Math.round(st.player.energy)}</span>
          </div>
        </div>

        <div class="time-cluster">
          <div class="clock-box">
            <span class="clock-date" id="top-date">📅 Gün ${st.time.day} • ${st.time.season} (Yıl ${st.time.year})</span>
            <span class="clock-time" id="top-clock"><span class="clock-hm">${this.formatClock(st.time.minuteOfDay)}</span><span class="clock-phase"> • ${this.getPhaseLabel(st.time.phase)}</span></span>
          </div>
          <div class="speed-controls">
            <button class="speed-btn ${st.time.speed === 0 ? 'active' : ''}" data-speed="0" title="Duraklat">⏸</button>
            <button class="speed-btn ${st.time.speed === 1 ? 'active' : ''}" data-speed="1">1x</button>
            <button class="speed-btn ${st.time.speed === 2 ? 'active' : ''}" data-speed="2">2x</button>
            <button class="speed-btn ${st.time.speed === 4 ? 'active' : ''}" data-speed="4">4x</button>
          </div>
          <button class="speed-btn desktop-util-btn" id="btn-life-summary" title="Paylaşılabilir Hayat Özeti Kartı">📜</button>
          <button class="speed-btn desktop-util-btn" id="btn-feedback" title="Geri Bildirim Gönder">💬</button>
          <button class="speed-btn desktop-util-btn" id="btn-lang-toggle" title="Dil Değiştir / Switch Language" style="font-weight:800;padding:0 10px;">${I18n.getLang() === 'en' ? '🇬🇧 EN' : '🇹🇷 TR'}</button>
          <button class="speed-btn desktop-util-btn" id="btn-theme-toggle" title="Tema Değiştir">${st.theme === 'dark' ? '☀️' : '🌙'}</button>
        </div>
      </header>

      <div class="main-workspace">
        <nav class="side-nav" id="side-nav">
          ${this.renderNavButtons()}
        </nav>

        <main class="content-area" id="main-content"></main>

        <nav class="mobile-dock" id="mobile-dock">
          ${this.renderMobileDock()}
        </nav>
      </div>

      <div class="toast-container" id="toast-container"></div>
      <div id="chart-tooltip" class="chart-floating-tooltip"></div>
      <div id="modal-layer"></div>
    `;

    this.bindShellEvents();
    this.initChartTooltipDelegation();
    this.renderActiveTab(false);
    I18n.translateDOM(this.root);
  }

  private initChartTooltipDelegation(): void {
    const tipEl = this.root.querySelector('#chart-tooltip') as HTMLElement;
    if (!tipEl) return;

    const positionTooltipAtCoords = (clientX: number, clientY: number) => {
      const pad = 12;
      const rect = tipEl.getBoundingClientRect();
      let left = clientX + 16;
      let top = clientY - 14;

      if (left + rect.width + pad > window.innerWidth) {
        left = Math.max(pad, clientX - rect.width - 14);
      }
      if (top + rect.height + pad > window.innerHeight) {
        top = Math.max(pad, window.innerHeight - rect.height - pad);
      }
      if (top < pad) top = pad;

      tipEl.style.left = `${left}px`;
      tipEl.style.top = `${top}px`;
    };

    const showTooltipForTarget = (target: HTMLElement, clientX: number, clientY: number) => {
      const title = I18n.translateString(target.getAttribute('data-chart-tip-title') || '');
      const linesRaw = I18n.translateString(target.getAttribute('data-chart-tip-lines') || '');
      const color = target.getAttribute('data-chart-tip-color') || '#f5c76b';
      const lines = linesRaw.split('|').filter(Boolean);

      tipEl.style.borderLeftColor = color;
      tipEl.style.borderColor = color;
      tipEl.innerHTML = `
        <div class="chart-tip-title" style="color:${color};">${title}</div>
        <div class="chart-tip-body">
          ${lines.map((l) => `<div>${l}</div>`).join('')}
        </div>
      `;
      tipEl.classList.add('visible');
      positionTooltipAtCoords(clientX, clientY);
    };

    this.root.addEventListener('mouseover', (e) => {
      const target = (e.target as HTMLElement)?.closest?.('[data-chart-tip-title]') as HTMLElement;
      if (!target) return;
      showTooltipForTarget(target, e.clientX, e.clientY);
    });

    this.root.addEventListener('mousemove', (e) => {
      if (!tipEl.classList.contains('visible')) return;
      const target = (e.target as HTMLElement)?.closest?.('[data-chart-tip-title]');
      if (!target) {
        tipEl.classList.remove('visible');
        return;
      }
      positionTooltipAtCoords(e.clientX, e.clientY);
    });

    // Mobil Dokunmatik (Touch) Desteği: Grafik noktasına dokununca detayı açar
    this.root.addEventListener(
      'touchstart',
      (e) => {
        const target = (e.target as HTMLElement)?.closest?.('[data-chart-tip-title]') as HTMLElement;
        if (!target) {
          tipEl.classList.remove('visible');
          return;
        }
        const touch = e.touches[0];
        if (touch) {
          showTooltipForTarget(target, touch.clientX, Math.max(40, touch.clientY - 70));
        }
      },
      { passive: true }
    );

    this.root.addEventListener('mouseout', (e) => {
      const related = e.relatedTarget as HTMLElement;
      if (related && !related.closest?.('[data-chart-tip-title]')) {
        tipEl.classList.remove('visible');
      }
    });

    this.root.addEventListener('mouseleave', () => {
      tipEl.classList.remove('visible');
    });
  }

  private getNavTabs(): NavTabItem[] {
    const st = this.engine.state;
    const lowStockCount = Object.values(st.inventory).filter((i) => i.amount < 30).length;
    const completedQuestsCount = st.quests?.completedQuestIds?.length || 0;
    const totalQuestsCount = QUEST_CATALOG.length;
    const hqAlertCount =
      (st.chainManagement?.pendingDecisions?.length || 0) +
      ManagementSystem.getTroubledBranchAlerts(st).length;

    return [
      { id: 'dukkan', icon: '📊', label: 'Dükkan & Operasyon', shortLabel: 'Dükkan' },
      {
        id: 'genel_merkez',
        icon: '🏢',
        label: 'Genel Merkez',
        shortLabel: 'Merkez',
        badge: hqAlertCount > 0 ? `${hqAlertCount} !` : st.chainManagement?.tier?.toUpperCase() || 'USTA'
      },
      { id: 'harita', icon: '🗺️', label: 'Harita & Şubeler', shortLabel: 'Harita', badge: `${st.branches?.length || 1} Şube` },
      {
        id: 'gorevler',
        icon: '🎯',
        label: 'Görevler & Yetki',
        shortLabel: 'Görevler',
        badge: completedQuestsCount >= totalQuestsCount ? '✓' : `${completedQuestsCount}/${totalQuestsCount}`
      },
      {
        id: 'sokak',
        icon: (st.branches?.length || 1) >= 3 ? '🏛️' : '🤝',
        label: (st.branches?.length || 1) >= 3 ? 'Üst Konsey' : 'Esnaf & Mahalle',
        shortLabel: (st.branches?.length || 1) >= 3 ? 'Konsey' : 'Esnaf'
      },
      { id: 'menu', icon: '🌯', label: 'Menü & Sosyal Çevre', shortLabel: 'Menü' },
      { id: 'depo', icon: '📦', label: 'Depo & Tedarik', shortLabel: 'Depo', badge: lowStockCount > 0 ? lowStockCount : undefined },
      { id: 'personel', icon: '👨‍🍳', label: 'Personel & Paket', shortLabel: 'Personel', badge: st.staff.length || undefined },
      { id: 'aile', icon: '🏠', label: 'Aile & Miras', shortLabel: 'Aile' },
      { id: 'yatirim', icon: '💼', label: 'Yatırım & Banka', shortLabel: 'Finans' },
      { id: 'defter', icon: '📈', label: 'Defter & Analiz', shortLabel: 'Defter' },
      { id: 'ayarlar', icon: '⚙️', label: 'Kayıt & Ayarlar', shortLabel: 'Ayarlar' }
    ];
  }

  private renderNavButtons(): string {
    return this.getNavTabs()
      .map(
        (t) => `
      <button class="nav-btn ${this.activeTab === t.id ? 'active' : ''}" data-tab="${t.id}">
        <span class="nav-btn-left">
          <span class="nav-icon">${t.icon}</span>
          <span>${t.label}</span>
        </span>
        ${t.badge !== undefined ? `<span class="nav-badge">${t.badge}</span>` : ''}
      </button>
    `
      )
      .join('');
  }

  private renderMobileDock(): string {
    const st = this.engine.state;
    const lowStockCount = Object.values(st.inventory).filter((i) => i.amount < 30).length;
    const hqAlertCount =
      (st.chainManagement?.pendingDecisions?.length || 0) +
      ManagementSystem.getTroubledBranchAlerts(st).length;

    const primaryIds: TabId[] = ['dukkan', 'menu', 'depo', 'harita'];
    const isOtherActive = !primaryIds.includes(this.activeTab);
    const allTabs = this.getNavTabs();
    const activeOther = isOtherActive ? allTabs.find((t) => t.id === this.activeTab) : null;

    const dockItems = [
      { id: 'dukkan' as TabId, icon: '📊', label: 'Dükkan', badge: undefined as string | number | undefined },
      { id: 'menu' as TabId, icon: '🌯', label: 'Menü', badge: undefined as string | number | undefined },
      { id: 'depo' as TabId, icon: '📦', label: 'Depo', badge: lowStockCount > 0 ? lowStockCount : undefined },
      { id: 'harita' as TabId, icon: '🗺️', label: 'Harita', badge: st.branches.length > 1 ? st.branches.length : undefined }
    ];

    return `
      ${dockItems
        .map(
          (item) => `
        <button class="mobile-dock-btn ${this.activeTab === item.id ? 'active' : ''}" data-tab="${item.id}">
          <span class="mobile-dock-icon">${item.icon}</span>
          <span class="mobile-dock-label">${item.label}</span>
          ${item.badge !== undefined ? `<span class="mobile-dock-badge">${item.badge}</span>` : ''}
        </button>
      `
        )
        .join('')}
      <button class="mobile-dock-btn ${isOtherActive ? 'active' : ''}" id="btn-mobile-drawer">
        <span class="mobile-dock-icon">${activeOther ? activeOther.icon : '☰'}</span>
        <span class="mobile-dock-label">${activeOther ? activeOther.shortLabel : 'Tümü'}</span>
        ${hqAlertCount > 0 ? `<span class="mobile-dock-badge">${hqAlertCount}!</span>` : ''}
      </button>
    `;
  }

  private openMobileNavDrawer(): void {
    const layer = this.root.querySelector('#modal-layer') as HTMLElement;
    if (!layer) return;
    const st = this.engine.state;
    const tabs = this.getNavTabs();

    layer.innerHTML = `
      <div class="modal-backdrop mobile-sheet-backdrop" id="mobile-drawer-backdrop">
        <div class="modal-box mobile-sheet-box">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div>
              <div style="font-weight:900;font-size:1.05rem;color:var(--accent-secondary);">☰ Tüm Menüler</div>
              <div style="font-size:0.75rem;color:var(--text-secondary);">📅 Gün ${st.time.day} • ${st.time.season} (Yıl ${st.time.year})</div>
            </div>
            <button class="btn btn-sm" id="btn-close-mobile-drawer">✖ Kapat</button>
          </div>

          <div class="mobile-drawer-grid">
            ${tabs
              .map(
                (t) => `
              <button class="mobile-drawer-tile ${this.activeTab === t.id ? 'active' : ''}" data-drawer-tab="${t.id}">
                <span class="mobile-drawer-icon">${t.icon}</span>
                <span class="mobile-drawer-name">${t.shortLabel}</span>
                ${t.badge !== undefined ? `<span class="mobile-drawer-badge">${t.badge}</span>` : ''}
              </button>
            `
              )
              .join('')}
          </div>

          <div class="mobile-drawer-utils">
            <button class="btn btn-outline btn-sm" id="mob-util-summary">📜 Hayat Özeti</button>
            <button class="btn btn-outline btn-sm" id="mob-util-feedback">💬 Geri Bildirim</button>
            <button class="btn btn-outline btn-sm" id="mob-util-lang">${I18n.getLang() === 'en' ? '🇹🇷 Türkçe' : '🇬🇧 English'}</button>
            <button class="btn btn-outline btn-sm" id="mob-util-theme">${st.theme === 'dark' ? '☀️ Açık Tema' : '🌙 Koyu Tema'}</button>
          </div>
        </div>
      </div>
    `;

    I18n.translateDOM(layer);

    const close = () => {
      layer.innerHTML = '';
    };
    layer.querySelector('#btn-close-mobile-drawer')?.addEventListener('click', close);
    layer.querySelector('#mobile-drawer-backdrop')?.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).id === 'mobile-drawer-backdrop') close();
    });

    layer.querySelectorAll('[data-drawer-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = (btn as HTMLElement).getAttribute('data-drawer-tab') as TabId;
        close();
        if (tab && tab !== this.activeTab) {
          this.activeTab = tab;
          this.updateTopBarLive();
          this.updateNavHighlight();
          this.renderActiveTab(false);
        }
      });
    });

    layer.querySelector('#mob-util-summary')?.addEventListener('click', () => {
      close();
      this.openLifeSummaryModal();
    });
    layer.querySelector('#mob-util-feedback')?.addEventListener('click', () => {
      close();
      this.openFeedbackModal();
    });
    layer.querySelector('#mob-util-lang')?.addEventListener('click', () => {
      close();
      I18n.toggleLang();
      this.renderMainShell();
    });
    layer.querySelector('#mob-util-theme')?.addEventListener('click', () => {
      this.engine.state.theme = this.engine.state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', this.engine.state.theme);
      NativeIOS.syncStatusBarTheme(this.engine.state.theme);
      NativeIOS.hapticTap('light');
      SaveManager.saveAuto(this.engine.state);
      close();
      this.renderMainShell();
    });
  }

  private bindShellEvents(): void {
    this.root.querySelectorAll('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const spd = Number((btn as HTMLElement).getAttribute('data-speed')) as 0 | 1 | 2 | 4;
        NativeIOS.hapticTap('light');
        this.engine.setSpeed(spd);
        this.root.querySelectorAll('[data-speed]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    const langBtn = this.root.querySelector('#btn-lang-toggle');
    langBtn?.addEventListener('click', () => {
      const newLang = I18n.toggleLang();
      this.renderMainShell();
      this.showToast(
        newLang === 'en' ? '🇬🇧 Language Switched to English' : '🇹🇷 Dil Türkçe Olarak Değiştirildi',
        newLang === 'en' ? 'Global English localization is now active.' : 'Türkçe dil desteği aktif edildi.',
        'info'
      );
    });

    this.root.querySelector('#btn-life-summary')?.addEventListener('click', () => {
      this.openLifeSummaryModal();
    });

    this.root.querySelector('#btn-feedback')?.addEventListener('click', () => {
      this.openFeedbackModal();
    });

    const themeBtn = this.root.querySelector('#btn-theme-toggle');
    themeBtn?.addEventListener('click', () => {
      this.engine.state.theme = this.engine.state.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', this.engine.state.theme);
      NativeIOS.syncStatusBarTheme(this.engine.state.theme);
      NativeIOS.hapticTap('light');
      themeBtn.textContent = this.engine.state.theme === 'dark' ? '☀️' : '🌙';
      SaveManager.saveAuto(this.engine.state);
    });

    const branchSwitcher = this.root.querySelector('#top-branch-switcher') as HTMLSelectElement;
    branchSwitcher?.addEventListener('change', () => {
      BranchSystem.switchActiveBranch(this.engine.state, branchSwitcher.value);
      this.renderMainShell();
    });

    const handleTabClick = (e: Event) => {
      const target = (e.target as HTMLElement)?.closest?.('[data-tab]') as HTMLElement | null;
      if (target) {
        const tab = target.getAttribute('data-tab') as TabId;
        if (tab && tab !== this.activeTab) {
          NativeIOS.hapticTap('light');
          this.activeTab = tab;
          this.updateTopBarLive();
          this.updateNavHighlight();
          this.renderActiveTab(false);
        }
        return;
      }
      if ((e.target as HTMLElement)?.closest?.('#btn-mobile-drawer')) {
        NativeIOS.hapticTap('light');
        this.openMobileNavDrawer();
      }
    };

    this.root.querySelector('#side-nav')?.addEventListener('click', handleTabClick);
    this.root.querySelector('#mobile-dock')?.addEventListener('click', handleTabClick);
  }

  public updateNavHighlight(): void {
    const nav = this.root.querySelector('#side-nav') as HTMLElement;
    if (nav) {
      nav.innerHTML = this.renderNavButtons();
      I18n.translateDOM(nav);
    }
    const dock = this.root.querySelector('#mobile-dock') as HTMLElement;
    if (dock) {
      dock.innerHTML = this.renderMobileDock();
      I18n.translateDOM(dock);
    }
  }

  public updateTopBarLive(): void {
    // Arka plan sekmesindeyken gereksiz DOM manipülasyonunu atla (Mobil pil tasarrufu)
    if (document.hidden) return;
    const st = this.engine.state;
    if (document.documentElement.getAttribute('data-phase') !== st.time.phase) {
      document.documentElement.setAttribute('data-phase', st.time.phase);
    }
    const setTxt = (id: string, val: string) => {
      const el = this.root.querySelector(id);
      if (el) el.textContent = I18n.translateString(val);
    };

    const repHud = ReputationSystem.getHudReputationInfo(st, this.activeTab);
    setTxt('#top-shop-title', `${st.shop.name}`);
    setTxt('#top-cash', `${Math.round(st.finance.cash).toLocaleString('tr-TR')} ₺`);
    setTxt('#top-inflation', `x${st.finance.inflationIndex.toFixed(2)}`);
    setTxt('#top-rep-label', repHud.contextLabel);
    setTxt('#top-rep', repHud.primaryValue);
    setTxt('#top-branches', `${st.branches?.length || 1}/${st.quests?.maxAllowedBranches === 99 ? '∞' : st.quests?.maxAllowedBranches || 1}`);
    setTxt('#top-hyg', `%${Math.round(st.shop.hygiene)}`);
    setTxt('#top-energy', `%${Math.round(st.player.energy)}`);
    setTxt('#top-clock .clock-hm', this.formatClock(st.time.minuteOfDay));
    setTxt('#top-clock .clock-phase', ` • ${this.getPhaseLabel(st.time.phase)}`);
    setTxt('#top-date', `📅 Gün ${st.time.day} • ${st.time.season} (Yıl ${st.time.year})`);

    this.root.querySelectorAll('[data-speed]').forEach((b) => {
      const spd = Number((b as HTMLElement).getAttribute('data-speed'));
      b.classList.toggle('active', spd === st.time.speed);
    });

    if (this.activeTab === 'dukkan') {
      setTxt('#live-today-rev', `${Math.round(st.finance.todayStats.revenue).toLocaleString('tr-TR')} ₺`);
      setTxt('#live-today-profit', `${Math.round(st.finance.todayStats.revenue - st.finance.todayStats.ingredientCost).toLocaleString('tr-TR')} ₺`);
      setTxt('#live-today-cust', `${st.finance.todayStats.customersServed} Servis (${st.finance.todayStats.customersLost} Kaçan)`);
      setTxt('#live-doner-kg', `${st.shop.donerRollKg.toFixed(1)} / ${st.shop.donerMaxKg} kg`);
    }
  }

  /**
   * Seçici DOM Güncellemesi (Micro-Update):
   * Oyun akarken tüm sekmenin innerHTML'ini sıfırlayıp açık <select> veya 81 il haritasını bozmak yerine
   * yalnızca data-bind niteliğine sahip sayısal/metinsel hücreleri yerinde günceller.
   */
  public updateBoundDataElements(): void {
    if (document.hidden) return;
    const st = this.engine.state;
    const content = this.root.querySelector('#main-content');
    if (!content) return;

    content.querySelectorAll('[data-bind]').forEach((el) => {
      const key = el.getAttribute('data-bind') || '';
      let rawVal: string | null = null;

      if (key === 'today-rev') {
        rawVal = `${Math.round(st.finance.todayStats.revenue).toLocaleString('tr-TR')} ₺`;
      } else if (key === 'today-profit') {
        rawVal = `${Math.round(st.finance.todayStats.revenue - st.finance.todayStats.ingredientCost).toLocaleString('tr-TR')} ₺`;
      } else if (key === 'today-cust') {
        rawVal = `${st.finance.todayStats.customersServed} Servis (${st.finance.todayStats.customersLost} Kaçan)`;
      } else if (key === 'doner-kg') {
        rawVal = `${st.shop.donerRollKg.toFixed(1)} / ${st.shop.donerMaxKg} kg`;
      } else if (key === 'shop-decor-hyg') {
        rawVal = `${st.shop.decorScore} Dekor • %${Math.round(st.shop.hygiene)} Hijyen`;
      } else if (key === 'chain-net-profit') {
        const totalProfit = st.branches.reduce((s, b) => s + (b.todayNetProfit || 0), 0);
        rawVal = `Net Zincir Kârı: ${Math.round(totalProfit).toLocaleString('tr-TR')} ₺/gün`;
      } else if (key === 'chain-rev-badge') {
        const totalRev = st.branches.reduce((s, b) => s + (b.todayRevenue || 0), 0);
        rawVal = `Zincir Günlük Ciro: +${Math.round(totalRev).toLocaleString('tr-TR')} ₺`;
      } else if (key === 'local-rep-kpi') {
        rawVal = `${Math.round(st.reputation.neighborhoodReputation)} / 100`;
      } else if (key === 'city-rep-kpi') {
        const pId = st.mapView?.selectedProvinceId || 'istanbul';
        rawVal = `${Math.round(st.reputation.cityReputations[pId] || st.reputation.neighborhoodReputation)} / 100`;
      } else if (key === 'country-rep-kpi') {
        rawVal = `${Math.round(st.reputation.countryReputation)} / 100`;
      } else if (key.includes(':')) {
        const [prefix, branchId] = key.split(':');
        const b = st.branches.find((br) => br.id === branchId);
        if (b) {
          if (prefix === 'branch-cust') rawVal = `${b.todayCustomers}`;
          else if (prefix === 'branch-cust-label') rawVal = `${b.todayCustomers} Müşteri`;
          else if (prefix === 'branch-rev') rawVal = `${Math.round(b.todayRevenue).toLocaleString('tr-TR')} ₺`;
          else if (prefix === 'branch-rev-plus') rawVal = `+${Math.round(b.todayRevenue).toLocaleString('tr-TR')} ₺`;
          else if (prefix === 'branch-ing-minus') rawVal = `-${Math.round(b.todayIngredientCost).toLocaleString('tr-TR')} ₺`;
          else if (prefix === 'branch-profit') {
            rawVal = `${b.todayNetProfit >= 0 ? '+' : ''}${Math.round(b.todayNetProfit).toLocaleString('tr-TR')} ₺`;
          } else if (prefix === 'branch-rep-hyg') {
            rawVal = `${b.neighborhoodReputation}★ • %${Math.round(b.hygiene)}🧼`;
          }
        }
      }

      if (rawVal !== null) {
        const finalTxt = I18n.translateString(rawVal);
        if (el.textContent !== finalTxt) {
          el.textContent = finalTxt;
        }
      }
    });
  }

  private updateLiveDashboardCharts(): void {
    if (document.hidden) return;
    const st = this.engine.state;
    const chartBox = this.root.querySelector('#live-intraday-chart-box') as HTMLElement;
    // Kullanıcı grafiğin üzerinde imleçle nokta inceliyorsa DOM'u yenileyip tooltip'i kapatma
    if (chartBox && !chartBox.matches(':hover')) {
      chartBox.innerHTML = ChartRenderer.renderIntradayAreaChart(st.finance.hourlyStats);
      I18n.translateDOM(chartBox);
    }
  }

  public renderActiveTab(preserveScroll = true): void {
    const content = this.root.querySelector('#main-content') as HTMLElement;
    if (!content) return;

    // TÜM SEKMELER VE İÇ LİSTELER İÇİN TAM SCROLL KORUMA:
    const oldPanelScroll = content.querySelector('.panel-scroll') as HTMLElement;
    const prevScroll = preserveScroll && oldPanelScroll ? oldPanelScroll.scrollTop : 0;

    // İç kaydırılabilir kutuların (sokak günlüğü, yorumlar, başarımlar vb.) scroll konumlarını da kaydet
    const innerScrolls: Record<string, number> = {};
    if (preserveScroll) {
      content.querySelectorAll('[data-inner-scroll]').forEach((el) => {
        const key = el.getAttribute('data-inner-scroll');
        if (key) innerScrolls[key] = (el as HTMLElement).scrollTop;
      });
    }

    switch (this.activeTab) {
      case 'dukkan':
        this.renderShopTab(content);
        break;
      case 'genel_merkez':
        HqTab.render(content, this.engine, (nextTab: TabId) => {
          this.activeTab = nextTab;
          this.updateTopBarLive();
          this.updateNavHighlight();
          this.renderActiveTab(false);
        });
        break;
      case 'harita':
        this.renderMapAndBranchesTab(content);
        break;
      case 'gorevler':
        this.renderQuestsTab(content);
        break;
      case 'sokak':
        this.renderStreetTab(content);
        break;
      case 'menu':
        this.renderMenuTab(content);
        break;
      case 'depo':
        this.renderInventoryTab(content);
        break;
      case 'personel':
        this.renderStaffTab(content);
        break;
      case 'aile':
        this.renderFamilyTab(content);
        break;
      case 'yatirim':
        this.renderFinanceTab(content);
        break;
      case 'defter':
        this.renderLedgerTab(content);
        break;
      case 'ayarlar':
        this.renderSettingsTab(content);
        break;
    }

    const restoreAllScrolls = () => {
      if (preserveScroll && prevScroll > 0) {
        const nextScrollEl = content.querySelector('.panel-scroll') as HTMLElement;
        if (nextScrollEl) {
          nextScrollEl.scrollTop = prevScroll;
        }
      }
      if (preserveScroll) {
        content.querySelectorAll('[data-inner-scroll]').forEach((el) => {
          const key = el.getAttribute('data-inner-scroll');
          if (key && innerScrolls[key] !== undefined) {
            (el as HTMLElement).scrollTop = innerScrolls[key];
          }
        });
      }
    };

    I18n.translateDOM(content);
    restoreAllScrolls();
    window.requestAnimationFrame(restoreAllScrolls);
  }

  // ==========================================================================
  // YENİ: 3 SEVİYELİ HARİTA, ŞUBE AÇMA VE ZİNCİR YÖNETİM PANELİ (harita)
  // ==========================================================================

  private renderMapAndBranchesTab(container: HTMLElement): void {
    MapTab.render(this, container);
  }

  // ==========================================================================
  // YENİ: KADEMELİ GÖREV SİSTEMİ VE BAYİLEŞME YETKİ PANELİ (gorevler)
  // ==========================================================================

  private renderQuestsTab(container: HTMLElement): void {
    QuestsTab.render(container, this.engine);
  }

  // ==========================================================================
  // 1. DÜKKAN & OPERASYON MERKEZİ (Organik Olaylar & Gerçekçi Müşteri Yoğunluğu)
  // ==========================================================================

  private renderShopTab(container: HTMLElement): void {
    ShopTab.render(this, container);
  }

  // ==========================================================================
  // 2. ESNAF & MAHALLE (Tamamen Yazılı İlişki, Ortaklık Tablosu & Sokak Halkı)
  // ==========================================================================

  private renderStreetTab(container: HTMLElement): void {
    StreetTab.render(this, container);
  }

  // ==========================================================================
  // 3. MENÜ YÖNETİMİ, SOKAĞIN SOSYAL ÇEVRESİNE GÖRE MENÜ & FİYATLANDIRMA
  // ==========================================================================

  private renderMenuTab(container: HTMLElement): void {
    MenuTab.render(this, container);
  }

  // ==========================================================================
  // 4. DEPO, DENGELİ STOKLAR, OTOMATİK TEDARİK VE DOLULUK GRAFİĞİ
  // ==========================================================================

  private renderInventoryTab(container: HTMLElement): void {
    InventoryTab.render(this, container);
  }

  // ==========================================================================
  // 5. PERSONEL YÖNETİMİ VE ONLİNE PAKET SERVİS
  // ==========================================================================

  private renderStaffTab(container: HTMLElement): void {
    StaffTab.render(this, container);
  }

  // ==========================================================================
  // 6. AİLE SİSTEMİ, EV EKONOMİSİ VE NESİLLER ARASI DEVİR
  // ==========================================================================

  private renderFamilyTab(container: HTMLElement): void {
    FamilyTab.render(this, container);
  }

  // ==========================================================================
  // 7. YATIRIM, ORTAKLIK, VERESİYE DEFTERİ VE BANKA KREDİLERİ
  // ==========================================================================

  private renderFinanceTab(container: HTMLElement): void {
    FinanceTab.render(this, container);
  }

  // ==========================================================================
  // 8. DEFTER, ÇOKLU FİNANS & ENFLASYON GRAFİKLERİ, YORUMLAR VE BAŞARIMLAR
  // ==========================================================================

  public openLifeSummaryModal(): void {
    const layer = this.root.querySelector('#modal-layer') as HTMLElement;
    if (!layer) return;
    LifeSummaryModal.open(
      layer,
      this.engine,
      (title, text, type) => this.showToast(title, text, type),
      () => {
        this.engine.setSpeed(0);
        SetupModal.render(this.root, this.engine, () => {
          this.activeTab = 'dukkan';
          this.renderMainShell();
        });
      }
    );
  }

  public openFeedbackModal(): void {
    const layer = this.root.querySelector('#modal-layer') as HTMLElement;
    if (!layer) return;
    FeedbackModal.open(layer, this.engine, (title, text, type) => this.showToast(title, text, type));
  }

  private renderLedgerTab(container: HTMLElement): void {
    LedgerTab.render(container, this.engine, () => this.openLifeSummaryModal());
  }

  private renderSettingsTab(container: HTMLElement): void {
    SettingsTab.render(
      container,
      this.root,
      this.engine,
      () => this.renderActiveTab(true),
      () => {
        this.activeTab = 'dukkan';
        this.renderMainShell();
      },
      (title: string, text: string, type?: 'info' | 'success' | 'warning' | 'danger') => this.showToast(title, text, type),
      () => this.openLifeSummaryModal(),
      () => this.openFeedbackModal()
    );
  }

  public showToast(title: string, text: string, type: 'info' | 'success' | 'warning' | 'danger' = 'info'): void {
    const container = this.root.querySelector('#toast-container');
    if (!container) return;

    if (type === 'success') NativeIOS.hapticNotify('success');
    else if (type === 'warning') NativeIOS.hapticNotify('warning');
    else if (type === 'danger') NativeIOS.hapticNotify('error');

    const colors: Record<string, string> = {
      info: '#63b3ed',
      success: '#38d39f',
      warning: '#f5c76b',
      danger: '#fc8181'
    };

    const toast = document.createElement('div');
    toast.className = 'toast-card';
    toast.style.borderLeftColor = colors[type] || '#f5c76b';
    toast.innerHTML = `
      <div style="font-weight:800;font-size:0.86rem;margin-bottom:2px;">${escapeHtml(I18n.translateString(title))}</div>
      <div style="font-size:0.78rem;color:var(--text-secondary);">${escapeHtml(I18n.translateString(text))}</div>
    `;
    toast.addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    window.setTimeout(() => {
      toast.remove();
    }, 4500);
  }

  private showRandomEventModal(ev: GameEventDef): void {
    const layer = this.root.querySelector('#modal-layer') as HTMLElement;
    if (!layer) return;

    const catLabels: Record<string, string> = {
      hijyen: '🧼 İnteraktif Hijyen & Denetim Olayı',
      musteri_akisi: '🚶 Sokak & Müşteri Yoğunluğu Olayı',
      esnaf: '🤝 Mahalle Esnaf Olayı',
      aile: '🏠 Aile İçi Karar',
      ekonomi: '📈 Piyasa & Enflasyon Olayı'
    };

    layer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box" style="max-width:580px;">
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="font-size:2.2rem;">${ev.icon}</span>
            <div>
              <span class="badge badge-warning">${catLabels[ev.category] || 'Günlük Olay'}</span>
              <h2 style="font-size:1.25rem;font-weight:900;margin-top:4px;">${ev.title}</h2>
            </div>
          </div>
          <p style="font-size:0.94rem;line-height:1.55;color:var(--text-secondary);background:var(--bg-input);padding:14px 16px;border-radius:10px;border:1px solid var(--border-color);">
            ${ev.description}
          </p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${ev.choices
              .map(
                (c, idx) => `
              <button class="btn btn-primary" style="justify-content:flex-start;text-align:left;padding:12px 15px;border-radius:10px;" data-ev-choice="${idx}">
                ▸ ${c.label}
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    I18n.translateDOM(layer);
    layer.querySelectorAll('[data-ev-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).getAttribute('data-ev-choice'));
        layer.innerHTML = '';
        this.engine.applyEventChoice(ev.id, idx);
      });
    });
  }

  private showEndOfDayModal(entry: DailyLedgerEntry): void {
    const layer = this.root.querySelector('#modal-layer') as HTMLElement;
    if (!layer) return;

    this.engine.setSpeed(0);

    layer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box" style="max-width:540px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h2 style="font-size:1.3rem;font-weight:900;color:var(--accent-secondary);">🌙 Gün ${entry.day} Konsolide Zincir Z-Raporu</h2>
            <span class="badge badge-info">${entry.dateLabel}</span>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;background:var(--bg-input);padding:14px;border-radius:10px;font-size:0.9rem;">
            <div style="display:flex;justify-content:space-between;">
              <span>🟢 Tüm Zincir Satış & Bayi Cirosu (${entry.customersServed} Müşteri):</span>
              <strong style="color:var(--emerald);">+${entry.revenue.toLocaleString('tr-TR')} ₺</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span>🟢 Yatırım & Esnaf Ortaklık Geliri:</span>
              <strong style="color:var(--emerald);">+${entry.investmentIncome.toLocaleString('tr-TR')} ₺</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span>🔴 Kullanılan Malzeme & Tedarik Maliyeti:</span>
              <strong style="color:var(--danger-light);">-${entry.ingredientCost.toLocaleString('tr-TR')} ₺</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span>🔴 Dükkan Kira, Personel, Bakım & Kredi:</span>
              <strong style="color:var(--danger-light);">-${entry.operatingCost.toLocaleString('tr-TR')} ₺</strong>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span>🔴 Aile & Ev Geçim Masrafı:</span>
              <strong style="color:var(--danger-light);">-${entry.familyCost.toLocaleString('tr-TR')} ₺</strong>
            </div>
            <hr style="border:none;border-top:1px solid var(--border-color);margin:4px 0;" />
            <div style="display:flex;justify-content:space-between;font-size:1.05rem;">
              <strong>GÜN SONU NET KÂR / ZARAR:</strong>
              <strong style="color:${entry.netProfit >= 0 ? 'var(--emerald)' : 'var(--danger-light)'};">
                ${entry.netProfit >= 0 ? '+' : ''}${entry.netProfit.toLocaleString('tr-TR')} ₺
              </strong>
            </div>
          </div>

          <div style="font-size:0.8rem;color:var(--text-secondary);">
            Güncel Enflasyon Endeksi: <strong>x${this.engine.state.finance.inflationIndex.toFixed(2)}</strong> •
            Kaçan Müşteri: <strong>${entry.customersLost} kişi</strong>
          </div>

          <button class="btn btn-primary btn-block" id="btn-next-morning" style="padding:12px;">
            🌅 Yeni Güne Bismillah De ve Kepenk Aç!
          </button>
        </div>
      </div>
    `;

    I18n.translateDOM(layer);
    layer.querySelector('#btn-next-morning')?.addEventListener('click', () => {
      layer.innerHTML = '';
      this.engine.setSpeed(1);
    });
  }
}
