// ============================================================================
// BİRİM TESTLER VE GERÇEK OYUN MOTORU ZİNCİR DENGE SİMÜLASYONU (Vitest Suite)
// Doğrudan TypeScript kaynak dosyalarını (GameEngine, BranchSystem, ManagementSystem,
// ReputationSystem, QuestSystem, SaveManager) çalıştırarak 1, 3, 6 ve 10 şubeli
// uzun oyun ekonomisini ve delegasyon farkını doğrular.
// ============================================================================

import { describe, it, expect, beforeEach } from 'vitest';

// Headless Node ortamı için localStorage ve window.setInterval/clearInterval polyfill
const memoryStorage: Record<string, string> = {};
if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (key: string) => memoryStorage[key] ?? null,
    setItem: (key: string, val: string) => {
      memoryStorage[key] = String(val);
    },
    removeItem: (key: string) => {
      delete memoryStorage[key];
    },
    clear: () => {
      for (const k of Object.keys(memoryStorage)) delete memoryStorage[k];
    }
  };
}
if (typeof globalThis.window === 'undefined') {
  (globalThis as any).window = {
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    requestAnimationFrame: (cb: any) => cb()
  };
}

import { GameEngine } from '../src/core/GameEngine.ts';
import { BranchSystem } from '../src/core/BranchSystem.ts';
import { ReputationSystem } from '../src/core/ReputationSystem.ts';
import { QuestSystem } from '../src/core/QuestSystem.ts';
import { ManagementSystem } from '../src/core/ManagementSystem.ts';
import { SaveManager } from '../src/core/SaveManager.ts';
import { I18n } from '../src/core/i18n.ts';
import { SetupModal } from '../src/ui/SetupModal.ts';
import { LifeSummaryModal } from '../src/ui/LifeSummaryModal.ts';
import { QUEST_CATALOG } from '../src/data/quests.ts';
import { getDistrictsForProvince, TURKEY_PROVINCES } from '../src/data/turkey_map.ts';
import { INVESTMENT_CATALOG } from '../src/data/achievements.ts';

/**
 * Gerçek GameEngine ve BranchSystem/ManagementSystem üzerinde N şubeli 20 günlük simülasyon koşar.
 */
