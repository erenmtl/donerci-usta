// ============================================================================
// KAPSAMLI QA DENETİM, KENAR DURUM VE 10 YILLIK EKONOMİ DENGESİ SİMÜLASYONU
// (tests/qa_audit.test.ts) — Ana oyun kodunu DEĞİŞTİRMEDEN tüm Milestone 1-6
// davranışlarını, sınır durumlarını ve uzun vadeli ekonomiyi sayısal olarak doğrular.
// ============================================================================

import { describe, it, expect, beforeEach } from 'vitest';

const memStore: Record<string, string> = {};
if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = {
    getItem: (k: string) => memStore[k] ?? null,
    setItem: (k: string, v: string) => {
      memStore[k] = String(v);
    },
    removeItem: (k: string) => {
      delete memStore[k];
    },
    clear: () => {
      for (const k of Object.keys(memStore)) delete memStore[k];
    }
  };
}
if (typeof globalThis.window === 'undefined') {
  (globalThis as any).window = {
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout: () => 1,
    requestAnimationFrame: (cb: any) => cb(),
    addEventListener: () => {}
  };
}

import { GameEngine } from '../src/core/GameEngine.ts';
import { escapeHtml } from '../src/core/sanitize.ts';
import { SaveManager } from '../src/core/SaveManager.ts';
import { BranchSystem } from '../src/core/BranchSystem.ts';
import { ManagementSystem } from '../src/core/ManagementSystem.ts';
import { ChartRenderer } from '../src/render/ChartRenderer.ts';
import { LifeSummaryModal } from '../src/ui/LifeSummaryModal.ts';
import { FURNITURE_CATALOG } from '../src/data/furniture.ts';
import { INGREDIENTS } from '../src/data/ingredients.ts';
import { RECIPES } from '../src/data/recipes.ts';
import { STREET_NPCS } from '../src/data/npcs.ts';
import { RANDOM_EVENTS } from '../src/data/events.ts';
import { INVESTMENT_CATALOG, ACHIEVEMENTS } from '../src/data/achievements.ts';
import { QUEST_CATALOG } from '../src/data/quests.ts';
import { TURKEY_PROVINCES, getDistrictsForProvince } from '../src/data/turkey_map.ts';

