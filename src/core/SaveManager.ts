// ============================================================================
// KAYIT SİSTEMİ VE VERSİYON MİGRASYONU (SaveManager.ts)
// Eski kayıtlar yüklendiğinde eksik alanları varsayılanlarla doldurur.
// ============================================================================

import type { GameState, ChainManagementState, ManagerState } from '../types/index.ts';
import { MANAGEMENT_CONFIG, MANAGER_CANDIDATE_TEMPLATES } from '../data/management.ts';
import { TURKEY_PROVINCES } from '../data/turkey_map.ts';
import { STREET_NPCS, ELITE_NPCS, createInitialNpcStateMap } from '../data/npcs.ts';
import { BranchSystem } from './BranchSystem.ts';
import { ReputationSystem } from './ReputationSystem.ts';
import { NativeIOS } from './NativeIOS.ts';

const SAVE_PREFIX = 'donerci_usta_save_';
const AUTOSAVE_KEY = 'donerci_usta_autosave';

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  exists: boolean;
  savedAt?: string;
  shopName?: string;
  playerName?: string;
  day?: number;
  year?: number;
  cash?: number;
}

export class SaveManager {
  private static autoSaveTimer: any = null;
  private static pendingAutoSaveState: any = null;
  private static unloadBound = false;

  public static createDefaultCandidatePool(): ManagerState[] {
    return MANAGER_CANDIDATE_TEMPLATES.map((tpl, idx) => ({
      id: `cand_init_${idx}`,
      name: tpl.name,
      title: tpl.title,
      level: idx === 5 ? 'bolge' : 'sube',
      skill: tpl.skill,
      honesty: tpl.honesty,
      loyalty: tpl.loyalty,
      experience: idx * 3 + 2,
      baseMonthlySalary: Math.round(
        (idx === 5 ? MANAGEMENT_CONFIG.regionalManagerBaseSalary : MANAGEMENT_CONFIG.branchManagerBaseSalary) *
          tpl.salaryMultiplier
      ),
      status: 'atanmamis'
    }));
  }

  public static createDefaultChainManagement(hqProvinceId = 'istanbul'): ChainManagementState {
    return {
      tier: 'usta',
      highestTierNotified: 'usta',
      managers: [],
      candidatePool: this.createDefaultCandidatePool(),
      chainPolicy: {
        pricePolicy: 'enflasyon_takip',
        autoOrderThreshold: 45,
        supplierTier: 'standart',
        stockBudgetCeilingBase: 14000,
        hygieneStandard: 'normal',
        targetHeadcount: 2,
        raiseRatePct: 10,
        spendingLimitBase: MANAGEMENT_CONFIG.defaultSpendingLimitBase
      },
      regionPolicies: {},
      branchPolicies: {},
      pendingDecisions: [],
      warehouse: {
        built: false,
        level: 0,
        provinceId: hqProvinceId,
        bulkDiscountPct: 0,
        coldChainReductionPct: 0,
        supplyCrisisDaysLeft: 0
      },
      activeCampaigns: [],
      executiveReports: [],
      rivalPriceWarDaysLeft: 0,
      rivalCounterStance: 'kalite',
      rdKitchenBuilt: false,
      livestockFarmBuilt: false,
      gastronomyStarStreakDays: 0,
      gastronomyStarAwarded: false
    };
  }