function runRealEngineSimulation(branchCount: number, withDelegation: boolean) {
  const engine = new GameEngine();
  const st = engine.state;
  st.initialized = true;
  st.branches = [BranchSystem.createHeadquartersBranch(st)];
  st.activeBranchId = st.branches[0].id;
  st.finance.cash = 350000;
  st.quests.maxAllowedBranches = 99;
  st.quests.completedQuestIds = ['q_t1_customers', 'q_t1_daily_rev', 'q_t1_local_rep', 'q_t1_hygiene', 'q_t2_open_second', 'q_t2_city_rep', 'q_t2_survive', 'q_t3_three_branches', 'q_t3_brand_rep', 'q_t3_staff', 'q_t4_multi_city', 'q_t4_networth', 'q_t5_five_branches', 'q_t5_national_rep'];
  st.reputation.countryReputation = 78;
  for (const p of TURKEY_PROVINCES) {
    st.reputation.cityReputations[p.id] = 75;
  }

  const istDistricts = getDistrictsForProvince('istanbul');
  const ankDistricts = getDistrictsForProvince('ankara');
  const antDistricts = getDistrictsForProvince('antalya');
  const allTargets = [
    ...istDistricts.slice(1, 5).map((d) => ({ p: 'istanbul', d: d.id })),
    ...ankDistricts.slice(0, 3).map((d) => ({ p: 'ankara', d: d.id })),
    ...antDistricts.slice(0, 3).map((d) => ({ p: 'antalya', d: d.id }))
  ];

  for (let i = 1; i < branchCount; i++) {
    const t = allTargets[i - 1];
    st.finance.cash += 80000; // Açılış sermayesi
    const res = BranchSystem.openNewBranch(st, t.p, t.d);
    expect(res.ok).toBe(true);
  }

  expect(st.branches.length).toBe(branchCount);

  if (withDelegation && branchCount >= 3) {
    // Merkez depo kur (6+ şubede)
    if (branchCount >= 6) {
      st.finance.cash += 200000;
      ManagementSystem.buildOrUpgradeCentralWarehouse(st, 'istanbul');
    }

    // Her arka plan şubesine yetenekli Şube Müdürü ata
    for (const b of st.branches) {
      if (b.isHeadquarters) continue;
      const mgrId = `sim_mgr_${b.id}`;
      st.chainManagement.managers.push({
        id: mgrId,
        name: `Müdür ${b.districtName}`,
        title: 'Deneyimli Şube Müdürü',
        level: 'sube',
        skill: 84,
        honesty: 92,
        loyalty: 90,
        experience: 20,
        baseMonthlySalary: 32000,
        assignedId: b.id,
        status: 'aktif'
      });
      b.managerId = mgrId;
    }

    // 6+ şubede Bölge Müdürleri ata
    if (branchCount >= 6) {
      for (const reg of ['Marmara', 'İç Anadolu', 'Akdeniz']) {
        st.chainManagement.managers.push({
          id: `sim_reg_${reg}`,
          name: `${reg} Bölge Müdürü`,
          title: 'Bölge Direktörü',
          level: 'bolge',
          skill: 88,
          honesty: 95,
          loyalty: 92,
          experience: 35,
          baseMonthlySalary: 58000,
          assignedId: reg,
          status: 'aktif'
        });
      }
    }

    st.chainManagement.chainPolicy.pricePolicy = 'mahalle_dinamik';
    st.chainManagement.chainPolicy.hygieneStandard = 'yuksek';
  }

  let cumulativeChainNetProfit = 0;

  for (let day = 1; day <= 15; day++) {
    // Merkez şube günlük geliri
    st.finance.todayStats.revenue = Math.round(7800 * st.finance.inflationIndex);
    st.finance.todayStats.ingredientCost = Math.round(2500 * st.finance.inflationIndex);
    st.finance.todayStats.customersServed = 52;

    // Arka plan şubeleri 12 saatlik (720 dk) gün içi simülasyonu
    for (let step = 0; step < 12; step++) {
      BranchSystem.simulateBackgroundBranchesIntraday(st, 60);
    }

    const daySummary = BranchSystem.settleAllBranchesEndOfDay(st);
    cumulativeChainNetProfit += daySummary.totalChainNetProfit;
    ManagementSystem.runDailyManagementCycle(st);
    BranchSystem.resetDailyBranchCounters(st);
  }

  return {
    branchCount: st.branches.length,
    tier: st.chainManagement.tier,
    cumulativeChainNetProfit,
    avgDailyNetProfit: Math.round(cumulativeChainNetProfit / 15),
    countryRep: st.reputation.countryReputation
  };
}