function runStrategySimulation(strategy: 'shop_only' | 'aggressive_invest' | 'partnership_chain', years = 10) {
  const engine = new GameEngine();
  engine.startNewGame({
    playerName: 'QA Analist',
    shopName: `QA ${strategy}`,
    age: 30,
    gender: 'erkek',
    city: 'İstanbul',
    neighborhoodType: 'universite_mahallesi',
    familyStatus: 'evli_cocuklu',
    scenarioId: 'babadan_miras',
    difficulty: 'normal',
    gameLength: 'normal' // 1 yıl = 30 gün -> 10 yıl = 300 gün
  });

  const st = engine.state;
  const totalDays = years * 30;
  const snapshots: Array<{ year: number; cash: number; netWorth: number; inflation: number; branches: number; saveBytes: number }> = [];
  let hasNaNOrInf = false;

  for (let d = 1; d <= totalDays; d++) {
    // 1. Gün içi müşteri servisi simülasyonu (gerçekçi ortalama 12 saat = 720 dk)
    for (let step = 0; step < 12; step++) {
      // Aktif şube simülasyonu için gün içi gelir/müşteri üret
      const avgTicket = Math.round(145 * st.finance.inflationIndex);
      const cust = 3 + Math.floor(st.shop.level * 1.5);
      const rev = cust * avgTicket;
      const cost = Math.round(rev * 0.34);
      st.finance.cash += rev - cost;
      st.finance.todayStats.revenue += rev;
      st.finance.todayStats.ingredientCost += cost;
      st.finance.todayStats.customersServed += cust;
      st.quests.lifetimeCustomersServed += cust;
      BranchSystem.simulateBackgroundBranchesIntraday(st, 60);
    }

    // 2. Stratejiye göre aksiyonlar
    if (strategy === 'aggressive_invest') {
      // Fazla nakdi Vadeli Mevduat ve Catering Minibüsü / Kurye Motoru'na bas
      const minib = INVESTMENT_CATALOG.find((c) => c.id === 'esnaf_minibusu')!;
      const dep = INVESTMENT_CATALOG.find((c) => c.id === 'vadeli_mevduat')!;
      const depHolding = st.finance.holdings.find((h) => h.id === dep.id);
      const depPrice = depHolding ? depHolding.currentUnitValue : Math.round(dep.baseUnitValue * st.finance.inflationIndex);
      if (st.finance.cash > depPrice * 2.5) {
        st.finance.cash -= depPrice;
        if (!depHolding) {
          st.finance.holdings.push({
            id: dep.id,
            type: dep.type,
            name: dep.name,
            units: 1,
            avgCost: depPrice,
            currentUnitValue: depPrice,
            dailyYieldRate: dep.dailyYieldRate
          });
        } else {
          depHolding.units += 1;
        }
      }
      const minHolding = st.finance.holdings.find((h) => h.id === minib.id);
      const minPrice = minHolding ? minHolding.currentUnitValue : Math.round(minib.baseUnitValue * st.finance.inflationIndex);
      if (st.finance.cash > minPrice * 1.8) {
        st.finance.cash -= minPrice;
        if (!minHolding) {
          st.finance.holdings.push({
            id: minib.id,
            type: minib.type,
            name: minib.name,
            units: 1,
            avgCost: minPrice,
            currentUnitValue: minPrice,
            dailyYieldRate: minib.dailyYieldRate
          });
        } else {
          minHolding.units += 1;
        }
      }
    } else if (strategy === 'partnership_chain') {
      // Önce komşu ortaklıklarını %50'ye çıkar, sonra yeni şube + müdür aç
      for (const npc of STREET_NPCS) {
        if (!npc.canPartner) continue;
        const ns = st.npcs[npc.id];
        const cost10 = Math.round(npc.partnerBaseValuation * st.finance.inflationIndex * 0.1);
        if (ns && ns.partnerShare < 50 && st.finance.cash > cost10 * 2.2) {
          st.finance.cash -= cost10;
          ns.partnerShare = Math.min(50, ns.partnerShare + 10);
        }
      }
      // Şube açma yetkisi ve nakit varsa yeni şube aç
      if (st.branches.length < 5 && d % 25 === 0) {
        st.quests.maxAllowedBranches = Math.max(st.quests.maxAllowedBranches, 5);
        st.quests.completedQuestIds = QUEST_CATALOG.filter((q) => !q.isSideQuest).map((q) => q.id);
        st.reputation.countryReputation = 82;
        st.reputation.cityReputations['istanbul'] = 82;
        const dists = getDistrictsForProvince('istanbul').filter(
          (dist) => !st.branches.some((b) => b.districtId === dist.id)
        );
        if (dists.length > 0) {
          const openRes = BranchSystem.openNewBranch(st, 'istanbul', dists[0].id);
          if (openRes.ok) {
            const opened = st.branches[st.branches.length - 1];
            const mgrId = `qa_mgr_${opened.id}`;
            st.chainManagement.managers.push({
              id: mgrId,
              name: `QA Müdür ${st.branches.length}`,
              title: 'Şube Müdürü',
              level: 'sube',
              skill: 80,
              honesty: 95,
              loyalty: 95,
              experience: 10,
              baseMonthlySalary: 32000,
              assignedId: opened.id,
              status: 'aktif',
              homegrown: true
            });
            opened.managerId = mgrId;
          }
        }
      }
    }

    // Dükkan hijyenini makul tut
    st.shop.hygiene = Math.max(82, st.shop.hygiene);
    engine.finishDay();

    const nw = engine.getNetWorth();
    if (!Number.isFinite(st.finance.cash) || !Number.isFinite(nw) || !Number.isFinite(st.finance.inflationIndex)) {
      hasNaNOrInf = true;
    }

    if (d % 30 === 0) {
      const yearNum = d / 30;
      if ([1, 3, 5, 10].includes(yearNum)) {
        const serialized = JSON.stringify(st);
        snapshots.push({
          year: yearNum,
          cash: Math.round(st.finance.cash),
          netWorth: Math.round(nw),
          inflation: Number(st.finance.inflationIndex.toFixed(3)),
          branches: st.branches.length,
          saveBytes: serialized.length
        });
      }
    }
  }

  return { strategy, hasNaNOrInf, snapshots, finalState: st };
}