  /**
   * Faz 0.4: Kayıt Migrasyonu.
   * Eski bir kayıt yüklendiğinde eksik kalan tüm alanları (branches, quests, reputation, mapView, chainManagement)
   * güvenli varsayılanlarla doldurur.
   */
  public static migrateState(rawState: any): GameState | null {
    if (!rawState || typeof rawState !== 'object') return null;
    const state = rawState as GameState;

    state.saveVersion = MANAGEMENT_CONFIG.saveVersion;

    const provId = BranchSystem.cityToProvinceId(state.player?.city || 'İstanbul');

    if (!state.branches || !Array.isArray(state.branches) || state.branches.length === 0) {
      const hq = BranchSystem.createHeadquartersBranch(state);
      state.branches = [hq];
      state.activeBranchId = hq.id;
    } else {
      // Şubelerdeki eksik bölge/franchise alanlarını tamamla
      for (const b of state.branches) {
        if (!b.regionName) {
          const p = TURKEY_PROVINCES.find((pr) => pr.id === b.provinceId);
          b.regionName = p?.region || 'Marmara';
        }
        if (b.isFranchise === undefined) b.isFranchise = false;
      }
      if (!state.activeBranchId || !state.branches.some((b) => b.id === state.activeBranchId)) {
        state.activeBranchId = state.branches[0].id;
      }
    }

    if (!state.reputation) {
      const baseRep = Math.round(state.shop?.reputation || 64);
      state.reputation = {
        neighborhoodReputation: baseRep,
        cityReputations: { [provId]: baseRep, istanbul: 60, ankara: 50, izmir: 50, bursa: 50 },
        countryReputation: Math.max(40, Math.round(baseRep * 0.85))
      };
    } else if (!state.reputation.cityReputations) {
      state.reputation.cityReputations = { [provId]: Math.round(state.shop?.reputation || 64) };
    }

    if (!state.quests) {
      state.quests = {
        completedQuestIds: [],
        currentTier: 1,
        maxAllowedBranches: Math.max(1, state.branches.length),
        lifetimeCustomersServed: state.finance?.todayStats?.customersServed || 25
      };
    }

    if (!state.mapView) {
      const hq = state.branches[0];
      state.mapView = {
        level: 'city',
        selectedProvinceId: hq.provinceId,
        selectedDistrictId: hq.districtId,
        heatmapMode: 'standard'
      };
    } else if (!state.mapView.heatmapMode) {
      state.mapView.heatmapMode = 'standard';
    }

    if (!state.chainManagement) {
      state.chainManagement = this.createDefaultChainManagement(provId);
    } else {
      const def = this.createDefaultChainManagement(provId);
      if (!state.chainManagement.managers) state.chainManagement.managers = [];
      if (!state.chainManagement.candidatePool || state.chainManagement.candidatePool.length === 0) {
        state.chainManagement.candidatePool = def.candidatePool;
      }
      if (!state.chainManagement.chainPolicy) state.chainManagement.chainPolicy = def.chainPolicy;
      if (!state.chainManagement.regionPolicies) state.chainManagement.regionPolicies = {};
      if (!state.chainManagement.branchPolicies) state.chainManagement.branchPolicies = {};
      if (!state.chainManagement.pendingDecisions) state.chainManagement.pendingDecisions = [];
      if (!state.chainManagement.warehouse) state.chainManagement.warehouse = def.warehouse;
      if (!state.chainManagement.activeCampaigns) state.chainManagement.activeCampaigns = [];
      if (!state.chainManagement.executiveReports) state.chainManagement.executiveReports = [];
      if (!state.chainManagement.rivalCounterStance) state.chainManagement.rivalCounterStance = 'kalite';
      if (state.chainManagement.rivalPriceWarDaysLeft === undefined) state.chainManagement.rivalPriceWarDaysLeft = 0;
      if (state.chainManagement.rdKitchenBuilt === undefined) state.chainManagement.rdKitchenBuilt = false;
      if (state.chainManagement.livestockFarmBuilt === undefined) state.chainManagement.livestockFarmBuilt = false;
      if (state.chainManagement.gastronomyStarStreakDays === undefined) state.chainManagement.gastronomyStarStreakDays = 0;
      if (state.chainManagement.gastronomyStarAwarded === undefined) state.chainManagement.gastronomyStarAwarded = false;
    }

    // Yönetim kademesini şube sayısına göre senkronla
    const count = state.branches.length;
    if (count >= MANAGEMENT_CONFIG.tierThresholds.holdingMinBranches) {
      state.chainManagement.tier = 'holding';
    } else if (count >= MANAGEMENT_CONFIG.tierThresholds.mudurMinBranches) {
      state.chainManagement.tier = 'mudur';
    } else {
      state.chainManagement.tier = 'usta';
    }

    if (state.finance) {
      if (state.finance.emergencyRescueUsedCount === undefined) state.finance.emergencyRescueUsedCount = 0;
      if (state.finance.emergencyRescueLastDay === undefined) state.finance.emergencyRescueLastDay = -99;
      if (Array.isArray(state.finance.holdings)) {
        state.finance.holdings = state.finance.holdings.filter((h) => h.id !== 'yan_sokak_sube');
      }
    }

    // Aile uyumu (familyHarmony) migrasyonu
    if (state.family) {
      if (state.family.familyHarmony === undefined) {
        state.family.familyHarmony = state.family.avgHappiness ?? 84;
      }
    }

    // Oyun uzunluğu (1 yıl kaç gün) migrasyonu: varsayılan 30 gün (Normal)
    if (state.time) {
      if (!state.time.gameLength) state.time.gameLength = 'normal';
      if (!state.time.daysPerYear) {
        state.time.daysPerYear = state.time.gameLength === 'hizli' ? 14 : state.time.gameLength === 'uzun' ? 120 : 30;
      }
    }

    // Üst sınıf (3+ şube) iş konseyi NPC ve kariyer istatistikleri migrasyonu
    if (!state.eliteNpcs) {
      state.eliteNpcs = createInitialNpcStateMap(ELITE_NPCS, 52, 3);
    } else {
      for (const enpc of ELITE_NPCS) {
        if (!state.eliteNpcs[enpc.id]) {
          state.eliteNpcs[enpc.id] = {
            id: enpc.id,
            relation: 52,
            shopHealth: 90,
            hasActiveDeal: false,
            partnerShare: 0,
            talkedToday: false
          };
        }
      }
    }
    if (!state.eliteFeed || !Array.isArray(state.eliteFeed)) {
      state.eliteFeed = [
        {
          id: 'ef_mig_1',
          timeLabel: '09:00',
          speaker: 'Türkiye Ticaret & Franchise Konseyi',
          role: 'Üst Düzey İş Konseyi',
          text: '3 ve üzeri şubede yerel esnaf ilişkilerini müdürleriniz devralır; siz ulusal iş konseyi ile masaya oturursunuz.',
          impactLabel: 'Üst Düzey Konsey',
          tone: 'info'
        }
      ];
    }
    if (!state.careerStats) {
      const totalHistRev = (state.finance?.ledgerHistory || []).reduce((s, d) => s + (d.revenue || 0), 0);
      const totalHistProf = (state.finance?.ledgerHistory || []).reduce((s, d) => s + (d.netProfit || 0), 0);
      state.careerStats = {
        rivalsDefeated: state.branches.filter((b) => b.monopolyBonusEarned).length,
        totalRevenueEarned: totalHistRev,
        totalProfitEarned: totalHistProf,
        peakCash: Math.max(0, Math.round(state.finance?.cash || 0)),
        homegrownManagersCount: (state.chainManagement?.managers || []).filter((m) => m.homegrown).length,
        retired: false
      };
    }

    // Personel rank ve loyalty migrasyonu (aktif şube + şube snapshot'ları)
    const migrateStaffList = (list?: GameState['staff']) => {
      if (!Array.isArray(list)) return;
      for (const s of list) {
        if (s.loyalty === undefined) {
          s.loyalty = s.isFamily ? 100 : Math.min(98, 72 + Math.floor((s.experienceDays || 1) * 1.2));
        }
        if (!s.rank) {
          if (s.role === 'usta') {
            s.rank = (s.experienceDays || 1) >= 10 || s.skill >= 76 ? 'usta' : 'kalfa';
          } else if (s.role === 'komi') {
            s.rank = (s.experienceDays || 1) >= 12 ? 'kalfa' : 'cirak';
          } else {
            s.rank = (s.experienceDays || 1) >= 15 ? 'usta' : 'kalfa';
          }
        }
      }
    };
    migrateStaffList(state.staff);
    state.branches.forEach((b, bIdx) => {
      if (b.snapshot?.staff) {
        migrateStaffList(b.snapshot.staff);
      }
      if (!Array.isArray(b.ledgerHistory)) b.ledgerHistory = [];
      if (!Array.isArray(b.hourlyStats) || b.hourlyStats.length === 0) {
        b.hourlyStats = BranchSystem.createEmptyHourlyStats();
      }
      if (!b.customerTypeStats) b.customerTypeStats = BranchSystem.createEmptyCustomerTypeStats();
      if (b.totalRevenue === undefined) b.totalRevenue = b.todayRevenue || 0;
      if (b.totalCustomersServed === undefined) b.totalCustomersServed = b.todayCustomers || 0;
      if (b.bestDayRevenue === undefined) b.bestDayRevenue = b.todayRevenue || 0;
      if (b.daysOpen === undefined) b.daysOpen = Math.max(1, b.ledgerHistory.length || 1);
      if (!b.localNpcs) {
        b.localNpcs = b.isHeadquarters && state.npcs
          ? JSON.parse(JSON.stringify(state.npcs))
          : createInitialNpcStateMap(STREET_NPCS, 52, bIdx + 1);
      }
      if (b.competitor) {
        b.competitor.marketShare = Math.max(0, Math.min(50, Number(b.competitor.marketShare) || 20));
        b.competitor.strength = Math.max(10, Math.min(100, Number(b.competitor.strength) || 60));
        b.competitor.activeCampaignDays = Number(b.competitor.activeCampaignDays) || 0;
        b.competitor.dampingDaysLeft = Number(b.competitor.dampingDaysLeft) || 0;
        b.competitor.flyerDaysLeft = Number(b.competitor.flyerDaysLeft) || 0;
      }
    });

    ReputationSystem.syncReputations(state);
    return state;
  }