describe('Dönerci Usta - Faz 0..8 Birim Testleri ve Gerçek Motor Denge Simülasyonu', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  it('Faz 0.1: Yeni açılan şube merkezin 2. katını ve kaldırım iznini bedava kopyalamamalı', () => {
    const starter = BranchSystem.createStarterBranchShopSnapshot('Test Şube', 60);
    expect(starter.hasSecondFloor).toBe(false);
    expect(starter.hasSidewalkPermit).toBe(false);
    expect(starter.seatingCapacity).toBe(6);
    expect(starter.gridCols).toBe(6);
    expect(starter.gridRows).toBe(5);
  });

  it('Faz 0.3: cityToProvinceId 81 ili Türkçe karakter duyarsız doğru eşlemeli', () => {
    expect(BranchSystem.cityToProvinceId('İstanbul')).toBe('istanbul');
    expect(BranchSystem.cityToProvinceId('Antalya')).toBe('antalya');
    expect(BranchSystem.cityToProvinceId('Gaziantep')).toBe('gaziantep');
    expect(BranchSystem.cityToProvinceId('Şanlıurfa')).toBe('sanliurfa');
    expect(BranchSystem.cityToProvinceId('Konya')).toBe('konya');
    expect(BranchSystem.cityToProvinceId('Adana')).toBe('adana');
  });

  it('Faz 0.4: SaveManager.migrateState eski kayıtlardaki eksik alanları doldurmalı', () => {
    const legacySave = {
      initialized: true,
      player: { name: 'Eski Usta', city: 'Adana', neighborhoodType: 'carsi_sanayi' },
      shop: { name: 'Eski Döner', reputation: 65, hygiene: 85, decorScore: 20, seatingCapacity: 8 },
      staff: [],
      finance: { cash: 50000, inflationIndex: 1.2, todayStats: { revenue: 0, ingredientCost: 0, customersServed: 10 } }
    };
    const migrated = SaveManager.migrateState(legacySave);
    expect(migrated).not.toBeNull();
    expect(migrated!.saveVersion).toBe(2);
    expect(migrated!.branches.length).toBe(1);
    expect(migrated!.branches[0].provinceId).toBe('adana');
    expect(migrated!.chainManagement.tier).toBe('usta');
  });

  it('Faz 0.5: Yeni şube başlangıç mahalle itibarı bilinen şehirde yeni şehirden daha yüksek olmalı', () => {
    const engine = new GameEngine();
    const st = engine.state;
    st.reputation.cityReputations['istanbul'] = 78;
    const istRep = BranchSystem.calculateInitialNeighborhoodReputation(st, 'istanbul');
    const newCityRep = BranchSystem.calculateInitialNeighborhoodReputation(st, 'kars');
    expect(istRep).toBeGreaterThan(newCityRep);
  });

  it('Faz 1 & Faz 5 & Faz 7: Politika hiyerarşisi, Bayilik (Franchise) ve yeni şehir haritaları çalışmalı', () => {
    expect(getDistrictsForProvince('antalya').length).toBeGreaterThanOrEqual(4);
    expect(getDistrictsForProvince('adana').length).toBeGreaterThanOrEqual(4);
    expect(getDistrictsForProvince('gaziantep').length).toBeGreaterThanOrEqual(4);
    expect(getDistrictsForProvince('konya').length).toBeGreaterThanOrEqual(3);

    const engine = new GameEngine();
    const st = engine.state;
    st.branches = [BranchSystem.createHeadquartersBranch(st)];
    st.chainManagement.chainPolicy.hygieneStandard = 'normal';
    st.chainManagement.branchPolicies['branch_hq'] = { hygieneStandard: 'yuksek' };
    const eff = ManagementSystem.getEffectivePolicy(st, st.branches[0]);
    expect(eff.hygieneStandard).toBe('yuksek');
  });

  it('Faz 8: Gerçek GameEngine üzerinde 1, 3, 6 ve 10 şubede Delegasyon (Müdür+Politika+Depo) elle yönetimi geçmeli', () => {
    const sim1 = runRealEngineSimulation(1, false);
    const sim3Manual = runRealEngineSimulation(3, false);
    const sim3Delegated = runRealEngineSimulation(3, true);
    const sim6Manual = runRealEngineSimulation(6, false);
    const sim6Delegated = runRealEngineSimulation(6, true);
    const sim10Manual = runRealEngineSimulation(10, false);
    const sim10Delegated = runRealEngineSimulation(10, true);

    expect(sim1.cumulativeChainNetProfit).toBeGreaterThan(0);
    expect(sim3Delegated.tier).toBe('mudur');
    expect(sim6Delegated.tier).toBe('holding');
    expect(sim10Delegated.tier).toBe('holding');

    expect(sim3Delegated.cumulativeChainNetProfit).toBeGreaterThan(sim3Manual.cumulativeChainNetProfit);
    expect(sim6Delegated.cumulativeChainNetProfit).toBeGreaterThan(sim6Manual.cumulativeChainNetProfit);
    expect(sim10Delegated.cumulativeChainNetProfit).toBeGreaterThan(sim10Manual.cumulativeChainNetProfit);
  });

  it('Global İngilizce (i18n) dil desteği: TR <-> EN geçişi arayüz, reçete, görev ve dinamik metinleri çevirmeli', () => {
    I18n.setLang('en');
    expect(I18n.getLang()).toBe('en');
    expect(I18n.translateString('Dükkan & Operasyon')).toBe('Shop & Operations');
    expect(I18n.translateString('Genel Merkez')).toBe('Headquarters (HQ)');
    expect(I18n.translateString('Tereyağlı Özel Bursa İskender Kebap')).toBe('Sizzling Butter Bursa Iskender Kebab');
    expect(I18n.translateString('📅 Gün 12 • Yaz (Yıl 2)')).toBe('📅 Day 12 • Summer (Year 2)');
    expect(I18n.translateString('3 Şube • 45 Servis (2 Kaçan)')).toBe('3 Branches • 45 Served (2 Lost)');

    I18n.setLang('tr');
    expect(I18n.getLang()).toBe('tr');
    expect(I18n.translateString('Dükkan & Operasyon')).toBe('Dükkan & Operasyon');
  });

  it('Rapor Düzeltmeleri: Aktif şube 2. şube iken çift kira kesilmemeli, Z-Raporu tüm zincir cirosunu toplamalı ve yan_sokak_sube kaldırılmış olmalı', () => {
    expect(INVESTMENT_CATALOG.some((i) => i.id === 'yan_sokak_sube')).toBe(false);

    const engine = new GameEngine();
    const st = engine.state;
    st.initialized = true;
    st.branches = [BranchSystem.createHeadquartersBranch(st)];
    st.activeBranchId = st.branches[0].id;
    st.finance.cash = 200000;
    st.quests.maxAllowedBranches = 5;
    st.quests.completedQuestIds = ['q_t1_customers', 'q_t1_daily_rev', 'q_t1_local_rep', 'q_t1_hygiene'];
    st.reputation.cityReputations['istanbul'] = 75;
    st.reputation.countryReputation = 75;

    const dist2 = getDistrictsForProvince('istanbul')[1];
    const openRes = BranchSystem.openNewBranch(st, 'istanbul', dist2.id);
    expect(openRes.ok).toBe(true);
    const branch2 = st.branches[1];

    // 2. şubeye geçiş yap
    BranchSystem.switchActiveBranch(st, branch2.id);
    expect(st.activeBranchId).toBe(branch2.id);

    // Merkez şube (arka planda) 4000 TL ciro, aktif 2. şube 6000 TL ciro yapsın
    st.branches[0].todayRevenue = 4000;
    st.branches[0].todayIngredientCost = 1200;
    st.branches[0].todayCustomers = 30;

    st.finance.todayStats.revenue = 6000;
    st.finance.todayStats.ingredientCost = 1800;
    st.finance.todayStats.customersServed = 40;

    engine.finishDay();

    const lastEntry = st.finance.ledgerHistory[st.finance.ledgerHistory.length - 1];
    // Konsolide Z-Raporu her iki şubenin cirosunu (4000 + 6000 = 10000) ve müşterisini (30 + 40 = 70) içermeli
    expect(lastEntry.revenue).toBe(10000);
    expect(lastEntry.ingredientCost).toBe(3000);
    expect(lastEntry.customersServed).toBe(70);
  });

  it('Arka Plan Şube ROI Dengesi: 2. katı açılmış ve dekore edilmiş arka plan şubesi temel şubeden daha yüksek ciro üretmeli', () => {
    const engine = new GameEngine();
    const st = engine.state;
    st.initialized = true;
    st.branches = [BranchSystem.createHeadquartersBranch(st)];
    st.activeBranchId = st.branches[0].id;
    st.finance.cash = 300000;
    st.quests.maxAllowedBranches = 5;
    st.quests.completedQuestIds = ['q_t1_customers', 'q_t1_daily_rev', 'q_t1_local_rep', 'q_t1_hygiene', 'q_t2_open_second', 'q_t2_city_rep', 'q_t2_survive'];
    st.reputation.cityReputations['istanbul'] = 78;
    st.reputation.countryReputation = 78;

    const dists = getDistrictsForProvince('istanbul').filter((d) => d.id !== st.branches[0].districtId);
    // Aynı potansiyele sahip iki arka plan şubesi açalım
    expect(BranchSystem.openNewBranch(st, 'istanbul', dists[0].id).ok).toBe(true);
    expect(BranchSystem.openNewBranch(st, 'istanbul', dists[1].id).ok).toBe(true);

    const basicBranch = st.branches[1];
    const upgradedBranch = st.branches[2];

    // İkisinin de baz mahalle itibarını ve hijyenini eşitleyelim
    basicBranch.neighborhoodReputation = 70;
    basicBranch.hygiene = 90;
    upgradedBranch.neighborhoodReputation = 70;
    upgradedBranch.hygiene = 90;

    // 2. arka plan şubesine 2. kat (level 3), +18 koltuk ve +45 dekor yatırımı yapılmış olsun
    upgradedBranch.seatingCapacity = 24;
    upgradedBranch.decorScore = 58;
    if (upgradedBranch.snapshot) {
      upgradedBranch.snapshot.shop.level = 3;
      upgradedBranch.snapshot.shop.hasSecondFloor = true;
    }

    // 10 saatlik arka plan simülasyonu koş
    for (let h = 0; h < 10; h++) {
      BranchSystem.simulateBackgroundBranchesIntraday(st, 120);
    }

    expect(upgradedBranch.todayCustomers).toBeGreaterThan(basicBranch.todayCustomers);
    expect(upgradedBranch.todayRevenue).toBeGreaterThan(basicBranch.todayRevenue * 1.35);
  });

  it('SaveManager Performans Optimizasyonu: saveAuto 1.5s debounce ile toplu kayıt yapmalı ve flushAutoSave anında yazmalı', () => {
    const engine = new GameEngine();
    const st = engine.state;
    st.initialized = true;

    let setItemCalls = 0;
    const origSetItem = globalThis.localStorage.setItem;
    globalThis.localStorage.setItem = (k: string, v: string) => {
      setItemCalls += 1;
      origSetItem(k, v);
    };

    try {
      // Peş peşe 8 kez saveAuto çağrıldığında senkron olarak hemen localStorage'a yazmamalı
      for (let i = 0; i < 8; i++) {
        st.finance.cash = 50000 + i * 100;
        SaveManager.saveAuto(st);
      }
      expect(setItemCalls).toBe(0);

      // loadAuto veya flushAutoSave çağrıldığında tek seferde en güncel durumu yazmalı
      const loaded = SaveManager.loadAuto();
      expect(setItemCalls).toBe(1);
      expect(loaded?.finance.cash).toBe(50700);
    } finally {
      globalThis.localStorage.setItem = origSetItem;
    }
  });

  it('Geç Oyun (Holding) Yatırımları & Ulusal Gastronomi Yıldızı: 5+ şubede Ar-Ge Mutfağı ve Besi Çiftliği açılmalı, 10 gün %90+ Hijyen ve 85+ İtibar ile Altın Şiş ödülü kazanılmalı', () => {
    const engine = new GameEngine();
    const st = engine.state;
    st.initialized = true;
    st.branches = [BranchSystem.createHeadquartersBranch(st)];
    st.activeBranchId = st.branches[0].id;
    st.finance.cash = 1500000;
    st.finance.inflationIndex = 2.0; // %100 enflasyon artışı (1.0 -> 2.0)
    st.quests.maxAllowedBranches = 99;
    st.quests.completedQuestIds = [
      'q_t1_customers',
      'q_t1_daily_rev',
      'q_t1_local_rep',
      'q_t1_hygiene',
      'q_t2_open_second',
      'q_t2_city_rep',
      'q_t2_survive',
      'q_t3_three_branches',
      'q_t3_brand_rep',
      'q_t3_staff',
      'q_t4_multi_city',
      'q_t4_networth',
      'q_t5_five_branches',
      'q_t5_national_rep'
    ];
    st.reputation.countryReputation = 90;
    for (const p of TURKEY_PROVINCES) {
      st.reputation.cityReputations[p.id] = 88;
    }

    // 5 şubeden azken (1 şube) Ar-Ge Mutfağı ve Besi Çiftliği kilitli olmalı
    expect(ManagementSystem.buildRdKitchen(st).ok).toBe(false);
    expect(ManagementSystem.buildLivestockFarm(st).ok).toBe(false);

    // Toplam 5 şubeye ulaşalım
    const dists = getDistrictsForProvince('istanbul').filter((d) => d.id !== st.branches[0].districtId);
    for (let i = 0; i < 4; i++) {
      expect(BranchSystem.openNewBranch(st, 'istanbul', dists[i].id).ok).toBe(true);
    }
    expect(st.branches.length).toBe(5);

    // Besi Çiftliği öncesi dana eti maliyetini ölç (inflationIndex = 2.0)
    const beefCostBefore = engine.getIngredientUnitCost('yaprak_et');
    const suggestedPriceBefore = engine.getSuggestedPrice('tavuk_durum');

    // (a) Bölgesel Besi Çiftliği satın al -> enflasyon artışına (+1.0) karşı %50 koruma + çiftlik kesim avantajı sağlamalı
    expect(ManagementSystem.buildLivestockFarm(st).ok).toBe(true);
    expect(st.chainManagement.livestockFarmBuilt).toBe(true);
    const beefCostAfterFarm = engine.getIngredientUnitCost('yaprak_et');
    expect(beefCostAfterFarm).toBeLessThan(beefCostBefore * 0.76);

    // (b) Merkez Ar-Ge Mutfağı satın al -> önerilen satış fiyatını / kâr marjını +%14 artırmalı
    expect(ManagementSystem.buildRdKitchen(st).ok).toBe(true);
    expect(st.chainManagement.rdKitchenBuilt).toBe(true);
    const suggestedPriceAfter = engine.getSuggestedPrice('tavuk_durum');
    expect(suggestedPriceAfter).toBeGreaterThan(suggestedPriceBefore);

    // Ulusal Gastronomi Yıldızı: Tüm şubelerde 10 gün kesintisiz %90+ Hijyen ve 85+ İtibar
    for (let day = 1; day <= 10; day++) {
      for (const b of st.branches) {
        b.hygiene = 95;
        b.neighborhoodReputation = 90;
      }
      st.shop.hygiene = 95;
      st.reputation.neighborhoodReputation = 90;
      ManagementSystem.runDailyManagementCycle(st);
      if (day < 10) {
        expect(st.chainManagement.gastronomyStarAwarded).toBe(false);
        expect(st.chainManagement.gastronomyStarStreakDays).toBe(day);
      }
    }

    expect(st.chainManagement.gastronomyStarStreakDays).toBe(10);
    expect(st.chainManagement.gastronomyStarAwarded).toBe(true);
  });

  it('Mahalle Rakipleri & Esnaf Savaşları: Damping, El İlanı ve Usta Transferi rakip pazar payını eritmeli, %10 altında rakip iflas edip Mahalle Tekeli bonusu vermeli', () => {
    const engine = new GameEngine();
    const st = engine.state;
    st.initialized = true;
    st.branches = [BranchSystem.createHeadquartersBranch(st)];
    st.activeBranchId = st.branches[0].id;
    st.finance.cash = 250000;

    const hq = st.branches[0];
    hq.neighborhoodReputation = 70;
    st.shop.reputation = 70;

    // Şubede %34 pazar payı ve 70 güç ile "Meşhur Hakiki Döner" açılsın
    BranchSystem.spawnCompetitorOnBranch(st, hq.id, 'Meşhur Hakiki Döner', 34, 70);
    expect(hq.competitor).toBeDefined();
    expect(hq.competitor?.name).toBe('Meşhur Hakiki Döner');
    expect(hq.competitor?.marketShare).toBe(34);

    // (a) 3 Günlük Fiyat Kırma (Damping) ve (b) 4 Günlük El İlanı & Tadım Kampanyası başlat
    expect(BranchSystem.startCompetitorDamping(st, hq.id).ok).toBe(true);
    expect(BranchSystem.startCompetitorFlyerCampaign(st, hq.id).ok).toBe(true);

    // 1 gün sonunda Damping (-8) + El İlanı (-5) = -13 pazar payı düşmeli (34 -> 21)
    BranchSystem.updateAllCompetitorsDaily(st);
    expect(hq.competitor?.marketShare).toBe(21);

    // (c) Usta Transferi: Rakibin gücünü ve pazar payını anında yarıya indirmeli (21 -> 10)
    expect(BranchSystem.poachCompetitorHeadChef(st, hq.id).ok).toBe(true);
    expect(hq.competitor?.marketShare).toBe(10);
    expect(hq.competitor?.strength).toBe(35);

    // Ertesi gün kampanya etkisiyle %10'un altına düşüp iflas etmeli ve Mahalle Tekeli bonusu vermeli
    const repBeforeBankruptcy = hq.neighborhoodReputation;
    BranchSystem.updateAllCompetitorsDaily(st);
    expect(hq.competitor).toBeUndefined();
    expect(hq.monopolyBonusEarned).toBe(true);
    expect(hq.neighborhoodReputation).toBeGreaterThan(repBeforeBankruptcy);
  });

  it('Çıraktan Müdürlüğe & Aile Dinamikleri: Baş Usta %100 sadakatle Şube Müdürü olmalı, düşük sadakatli dış müdür ciro kaçağı oluşturmalı ve aile olayları familyHarmony etkilemeli', () => {
    const engine = new GameEngine();
    const st = engine.state;
    st.initialized = true;
    st.branches = [BranchSystem.createHeadquartersBranch(st)];
    st.activeBranchId = st.branches[0].id;
    st.finance.cash = 350000;
    st.quests.maxAllowedBranches = 5;
    st.quests.completedQuestIds = ['q_t1_customers', 'q_t1_daily_rev', 'q_t1_local_rep', 'q_t1_hygiene', 'q_t2_open_second', 'q_t2_city_rep', 'q_t2_survive'];
    st.reputation.cityReputations['istanbul'] = 80;
    st.reputation.countryReputation = 80;

    const dists = getDistrictsForProvince('istanbul').filter((d) => d.id !== st.branches[0].districtId);
    expect(BranchSystem.openNewBranch(st, 'istanbul', dists[0].id).ok).toBe(true);
    expect(BranchSystem.openNewBranch(st, 'istanbul', dists[1].id).ok).toBe(true);

    const branchHomegrown = st.branches[1];
    const branchExternal = st.branches[2];

    // Dükkana usta işe al ve tecrübesini Baş Usta seviyesine çıkar
    engine.hireStaff({
      name: 'Emektar Kemal Usta',
      role: 'usta',
      skill: 80,
      morale: 92,
      baseSalary: 28000
    });
    const staffMember = st.staff[st.staff.length - 1];
    expect(staffMember.loyalty).toBeDefined();
    expect(staffMember.rank).toBe('usta');
    staffMember.experienceDays = 15;

    // Kemal Usta'yı 2. şubeye Şube Müdürü olarak terfi ettir (%100 sadakat, homegrown)
    const promRes = ManagementSystem.promoteStaffToBranchManager(st, staffMember.id, branchHomegrown.id);
    expect(promRes.ok).toBe(true);

    const homegrownMgr = st.chainManagement.managers.find((m) => m.assignedId === branchHomegrown.id);
    expect(homegrownMgr).toBeDefined();
    expect(homegrownMgr?.loyalty).toBe(100);
    expect(homegrownMgr?.homegrown).toBe(true);

    // 3. şubeye dışarıdan düşük sadakatli (%48) müdür ata
    const extMgrId = 'mgr_ext_low_loyalty';
    st.chainManagement.managers.push({
      id: extMgrId,
      name: 'Dış Transfer Müdür',
      title: 'Dışarıdan Alınan Müdür',
      level: 'sube',
      skill: 80,
      honesty: 75,
      loyalty: 48,
      experience: 10,
      baseMonthlySalary: 32000,
      assignedId: branchExternal.id,
      status: 'aktif',
      embezzledTotal: 0
    });
    branchExternal.managerId = extMgrId;

    // Arka plan simülasyonunda kendi yetiştirdiğimiz müdürde 0 kaçak, düşük sadakatli dış müdürde gizli ciro kaçağı oluşmalı
    for (let h = 0; h < 8; h++) {
      BranchSystem.simulateBackgroundBranchesIntraday(st, 120);
    }

    const extMgr = st.chainManagement.managers.find((m) => m.id === extMgrId);
    expect(homegrownMgr?.embezzledTotal || 0).toBe(0);
    expect(extMgr?.embezzledTotal || 0).toBeGreaterThan(0);

    // Aile İlişkileri olayı: Amcaoğlu Cevahir müdürlük istediğinde kabul edilirse familyHarmony artmalı
    const prevHarmony = st.family.familyHarmony || 84;
    engine.applyEventChoice('aile_amcaoglu_mudurluk', 0);
    expect(st.family.familyHarmony).toBeGreaterThan(prevHarmony);
    expect(st.chainManagement.managers.some((m) => m.name.includes('Cevahir'))).toBe(true);
  });

  it('Oyun Uzunluğu Modları (14/30/120 Gün), Hızlı Başla, Şube Bazlı İstatistikler, Genişletilmiş Görevler, Üst Konsey & Hayat Özeti Kartı', () => {
    // 1. Hızlı Başla rastgele profil + Hızlı mod (1 yıl = 14 gün)
    const randomProfile = SetupModal.generateRandomProfile('hizli');
    const engine = new GameEngine();
    engine.startNewGame(randomProfile);

    expect(engine.state.initialized).toBe(true);
    expect(engine.state.time.gameLength).toBe('hizli');
    expect(engine.state.time.daysPerYear).toBe(14);
    const startAge = engine.state.player.age;

    // 14 gün bitince 2. yıla geçmeli ve karakter 1 yaş büyümeli
    for (let i = 0; i < 14; i++) {
      engine.finishDay();
    }
    expect(engine.state.time.year).toBe(2);
    expect(engine.state.player.age).toBe(startAge + 1);

    // 2. Normal mod (1 yıl = 30 gün) ve Uzun mod (1 yıl = 120 gün)
    expect(GameEngine.getDaysPerYearForMode('normal')).toBe(30);
    expect(GameEngine.getDaysPerYearForMode('uzun')).toBe(120);

    // 3. Her şube kendi ledgerHistory ve localNpcs verisine sahip olmalı (<3 şube)
    const st = engine.state;
    st.finance.cash = 500000;
    st.quests.maxAllowedBranches = 10;
    st.quests.completedQuestIds = QUEST_CATALOG.filter((q) => !q.isSideQuest).map((q) => q.id);
    st.reputation.countryReputation = 82;
    for (const p of TURKEY_PROVINCES) st.reputation.cityReputations[p.id] = 80;

    const hq = st.branches[0];
    const dists = getDistrictsForProvince(hq.provinceId).filter((d) => d.id !== hq.districtId);
    expect(BranchSystem.openNewBranch(st, hq.provinceId, dists[0].id).ok).toBe(true);
    expect(st.branches.length).toBe(2);

    // 1. şubede kasap ilişkisini 95 yap, 2. şubeye geçince 2. şubenin kendi yerel esnaf ilişkisi bağımsız olmalı
    st.npcs['kasap_hasan'].relation = 95;
    BranchSystem.switchActiveBranch(st, st.branches[1].id);
    expect(st.npcs['kasap_hasan'].relation).not.toBe(95);

    // Gün sonunda her iki şubenin kendi ledgerHistory dizisine ayrı kayıt düşmeli
    st.branches[0].todayRevenue = 5200;
    st.finance.todayStats.revenue = 3800;
    engine.finishDay();
    expect((st.branches[0].ledgerHistory || []).length).toBeGreaterThan(0);
    expect((st.branches[1].ledgerHistory || []).length).toBeGreaterThan(0);

    // 4. 3+ şubede Üst Sınıf Konsey protokolü (elite_et_kombina) et maliyetini düşürmeli
    st.reputation.countryReputation = 90;
    st.reputation.cityReputations[hq.provinceId] = 90;
    expect(BranchSystem.openNewBranch(st, hq.provinceId, dists[1].id).ok).toBe(true);
    expect(st.branches.length).toBe(3);
    const meatBeforeElite = engine.getIngredientUnitCost('yaprak_et');
    st.eliteNpcs!['elite_et_kombina'].hasActiveDeal = true;
    const meatAfterElite = engine.getIngredientUnitCost('yaprak_et');
    expect(meatAfterElite).toBeLessThan(meatBeforeElite);

    // 5. Çeşitlendirilmiş görev sayısı 30 olmalı
    expect(QUEST_CATALOG.length).toBe(30);

    // 6. Paylaşılabilir Hayat Özeti Kartı oyunun herhangi bir anında doğru istatistik ve metin üretmeli
    const summary = LifeSummaryModal.collectStats(engine);
    expect(summary.totalBranches).toBe(3);
    expect(summary.year).toBe(2);
    const shareText = LifeSummaryModal.buildShareText(summary);
    expect(shareText).toContain('DÖNERCİ USTA');
    expect(shareText).toContain(summary.shopName);
  });
});