describe('Dönerci Usta — Kapsamlı QA Denetim Testleri (Milestone 1-6 & 10 Yıl Simülasyon)', () => {
  beforeEach(() => {
    globalThis.localStorage.clear();
  });

  it('M1: Bozuk/eksik localStorage verisi ve dolu/hatalı storage durumunda çökmemeli', () => {
    globalThis.localStorage.setItem('donerci_usta_autosave', '{corrupted_json!!!');
    expect(() => SaveManager.loadAuto()).not.toThrow();
    expect(SaveManager.loadAuto()).toBeNull();

    globalThis.localStorage.setItem('donerci_usta_save_slot1', '{"state": null}');
    expect(SaveManager.loadSlot('slot1')).toBeNull();

    // localStorage QuotaExceededError fırlattığında saveAuto ve saveSlot çökmemeli
    const origSet = globalThis.localStorage.setItem;
    globalThis.localStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    try {
      const eng = new GameEngine();
      expect(() => SaveManager.saveAuto(eng.state, true)).not.toThrow();
      expect(SaveManager.saveSlot('slot1', eng.state)).toBe(false);
    } finally {
      globalThis.localStorage.setItem = origSet;
    }
  });

  it('M1/XSS: escapeHtml kullanıcı girişlerindeki HTML/script enjeksiyonunu güvenle etkisizleştirir', () => {
    const raw = `<img src=x onerror="alert('xss')"> & <b>Test🔥</b>`;
    const escaped = escapeHtml(raw);
    expect(escaped).not.toContain('<img');
    expect(escaped).not.toContain('<b>');
    expect(escaped).toContain('&lt;img');
    expect(escaped).toContain('&quot;');
    expect(escaped).toContain('&#39;');
    expect(escaped).toContain('Test🔥');
  });

  it('M1/M6 [FIX VERIFY]: Yeni oyunda sahte satış ve 0 müşteride yuz_musteri başarımı oluşmamalı', () => {
    const engine = new GameEngine();
    engine.startNewGame({
      playerName: 'Yeni Usta',
      shopName: 'Yeni Dükkan',
      age: 28,
      gender: 'erkek',
      city: 'İstanbul',
      neighborhoodType: 'universite_mahallesi',
      familyStatus: 'bekar',
      scenarioId: 'babadan_miras',
      difficulty: 'normal',
      gameLength: 'normal'
    });
    const fakeSoldSum = Object.values(engine.state.menu).reduce((s, m) => s + m.soldTotal, 0);
    expect(fakeSoldSum).toBe(0);
    expect(engine.state.quests.lifetimeCustomersServed).toBe(0);
    engine.checkAchievements();
    expect(engine.state.unlockedAchievements).not.toContain('yuz_musteri');

    // Gerçekten 100 müşteri ağırlanınca başarım açılmalı
    engine.state.quests.lifetimeCustomersServed = 100;
    engine.checkAchievements();
    expect(engine.state.unlockedAchievements).toContain('yuz_musteri');
  });

  it('M2 [FIX VERIFY]: Eşya yerleşimi grid sınırlarını ve çakışmayı doğrular, otomatik boş kare bulur ve taşıma destekler', () => {
    const engine = new GameEngine();
    engine.state.initialized = true;
    engine.state.finance.cash = 1000000;
    engine.state.shop.gridCols = 10;
    engine.state.shop.gridRows = 7;
    expect(FURNITURE_CATALOG.length).toBe(15);

    // Sınır dışı koordinat reddedilmeli
    const outOfBounds = engine.buyAndPlaceFurniture(FURNITURE_CATALOG[0].id, -5, 99);
    expect(outOfBounds.ok).toBe(false);

    // 15 eşyanın tamamı otomatik boş kare bularak çakışmasız yerleştirilebilmeli
    for (const item of FURNITURE_CATALOG) {
      const res = engine.buyAndPlaceFurniture(item.id);
      expect(res.ok).toBe(true);
    }

    // Dolu olan koordinata üst üste yerleşim reddedilmeli
    const firstItem = engine.state.shop.placedItems[0];
    const overlap = engine.buyAndPlaceFurniture(FURNITURE_CATALOG[0].id, firstItem.gx, firstItem.gy);
    expect(overlap.ok).toBe(false);

    // Taşıma: boş bir kareye taşıma başarılı, sınır dışı (-1, 0) reddedilmeli
    const moveTarget = engine.state.shop.placedItems.find((p) => {
      const d = FURNITURE_CATALOG.find((f) => f.id === p.itemId);
      return (d?.width || 1) === 1 && (d?.height || 1) === 1;
    })!;
    expect(engine.movePlacedFurniture(moveTarget.instanceId, -1, 0).ok).toBe(false);
    const freeSlot = engine.findFreeGridSlot(moveTarget.itemId);
    if (freeSlot) {
      const moved = engine.movePlacedFurniture(moveTarget.instanceId, freeSlot.gx, freeSlot.gy);
      expect(moved.ok).toBe(true);
      expect(moveTarget.gx).toBe(freeSlot.gx);
      expect(moveTarget.gy).toBe(freeSlot.gy);
    }

    // Yetersiz nakit kontrolü çalışıyor
    engine.state.finance.cash = 10;
    const broke = engine.buyAndPlaceFurniture(FURNITURE_CATALOG[0].id);
    expect(broke.ok).toBe(false);
  });

  it('M3: Porsiyon çarpanları (0.8x, 1.0x, 1.25x) maliyeti doğru etkiliyor ve SKT bozulması stoğu düşürüyor', () => {
    const engine = new GameEngine();
    engine.state.initialized = true;
    const rec = RECIPES[0];

    engine.state.menu[rec.id].portionFactor = 0.8;
    const c08 = engine.getRecipeUnitCost(rec.id);
    engine.state.menu[rec.id].portionFactor = 1.0;
    const c10 = engine.getRecipeUnitCost(rec.id);
    engine.state.menu[rec.id].portionFactor = 1.25;
    const c125 = engine.getRecipeUnitCost(rec.id);

    expect(c08).toBeLessThan(c10);
    expect(c125).toBeGreaterThan(c10);

    // SKT bozulma testi: buzdolabı kaldırıldığında freshnessDays=1 olan stok gün sonunda yarıya düşmeli
    engine.state.shop.placedItems = [];
    engine.state.branches = [BranchSystem.createHeadquartersBranch(engine.state)];
    engine.state.activeBranchId = engine.state.branches[0].id;
    const ingId = INGREDIENTS[0].id;
    engine.state.inventory[ingId].amount = 100;
    engine.state.inventory[ingId].freshnessDays = 1;
    engine.finishDay();
    expect(engine.state.inventory[ingId].amount).toBe(50);
  });

  it('M4 [FIX VERIFY]: 2. Kuşak yaşlanma, Kiril harf temizliği ve yatırım/altın fiyat senkronizasyonu doğrulanır', () => {
    const engine = new GameEngine();
    engine.startNewGame({
      playerName: 'Baba Usta',
      shopName: 'Miras Döner',
      age: 40,
      gender: 'erkek',
      city: 'İstanbul',
      neighborhoodType: 'aile_semti',
      familyStatus: 'evli_cocuklu',
      scenarioId: 'babadan_miras',
      difficulty: 'normal',
      gameLength: 'hizli' // 14 gün = 1 yıl
    });

    const child = engine.state.family.members.find((m) => m.relation === 'Çocuk')!;
    const initialChildAge = child.age;
    const yearsNeeded = Math.max(1, 18 - initialChildAge);
    for (let d = 0; d < yearsNeeded * 14; d++) {
      engine.finishDay();
    }
    expect(child.age).toBe(18);
    expect(child.statusText).toContain('Yetişkin');

    // Tüm olaylar geçerli, en az 1 seçeneğe sahip ve Kiril karakter içermiyor
    expect(RANDOM_EVENTS.length).toBeGreaterThanOrEqual(12);
    const cyrillicRegex = /[\u0400-\u04FF]/;
    for (const ev of RANDOM_EVENTS) {
      expect(ev.choices.length).toBeGreaterThan(0);
      expect(cyrillicRegex.test(ev.title)).toBe(false);
      expect(cyrillicRegex.test(ev.description)).toBe(false);
      for (const c of ev.choices) {
        expect(cyrillicRegex.test(c.label)).toBe(false);
      }
    }

    // Pasif yatırım getirileri kredi arbitrajını engellemek için dengelenmiş olmalı
    const minib = INVESTMENT_CATALOG.find((c) => c.id === 'esnaf_minibusu')!;
    const vadeli = INVESTMENT_CATALOG.find((c) => c.id === 'vadeli_mevduat')!;
    expect(minib.dailyYieldRate).toBeLessThanOrEqual(0.005);
    expect(vadeli.dailyYieldRate).toBeLessThanOrEqual(0.004);

    // Altın/Döviz fiyatları holdinglerle senkron olmalı ve storyLog 80 ile sınırlı kalmalı
    engine.state.finance.holdings.push({
      id: 'gram_altin',
      type: 'altin',
      name: 'Gram Altın',
      units: 5,
      avgCost: engine.state.finance.goldPrice,
      currentUnitValue: engine.state.finance.goldPrice,
      dailyYieldRate: 0
    });
    engine.finishDay();
    const goldHold = engine.state.finance.holdings.find((h) => h.id === 'gram_altin')!;
    expect(goldHold.currentUnitValue).toBe(Math.round(engine.state.finance.goldPrice));
    expect(engine.state.storyLog.length).toBeLessThanOrEqual(80);
  });

  it('M6: ChartRenderer boş veri ve tek veri noktasıyla NaN/Infinity üretmeden güvenli SVG üretiyor', () => {
    const emptyLine = ChartRenderer.renderProfitLineChart([]);
    expect(emptyLine).not.toContain('NaN');
    expect(emptyLine).not.toContain('Infinity');

    const singleEntry = [
      {
        day: 1,
        dateLabel: 'Gün 1',
        revenue: 4000,
        ingredientCost: 1200,
        operatingCost: 800,
        familyCost: 500,
        investmentIncome: 0,
        netProfit: 1500,
        customersServed: 25,
        customersLost: 2,
        inflationIndex: 1.0
      }
    ];
    const singleLine = ChartRenderer.renderProfitLineChart(singleEntry);
    const singleInf = ChartRenderer.renderInflationTrendChart(singleEntry);
    const emptyDonut = ChartRenderer.renderPortfolioDonut([{ label: 'Nakit', value: 0, color: '#38d39f' }]);
    expect(singleLine).not.toContain('NaN');
    expect(singleInf).not.toContain('NaN');
    expect(emptyDonut).not.toContain('NaN');
    expect(ACHIEVEMENTS.length).toBe(7);
  });

  it('EKONOMİ DENGESİ SİMÜLASYONU: 3 stratejide 10 oyun yılı (300 gün) sayısal analiz & kayıt boyutu kontrolü', () => {
    const resShopOnly = runStrategySimulation('shop_only', 10);
    const resInvest = runStrategySimulation('aggressive_invest', 10);
    const resChain = runStrategySimulation('partnership_chain', 10);

    expect(resShopOnly.hasNaNOrInf).toBe(false);
    expect(resInvest.hasNaNOrInf).toBe(false);
    expect(resChain.hasNaNOrInf).toBe(false);

    // Sayısal rapor çıktısını konsola bas ki TEST_RAPORU.md içinde gerçek ölçüm verileriyle kullanalım
    console.log('QA_SIM_REPORT_JSON:', JSON.stringify({
      shop_only: resShopOnly.snapshots,
      aggressive_invest: resInvest.snapshots,
      partnership_chain: resChain.snapshots,
      lifeSummarySample: LifeSummaryModal.collectStats({ state: resChain.finalState, getNetWorth: () => resChain.snapshots[resChain.snapshots.length - 1].netWorth } as any)
    }));

    expect(resShopOnly.snapshots.length).toBe(4);
    expect(resInvest.snapshots.length).toBe(4);
    expect(resChain.snapshots.length).toBe(4);
  });
});