  public static flushAutoSave(): void {
    if (this.autoSaveTimer !== null) {
      clearTimeout(this.autoSaveTimer);
      this.autoSaveTimer = null;
    }
    const state = this.pendingAutoSaveState;
    if (!state) return;
    this.pendingAutoSaveState = null;
    try {
      state.saveVersion = MANAGEMENT_CONFIG.saveVersion;
      const payload = {
        savedAt: new Date().toLocaleString('tr-TR'),
        state
      };
      const serialized = JSON.stringify(payload);
      localStorage.setItem(AUTOSAVE_KEY, serialized);
      NativeIOS.mirrorSaveToNative(AUTOSAVE_KEY, serialized);
    } catch (err) {
      console.warn('Otomatik kayıt başarısız:', err);
    }
  }

  /**
   * 1.5 saniyelik (1500ms) Debounce mekanizmalı otomatik kayıt.
   * Çok şubeli oyunlarda peş peşe tıklamalarda senkron JSON.stringify gecikmesini önler.
   */
  public static saveAuto(state: GameState, immediate = false): void {
    this.pendingAutoSaveState = state;

    if (!this.unloadBound && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      this.unloadBound = true;
      window.addEventListener('beforeunload', () => this.flushAutoSave());
      window.addEventListener('pagehide', () => this.flushAutoSave());
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') this.flushAutoSave();
        });
      }
    }

    if (immediate) {
      this.flushAutoSave();
      return;
    }

    if (this.autoSaveTimer !== null) {
      clearTimeout(this.autoSaveTimer);
    }
    this.autoSaveTimer = setTimeout(() => {
      this.flushAutoSave();
    }, 1500);
  }

  public static loadAuto(): GameState | null {
    this.flushAutoSave();
    try {
      const raw = localStorage.getItem(AUTOSAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return this.migrateState(parsed.state);
    } catch {
      return null;
    }
  }

  public static saveSlot(slotId: string, state: GameState): boolean {
    try {
      state.saveVersion = MANAGEMENT_CONFIG.saveVersion;
      const payload = {
        savedAt: new Date().toLocaleString('tr-TR'),
        state
      };
      const serialized = JSON.stringify(payload);
      localStorage.setItem(SAVE_PREFIX + slotId, serialized);
      NativeIOS.mirrorSaveToNative(SAVE_PREFIX + slotId, serialized);
      this.saveAuto(state, true);
      return true;
    } catch (err) {
      console.error('Slot kaydı başarısız:', err);
      return false;
    }
  }

  public static loadSlot(slotId: string): GameState | null {
    try {
      const raw = localStorage.getItem(SAVE_PREFIX + slotId);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return this.migrateState(parsed.state);
    } catch {
      return null;
    }
  }

  public static deleteSlot(slotId: string): void {
    localStorage.removeItem(SAVE_PREFIX + slotId);
    NativeIOS.removeNativeSave(SAVE_PREFIX + slotId);
  }

  public static clearAll(): void {
    localStorage.removeItem(AUTOSAVE_KEY);
    NativeIOS.removeNativeSave(AUTOSAVE_KEY);
    ['slot1', 'slot2', 'slot3'].forEach((s) => {
      localStorage.removeItem(SAVE_PREFIX + s);
      NativeIOS.removeNativeSave(SAVE_PREFIX + s);
    });
  }

  public static getSlotsMeta(): SaveSlotMeta[] {
    const slots = [
      { id: 'slot1', label: 'Kayıt Slotu 1' },
      { id: 'slot2', label: 'Kayıt Slotu 2' },
      { id: 'slot3', label: 'Kayıt Slotu 3' }
    ];

    return slots.map((s) => {
      try {
        const raw = localStorage.getItem(SAVE_PREFIX + s.id);
        if (!raw) {
          return { slotId: s.id, label: s.label, exists: false };
        }
        const parsed = JSON.parse(raw);
        const st: GameState = parsed.state;
        return {
          slotId: s.id,
          label: s.label,
          exists: true,
          savedAt: parsed.savedAt,
          shopName: st.shop?.name || 'Dönerci',
          playerName: st.player?.name || 'Usta',
          day: st.time?.day || 1,
          year: st.time?.year || 1,
          cash: st.finance?.cash || 0
        };
      } catch {
        return { slotId: s.id, label: s.label, exists: false };
      }
    });
  }
}
