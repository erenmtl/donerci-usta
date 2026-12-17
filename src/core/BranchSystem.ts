// ============================================================================
// ÇOKLU ŞUBE, BAYİLİK (FRANCHISE) VE TÜRKİYE GENİŞLEME SİSTEMİ (BranchSystem.ts)
// ============================================================================

import type { GameState, BranchState, IngredientStock, MenuItemState, HourlyPoint, CustomerType } from '../types/index.ts';
import { TURKEY_PROVINCES, getDistrictsForProvince, type DistrictDef } from '../data/turkey_map.ts';
import { EXPANSION_CONFIG, QUEST_CATALOG } from '../data/quests.ts';
import {
  MANAGEMENT_CONFIG,
  REGIONAL_CULTURE_MODIFIERS,
  LOCAL_RIVAL_CHAINS,
  NEIGHBORHOOD_COMPETITOR_NAMES
} from '../data/management.ts';
import { INGREDIENTS } from '../data/ingredients.ts';
import { RECIPES } from '../data/recipes.ts';
import { STREET_NPCS, createInitialNpcStateMap } from '../data/npcs.ts';
import { ReputationSystem } from './ReputationSystem.ts';
import { bus } from './EventBus.ts';

export class BranchSystem {
  public static createEmptyHourlyStats(): HourlyPoint[] {
    return [
      { hourLabel: '08:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '10:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '12:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '14:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '16:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '18:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '20:00', revenue: 0, cost: 0, customers: 0 },
      { hourLabel: '22:00', revenue: 0, cost: 0, customers: 0 }
    ];
  }

  public static createEmptyCustomerTypeStats(): Record<CustomerType, number> {
    return { ogrenci: 0, isci: 0, aile: 0, turist: 0, esnaf: 0 };
  }

  /**
   * Faz 0.3: Türkçe karakter normalizasyonu ile 81 ilin tamamını TURKEY_PROVINCES üzerinden eşler.
   */
  public static normalizeTr(str: string): string {
    return (str || '')
      .trim()
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/ı/g, 'i')
      .replace(/Ğ/g, 'g')
      .replace(/ğ/g, 'g')
      .replace(/Ü/g, 'u')
      .replace(/ü/g, 'u')
      .replace(/Ş/g, 's')
      .replace(/ş/g, 's')
      .replace(/Ö/g, 'o')
      .replace(/ö/g, 'o')
      .replace(/Ç/g, 'c')
      .replace(/ç/g, 'c')
      .toLowerCase();
  }

  public static cityToProvinceId(cityName: string): string {
    if (!cityName) return 'istanbul';
    const norm = this.normalizeTr(cityName);
    const matched = TURKEY_PROVINCES.find(
      (p) => p.id === norm || this.normalizeTr(p.name) === norm || p.plate === norm
    );
    if (matched) return matched.id;
    const partial = TURKEY_PROVINCES.find(
      (p) => this.normalizeTr(p.name).includes(norm) || norm.includes(p.id)
    );
    return partial ? partial.id : 'istanbul';
  }

  /**
   * Faz 0.1: Yeni açılan şube merkezin 2. katını, kaldırım iznini ve eşyalarını bedava kopyalamaz;
   * temel başlangıç dükkanıyla (6x5 grid, seviye 1, 2. katsız, izinsiz, temel tezgah/ocak/masa) başlar.
   */
  public static createStarterBranchShopSnapshot(branchName: string, initialRep: number): GameState['shop'] {
    return {
      name: branchName,
      level: 1,
      gridCols: MANAGEMENT_CONFIG.starterBranchGridCols,
      gridRows: MANAGEMENT_CONFIG.starterBranchGridRows,
      hasSidewalkPermit: false,
      hasSecondFloor: false,
      onlineDeliveryEnabled: false,
      onlineCommissionRate: 0.18,
      autoOrderIngredients: true,
      wallColor: 'krem_siva',
      floorStyle: 'klasik_karo',
      hygiene: 90,
      reputation: initialRep,
      decorScore: MANAGEMENT_CONFIG.starterBranchDecorScore,
      seatingCapacity: 6,
      speedBonus: 12,
      donerRollKg: 25,
      donerMaxKg: 25,
      donerCookLevel: 92,
      autoRestockDoner: true,
      trafficMultiplier: 1.0,
      trafficReason: 'Normal Sokak Akışı (%100)',
      placedItems: [
        { instanceId: 'br_ocak_' + Date.now(), itemId: 'doner_ocagi_standart', gx: 1, gy: 0, condition: 100 },
        { instanceId: 'br_tezgah_' + Date.now(), itemId: 'mermer_tezgah', gx: 2, gy: 0, condition: 100 },
        { instanceId: 'br_kasa_' + Date.now(), itemId: 'kasa_pos', gx: 4, gy: 0, condition: 100 },
        { instanceId: 'br_dolap_' + Date.now(), itemId: 'endustriyel_buzdolabi', gx: 0, gy: 0, condition: 100 },
        { instanceId: 'br_masa1_' + Date.now(), itemId: 'tabureli_masa', gx: 1, gy: 2, condition: 100 },
        { instanceId: 'br_masa2_' + Date.now(), itemId: 'aile_masasi_4', gx: 3, gy: 2, condition: 100 }
      ]
    };
  }

  /**
   * Faz 0.5: Yeni şubenin başlangıç mahalle itibarı şehirdeki marka bilinirliğine ve şehir itibarına bağlıdır.
   * O şehirde zaten şubemiz varsa şehir itibarı + şube bonusu ile daha yüksek, yeni şehirse daha düşük başlar.
   */
  public static calculateInitialNeighborhoodReputation(state: GameState, provinceId: string): number {
    const existingBranchesInCity = (state.branches || []).filter((b) => b.provinceId === provinceId).length;
    const countryRep = state.reputation?.countryReputation || 54;
    const cityRep = state.reputation?.cityReputations?.[provinceId];

    if (existingBranchesInCity > 0 && typeof cityRep === 'number') {
      const fromCity =
        cityRep * MANAGEMENT_CONFIG.existingCityRepWeight +
        countryRep * 0.18 +
        existingBranchesInCity * MANAGEMENT_CONFIG.existingCityBranchBonusPerBranch;
      return Math.max(48, Math.min(MANAGEMENT_CONFIG.maxInitialNeighborhoodRep, Math.round(fromCity)));
    }

    // İlk kez girilen yeni bir şehir: ülke markasının kısmi etkisiyle daha mütevazı başlar
    const knownCityRep = typeof cityRep === 'number' ? (cityRep - 50) * 0.25 : 0;
    const newCityRep =
      MANAGEMENT_CONFIG.newCityBaseNeighborhoodRep +
      countryRep * MANAGEMENT_CONFIG.newCityCountryRepWeight +
      knownCityRep;
    return Math.max(40, Math.min(72, Math.round(newCityRep)));
  }

  public static createHeadquartersBranch(state: GameState): BranchState {
    const provId = this.cityToProvinceId(state.player.city);
    const prov = TURKEY_PROVINCES.find((p) => p.id === provId) || TURKEY_PROVINCES[0];
    const districts = getDistrictsForProvince(provId);
    const matchedDist =
      districts.find((d) => d.neighborhoodType === state.player.neighborhoodType) || districts[0];
    const inf = state.finance?.inflationIndex || 1.0;

    return {
      id: 'branch_hq',
      name: `${state.shop.name} (${matchedDist.name} Merkez)`,
      provinceId: prov.id,
      provinceName: prov.name,
      districtId: matchedDist.id,
      districtName: matchedDist.name,
      neighborhoodType: matchedDist.neighborhoodType,
      isHeadquarters: true,
      isFranchise: false,
      regionName: prov.region,
      neighborhoodReputation: Math.round(state.shop.reputation),
      hygiene: Math.round(state.shop.hygiene),
      decorScore: state.shop.decorScore,
      seatingCapacity: state.shop.seatingCapacity,
      dailyRentBase: matchedDist.dailyRentBase,
      logisticsMultiplier: 1.0,
      openingCostPaid: Math.round(MANAGEMENT_CONFIG.hqOpeningCostBase * inf),
      staffCount: state.staff.length,
      stockHealthPct: 95,
      todayRevenue: state.finance.todayStats.revenue,
      todayIngredientCost: state.finance.todayStats.ingredientCost,
      todayRentAndTax: 0,
      todayLogisticsCost: 0,
      todayStaffCost: 0,
      todayNetProfit: state.finance.todayStats.revenue - state.finance.todayStats.ingredientCost,
      todayCustomers: state.finance.todayStats.customersServed,
      totalCumulativeProfit: Math.round(MANAGEMENT_CONFIG.hqInitialCumulativeProfitBase * inf),
      totalRevenue: state.finance.todayStats.revenue,
      totalCustomersServed: state.finance.todayStats.customersServed,
      bestDayRevenue: state.finance.todayStats.revenue,
      daysOpen: 1,
      ledgerHistory: [],
      hourlyStats: this.createEmptyHourlyStats(),
      customerTypeStats: { ...(state.finance?.todayStats?.byCustomerType || this.createEmptyCustomerTypeStats()) },
      localNpcs: state.npcs ? JSON.parse(JSON.stringify(state.npcs)) : createInitialNpcStateMap(STREET_NPCS, 55, 0)
    };
  }

  /**
   * Aktif şubenin verilerini BranchState içine kaydeder.
   */
  public static saveActiveToBranch(state: GameState): void {
    const active = state.branches?.find((b) => b.id === state.activeBranchId);
    if (!active) return;

    active.neighborhoodReputation = Math.round(state.shop.reputation);
    active.hygiene = Math.round(state.shop.hygiene);
    active.decorScore = state.shop.decorScore;
    active.seatingCapacity = state.shop.seatingCapacity;
    active.staffCount = state.staff.length;
    active.todayRevenue = state.finance.todayStats.revenue;
    active.todayIngredientCost = state.finance.todayStats.ingredientCost;
    active.todayCustomers = state.finance.todayStats.customersServed;
    active.hourlyStats = JSON.parse(JSON.stringify(state.finance.hourlyStats || this.createEmptyHourlyStats()));
    active.customerTypeStats = { ...(state.finance.todayStats.byCustomerType || this.createEmptyCustomerTypeStats()) };
    if (state.npcs) {
      active.localNpcs = JSON.parse(JSON.stringify(state.npcs));
    }

    // Stok doluluk yüzdesi
    let stockSum = 0;
    for (const ing of INGREDIENTS) {
      const amt = state.inventory[ing.id]?.amount || 0;
      stockSum += Math.min(100, (amt / ing.startingStock) * 100);
    }
    active.stockHealthPct = Math.round(stockSum / INGREDIENTS.length);

    active.snapshot = {
      shop: JSON.parse(JSON.stringify(state.shop)),
      inventory: JSON.parse(JSON.stringify(state.inventory)),
      staff: JSON.parse(JSON.stringify(state.staff)),
      menu: JSON.parse(JSON.stringify(state.menu)),
      npcs: state.npcs ? JSON.parse(JSON.stringify(state.npcs)) : undefined,
      streetFeed: JSON.parse(JSON.stringify(state.streetFeed || []))
    };
  }

  /**
   * Oyuncunun yönetim ekranını seçilen şubeye geçirir (Bayiler doğrudan mikro yönetilemez, denetlenir).
   */
  public static switchActiveBranch(state: GameState, targetBranchId: string): boolean {
    if (state.activeBranchId === targetBranchId) return true;
    const target = state.branches.find((b) => b.id === targetBranchId);
    if (!target) return false;

    if (target.isFranchise) {
      bus.emit('toast:show', {
        title: `◆ Bayilik Şubesi (${target.districtName})`,
        text: `Bu lokasyon bağımsız bir Franchise bayisidir. Günlük operasyonunu bayi yürütür; Genel Merkez veya Harita üzerinden denetleyebilirsiniz.`,
        type: 'warning'
      });
      return false;
    }

    // Önce mevcut şubenin durumunu kaydet
    this.saveActiveToBranch(state);

    // Hedef şubeyi aktif yap
    state.activeBranchId = target.id;
    state.player.city = target.provinceName;
    state.player.neighborhoodType = target.neighborhoodType;

    if (target.snapshot) {
      state.shop = JSON.parse(JSON.stringify(target.snapshot.shop));
      state.inventory = JSON.parse(JSON.stringify(target.snapshot.inventory));
      state.staff = JSON.parse(JSON.stringify(target.snapshot.staff));
      state.menu = JSON.parse(JSON.stringify(target.snapshot.menu));
      if (target.snapshot.npcs) {
        state.npcs = JSON.parse(JSON.stringify(target.snapshot.npcs));
      } else if (target.localNpcs) {
        state.npcs = JSON.parse(JSON.stringify(target.localNpcs));
      }
      if (target.snapshot.streetFeed) {
        state.streetFeed = JSON.parse(JSON.stringify(target.snapshot.streetFeed));
      }
    } else if (target.localNpcs) {
      state.npcs = JSON.parse(JSON.stringify(target.localNpcs));
    }

    state.shop.name = target.name;
    state.shop.reputation = target.neighborhoodReputation;
    state.shop.hygiene = target.hygiene;
    state.shop.seatingCapacity = target.seatingCapacity;
    state.shop.decorScore = target.decorScore;
    state.finance.todayStats.revenue = target.todayRevenue;
    state.finance.todayStats.ingredientCost = target.todayIngredientCost;
    state.finance.todayStats.customersServed = target.todayCustomers;

    ReputationSystem.syncReputations(state);
    bus.emit('toast:show', {
      title: `🏪 Şube Yönetimi Değiştirildi`,
      text: `Şu an "${target.name}" (${target.provinceName} / ${target.districtName}) şubesini yönetiyorsunuz.`,
      type: 'info'
    });
    bus.emit('state:updated', state);
    return true;
  }

  /**
   * Bir ilçede yeni şube veya bayilik açmak için gereken koşulları ve maliyet dökümünü hesaplar.
   */
  public static evaluateDistrictOpening(state: GameState, provinceId: string, district: DistrictDef) {
    const prov = TURKEY_PROVINCES.find((p) => p.id === provinceId) || TURKEY_PROVINCES[0];
    const inf = state.finance.inflationIndex;
    const realEstateDealMult =
      (state.npcs['emlakci_murat']?.hasActiveDeal ? 0.85 : 1.0) *
      (state.eliteNpcs?.['elite_avm_ceo']?.hasActiveDeal ? 0.82 : 1.0);

    const alreadyOpen = state.branches.some((b) => b.districtId === district.id);
    const openingCost = Math.round(district.openingCostBase * inf * realEstateDealMult);
    const dailyRent = Math.round(district.dailyRentBase * inf * (state.eliteNpcs?.['elite_belediye']?.hasActiveDeal ? 0.85 : 1.0));

    // Lojistik çarpanı: Merkez depo varsa soğuk zincir indirimi uygulanır
    const hqProvId = state.branches[0]?.provinceId || 'istanbul';
    const isSameProvince = hqProvId === provinceId;
    const warehouse = state.chainManagement?.warehouse;
    const warehouseColdReduction = warehouse?.built ? warehouse.coldChainReductionPct : 0;

    const rawLogisticsMult = isSameProvince ? 1.05 : prov.logisticsDistanceFactor;
    const logisticsMultiplier = Number(
      Math.max(1.0, 1 + (rawLogisticsMult - 1) * (1 - warehouseColdReduction)).toFixed(2)
    );
    const estDailyLogistics = Math.round(
      (isSameProvince ? 180 : 380 * logisticsMultiplier) * inf
    );

    // Şube sayısı arttıkça binen holding yönetim yükü
    const nextBranchIndex = state.branches.length + 1;
    const estHoldingOverhead = Math.round(
      EXPANSION_CONFIG.holdingOverheadPerBranch *
        nextBranchIndex *
        (1 + (nextBranchIndex - 1) * EXPANSION_CONFIG.branchComplexityMultiplier) *
        inf
    );

    // Koşul 1: Görev Kademesi & Maksimum Şube Hakkı
    const tierQuests = QUEST_CATALOG.filter((q) => q.tier === district.requiredQuestTier);
    const isQuestTierCompleted = tierQuests.every((q) => state.quests.completedQuestIds.includes(q.id));
    const hasBranchSlot = state.branches.length < state.quests.maxAllowedBranches;

    // Koşul 2: Minimum Şehir & Ülke İtibarı
    const cityRep = Math.round(state.reputation.cityReputations[provinceId] || 50);
    const countryRep = Math.round(state.reputation.countryReputation || 54);
    const meetsCityRep = cityRep >= district.minCityRep;
    const meetsCountryRep = countryRep >= district.minCountryRep;

    // Koşul 3: Yeterli Nakit Para
    const hasEnoughCash = state.finance.cash >= openingCost;

    // Faz 0.5: Tahmini başlangıç mahalle itibarı
    const estimatedInitialRep = this.calculateInitialNeighborhoodReputation(state, provinceId);

    // Faz 5: Bayilik (Franchise) verilebilir mi?
    const chamberFranchiseBoost = state.eliteNpcs?.['elite_ticaret_odasi']?.hasActiveDeal ? 1.2 : 1.0;
    const franchiseUpfrontFee = Math.round(openingCost * MANAGEMENT_CONFIG.franchiseUpfrontFeeRatio * chamberFranchiseBoost);
    const canGrantFranchise =
      !alreadyOpen &&
      state.branches.length >= MANAGEMENT_CONFIG.franchiseMinBranchesRequired &&
      countryRep >= Math.max(MANAGEMENT_CONFIG.franchiseMinCountryRep, district.minCountryRep) &&
      hasBranchSlot;

    const canOpen =
      !alreadyOpen &&
      isQuestTierCompleted &&
      hasBranchSlot &&
      meetsCityRep &&
      meetsCountryRep &&
      hasEnoughCash;

    const reasons: string[] = [];
    if (alreadyOpen) reasons.push('Bu ilçede zaten aktif bir şubeniz veya bayiniz bulunuyor.');
    if (!isQuestTierCompleted) reasons.push(`Kademe ${district.requiredQuestTier} görev setinin tamamlanması gerekiyor.`);
    if (!hasBranchSlot) reasons.push(`Mevcut şube açma limitiniz (${state.quests.maxAllowedBranches} Şube) dolu. Yeni görev kademesini tamamlayın.`);
    if (!meetsCityRep) reasons.push(`${prov.name} Şehir İtibarı en az ${district.minCityRep} olmalı (Şu an: ${cityRep}).`);
    if (!meetsCountryRep) reasons.push(`Türkiye Marka İtibarı en az ${district.minCountryRep} olmalı (Şu an: ${countryRep}).`);
    if (!hasEnoughCash) reasons.push(`Yetersiz nakit! (${openingCost.toLocaleString('tr-TR')} ₺ gerekli).`);

    return {
      canOpen,
      alreadyOpen,
      openingCost,
      dailyRent,
      logisticsMultiplier,
      estDailyLogistics,
      estHoldingOverhead,
      isQuestTierCompleted,
      hasBranchSlot,
      meetsCityRep,
      meetsCountryRep,
      hasEnoughCash,
      cityRep,
      countryRep,
      estimatedInitialRep,
      canGrantFranchise,
      franchiseUpfrontFee,
      franchiseRoyaltyPct: MANAGEMENT_CONFIG.franchiseDefaultRoyaltyPct,
      reasons
    };
  }

  /**
   * Seçilen il ve ilçede yeni öz şube açar (Faz 0 düzeltmeleriyle).
   */
  public static openNewBranch(state: GameState, provinceId: string, districtId: string): { ok: boolean; msg: string } {
    const districts = getDistrictsForProvince(provinceId);
    const district = districts.find((d) => d.id === districtId);
    const prov = TURKEY_PROVINCES.find((p) => p.id === provinceId);
    if (!district || !prov) {
      return { ok: false, msg: 'Lokasyon bilgisi bulunamadı.' };
    }

    const check = this.evaluateDistrictOpening(state, provinceId, district);
    if (!check.canOpen) {
      return { ok: false, msg: check.reasons[0] || 'Şube açma koşulları sağlanmıyor.' };
    }

    // Mevcut şubenin durumunu kaydet
    this.saveActiveToBranch(state);

    // Açılış masrafını kasadan düş
    state.finance.cash -= check.openingCost;
    state.finance.todayStats.operatingCost += check.openingCost;

    // Yeni şube için başlangıç stoku ve menü kopyası oluştur
    const newInv: Record<string, IngredientStock> = {};
    const effectiveTier = state.chainManagement?.chainPolicy?.supplierTier || 'standart';
    for (const ing of INGREDIENTS) {
      newInv[ing.id] = {
        ingredientId: ing.id,
        amount: Math.round(ing.startingStock * 0.8),
        freshnessDays: ing.shelfLifeDays,
        supplierTier: effectiveTier
      };
    }

    const newMenu: Record<string, MenuItemState> = {};
    for (const rec of RECIPES) {
      newMenu[rec.id] = {
        recipeId: rec.id,
        active: state.menu[rec.id]?.active ?? true,
        price: state.menu[rec.id]?.price || Math.round(rec.baseSuggestedPrice * state.finance.inflationIndex),
        portionFactor: 1.0,
        soldToday: 0,
        soldTotal: 0
      };
    }

    const baseName = state.branches[0]?.name.split('(')[0].trim() || 'Meşhur Dönerci';
    const branchLabel = `${baseName} (${prov.name} - ${district.name})`;
    const initialNeighborhoodRep = check.estimatedInitialRep;
    const starterShop = this.createStarterBranchShopSnapshot(branchLabel, initialNeighborhoodRep);
    const chefBaseSalary = MANAGEMENT_CONFIG.baseChefMonthlySalary;

    const newBranchId = `branch_${provinceId}_${district.id}_${Date.now()}`;
    const branchLocalNpcs = createInitialNpcStateMap(STREET_NPCS, 52, state.branches.length + 1);
    const branchStreetFeed = [
      {
        id: 'sf_br_init_' + Date.now(),
        timeLabel: '08:30',
        speaker: `${district.name} Komşu Esnafı`,
        role: `${prov.name} / ${district.name}`,
        text: `${district.name} sokağımıza hoş geldiniz ustam! Yeni şubeniz hayırlı, kazancınız bol olsun.`,
        impactLabel: 'Yeni Şube Açılışı',
        tone: 'good' as const
      }
    ];
    const newBranch: BranchState = {
      id: newBranchId,
      name: branchLabel,
      provinceId: prov.id,
      provinceName: prov.name,
      districtId: district.id,
      districtName: district.name,
      neighborhoodType: district.neighborhoodType,
      isHeadquarters: false,
      isFranchise: false,
      regionName: prov.region,
      neighborhoodReputation: initialNeighborhoodRep,
      hygiene: starterShop.hygiene,
      decorScore: starterShop.decorScore,
      seatingCapacity: starterShop.seatingCapacity,
      dailyRentBase: district.dailyRentBase,
      logisticsMultiplier: check.logisticsMultiplier,
      openingCostPaid: check.openingCost,
      staffCount: 1,
      stockHealthPct: 88,
      todayRevenue: 0,
      todayIngredientCost: 0,
      todayRentAndTax: 0,
      todayLogisticsCost: 0,
      todayStaffCost: 0,
      todayNetProfit: 0,
      todayCustomers: 0,
      totalCumulativeProfit: 0,
      totalRevenue: 0,
      totalCustomersServed: 0,
      bestDayRevenue: 0,
      daysOpen: 1,
      ledgerHistory: [],
      hourlyStats: this.createEmptyHourlyStats(),
      customerTypeStats: this.createEmptyCustomerTypeStats(),
      localNpcs: branchLocalNpcs,
      snapshot: {
        shop: starterShop,
        inventory: newInv,
        staff: [
          {
            id: 'staff_br_' + Date.now(),
            name: `${district.name} Şube Ustası`,
            role: 'usta',
            rank: 'usta',
            loyalty: 85,
            skill: 72,
            morale: 88,
            baseSalary: chefBaseSalary,
            experienceDays: 1
          }
        ],
        menu: newMenu,
        npcs: JSON.parse(JSON.stringify(branchLocalNpcs)),
        streetFeed: branchStreetFeed
      }
    };

    state.branches.push(newBranch);
    state.storyLog.push({
      day: state.time.day,
      title: `🏪 Yeni Şube Açıldı: ${newBranch.name}!`,
      text: `${prov.name} / ${district.name} lokasyonunda ${state.branches.length}. şubenin ocağı yakıldı! (Başlangıç Mahalle İtibarı: ${initialNeighborhoodRep})`
    });

    ReputationSystem.syncReputations(state);
    bus.emit('toast:show', {
      title: `🎉 Yeni Şube Açıldı: ${district.name}!`,
      text: `${prov.name} - ${district.name} şubeniz hizmete girdi! Başlangıç Mahalle İtibarı: ${initialNeighborhoodRep}.`,
      type: 'success'
    });
    bus.emit('state:updated', state);
    return { ok: true, msg: `${newBranch.name} başarıyla açıldı!` };
  }

  /**
   * Faz 5: Seçilen ilçede kendi şubeni açmak yerine Girişimciye İsim Hakkı (Franchise / Bayilik) verir.
   * Peşin isim hakkı bedeli kasaya girer + günlük cirodan %10 royalty alınır, kira/maaş/yatırım masrafı yoktur.
   */
  public static grantFranchiseBranch(state: GameState, provinceId: string, districtId: string): { ok: boolean; msg: string } {
    const districts = getDistrictsForProvince(provinceId);
    const district = districts.find((d) => d.id === districtId);
    const prov = TURKEY_PROVINCES.find((p) => p.id === provinceId);
    if (!district || !prov) {
      return { ok: false, msg: 'Lokasyon bilgisi bulunamadı.' };
    }

    const check = this.evaluateDistrictOpening(state, provinceId, district);
    if (!check.canGrantFranchise) {
      return {
        ok: false,
        msg: `Bayilik vermek için en az ${MANAGEMENT_CONFIG.franchiseMinBranchesRequired} şube, yeterli شube hakkı ve ${MANAGEMENT_CONFIG.franchiseMinCountryRep}+ Ülke Marka İtibarı gerekir.`
      };
    }

    this.saveActiveToBranch(state);

    // Peşin isim hakkı (Franchise Fee) kasaya gelir olarak girer!
    state.finance.cash += check.franchiseUpfrontFee;
    state.finance.todayStats.investmentIncome += check.franchiseUpfrontFee;

    const baseName = state.branches[0]?.name.split('(')[0].trim() || 'Meşhur Dönerci';
    const franchiseLabel = `◆ ${baseName} Bayi (${prov.name} - ${district.name})`;
    const initialRep = check.estimatedInitialRep;

    const newBranch: BranchState = {
      id: `franchise_${provinceId}_${district.id}_${Date.now()}`,
      name: franchiseLabel,
      provinceId: prov.id,
      provinceName: prov.name,
      districtId: district.id,
      districtName: district.name,
      neighborhoodType: district.neighborhoodType,
      isHeadquarters: false,
      isFranchise: true,
      franchiseRoyaltyPct: check.franchiseRoyaltyPct,
      franchiseViolations: 0,
      regionName: prov.region,
      neighborhoodReputation: initialRep,
      hygiene: 84,
      decorScore: 18,
      seatingCapacity: 8,
      dailyRentBase: district.dailyRentBase,
      logisticsMultiplier: check.logisticsMultiplier,
      openingCostPaid: 0,
      staffCount: 2,
      stockHealthPct: 90,
      todayRevenue: 0,
      todayIngredientCost: 0,
      todayRentAndTax: 0,
      todayLogisticsCost: 0,
      todayStaffCost: 0,
      todayNetProfit: 0,
      todayCustomers: 0,
      totalCumulativeProfit: check.franchiseUpfrontFee
    };

    state.branches.push(newBranch);
    state.storyLog.push({
      day: state.time.day,
      title: `🤝 Yeni Bayilik (Franchise) Verildi: ${district.name}`,
      text: `${prov.name}/${district.name} bayisinden +${check.franchiseUpfrontFee.toLocaleString('tr-TR')} ₺ peşin isim hakkı alındı. Günlük cirodan %${check.franchiseRoyaltyPct} pay kasaya akacak.`
    });

    ReputationSystem.syncReputations(state);
    bus.emit('toast:show', {
      title: `◆ Bayilik Sözleşmesi İmzalandı!`,
      text: `${prov.name} - ${district.name} bayisinden +${check.franchiseUpfrontFee.toLocaleString('tr-TR')} ₺ peşin isim hakkı kasaya girdi!`,
      type: 'success'
    });
    bus.emit('state:updated', state);
    return { ok: true, msg: `${franchiseLabel} sözleşmesi imzalandı!` };
  }

  /**
   * Zarardaki veya nakit ihtiyacı olan bir şubeyi kapatır veya bayilik sözleşmesini fesheder.
   */
  public static closeOrSellBranch(state: GameState, branchId: string): { ok: boolean; msg: string } {
    const idx = state.branches.findIndex((b) => b.id === branchId);
    if (idx === -1) return { ok: false, msg: 'Şube bulunamadı.' };
    const branch = state.branches[idx];
    if (branch.isHeadquarters || state.branches.length <= 1) {
      return { ok: false, msg: 'Ana Merkez Şube kapatılamaz!' };
    }

    // Atanmış şube müdürü varsa boşa çıkar
    if (branch.managerId && state.chainManagement?.managers) {
      const mgr = state.chainManagement.managers.find((m) => m.id === branch.managerId);
      if (mgr) {
        mgr.assignedId = undefined;
        mgr.status = 'atanmamis';
      }
    }

    if (branch.isFranchise) {
      state.reputation.countryReputation = Math.max(
        15,
        state.reputation.countryReputation - MANAGEMENT_CONFIG.franchiseTerminationPenaltyRep
      );
      state.branches.splice(idx, 1);
      ReputationSystem.syncReputations(state);
      bus.emit('toast:show', {
        title: `📜 Bayilik Sözleşmesi Feshedildi`,
        text: `${branch.districtName} bayisinin tabelası indirildi.`,
        type: 'warning'
      });
      bus.emit('state:updated', state);
      return { ok: true, msg: 'Bayilik sözleşmesi feshedildi.' };
    }

    const refund = Math.round(branch.openingCostPaid * EXPANSION_CONFIG.branchCloseRefundRatio);
    state.finance.cash += refund;

    const prevCityRep = state.reputation.cityReputations[branch.provinceId] || 55;
    state.reputation.cityReputations[branch.provinceId] = Math.max(
      15,
      prevCityRep + EXPANSION_CONFIG.branchCloseCityRepPenalty
    );
    state.reputation.countryReputation = Math.max(
      15,
      state.reputation.countryReputation + EXPANSION_CONFIG.branchCloseBrandRepPenalty
    );

    if (state.activeBranchId === branch.id) {
      this.switchActiveBranch(state, state.branches[0].id);
    }

    state.branches.splice(idx, 1);
    state.storyLog.push({
      day: state.time.day,
      title: `⚠️ Şube Devredildi / Kapatıldı: ${branch.name}`,
      text: `Hava parası ve demirbaş satışından ${refund.toLocaleString('tr-TR')} ₺ kasaya geri döndü (Marka İtibarı ${EXPANSION_CONFIG.branchCloseBrandRepPenalty}).`
    });

    ReputationSystem.syncReputations(state);
    bus.emit('toast:show', {
      title: `Şube Kapatıldı: ${branch.districtName}`,
      text: `Demirbaş devrinden +${refund.toLocaleString('tr-TR')} ₺ nakit alındı. (Şehir İtibarı ${EXPANSION_CONFIG.branchCloseCityRepPenalty})`,
      type: 'warning'
    });
    bus.emit('state:updated', state);
    return { ok: true, msg: 'Şube kapatıldı.' };
  }

  /**
   * Faz 1.5, Faz 3, Faz 4, Faz 5, Faz 6:
   * Arka plandaki şubeleri ve bayileri tek tek müşteri zarı atmak yerine O(1) özet formülle simüle eder.
   * Müdür kalitesi, politika, bölgesel kültür, depo indirimi, kampanya ve rakip baskısı doğrudan hesaba katılır.
   */
  public static simulateBackgroundBranchesIntraday(state: GameState, minutesDelta: number): void {
    if (!state.branches || state.branches.length <= 1) return;
    const inf = state.finance.inflationIndex;
    const cm = state.chainManagement;

    for (const b of state.branches) {
      if (b.id === state.activeBranchId && !b.isFranchise) {
        b.todayRevenue = state.finance.todayStats.revenue;
        b.todayIngredientCost = state.finance.todayStats.ingredientCost;
        b.todayCustomers = state.finance.todayStats.customersServed;
        b.neighborhoodReputation = Math.round(state.shop.reputation);
        b.hygiene = Math.round(state.shop.hygiene);
        b.seatingCapacity = state.shop.seatingCapacity;
        b.decorScore = state.shop.decorScore;
        continue;
      }

      const prov = TURKEY_PROVINCES.find((p) => p.id === b.provinceId);
      const regionName = b.regionName || prov?.region || 'Marmara';
      const districts = getDistrictsForProvince(b.provinceId);
      const distDef = districts.find((d) => d.id === b.districtId);

      // 1. Yönetici (Şube Müdürü + Bölge Müdürü) etkisi
      const branchMgr = cm?.managers?.find((m) => m.id === b.managerId || (m.level === 'sube' && m.assignedId === b.id));
      const regionalMgr = cm?.managers?.find((m) => m.level === 'bolge' && m.assignedId === regionName);
      const mgrSkillFactor = branchMgr
        ? 0.92 + (branchMgr.skill / 100) * 0.35
        : b.isFranchise
          ? 0.98
          : 1 - MANAGEMENT_CONFIG.unmanagedBranchEfficiencyPenalty;
      const regionalBonus = regionalMgr ? 1 + (regionalMgr.skill / 100) * 0.12 : 1.0;

      // 2. Bölgesel kültür ve mevsim (turizm) etkisi
      const culture = REGIONAL_CULTURE_MODIFIERS[regionName] || REGIONAL_CULTURE_MODIFIERS['Marmara'];
      const seasonalBoost = state.time.season === 'Yaz' ? culture.summerTourismBoost : 1.0;
      const cultureDemandMult =
        ((culture.meatPreferenceBonus + culture.chickenPreferenceBonus + culture.spicyAndDessertBonus) / 3) *
        seasonalBoost;

      // 3. Aktif reklam kampanyası ve rakip fiyat savaşı etkisi
      let campaignMult = 1.0;
      if (cm?.activeCampaigns) {
        for (const camp of cm.activeCampaigns) {
          if (
            camp.scope === 'ulke' ||
            (camp.scope === 'sehir' && camp.targetId === b.provinceId) ||
            (camp.scope === 'mahalle' && camp.targetId === b.id)
          ) {
            campaignMult += camp.demandBonusPct;
          }
        }
      }

      const rival = LOCAL_RIVAL_CHAINS.find((r) => r.homeRegion === regionName);
      const rivalPressure =
        cm?.rivalPriceWarDaysLeft && cm.rivalPriceWarDaysLeft > 0
          ? cm.rivalCounterStance === 'kampanya' || cm.rivalCounterStance === 'fiyat_kir'
            ? 0.97
            : 1 - (rival?.pricePressurePct || 0.08)
          : 1.0;

      // 4. O(1) Beklenen müşteri akışı (minutesDelta üzerinden deterministik + hafif varyans)
      // Aktif şube formülüyle uyumlu: shop.level, seatingCapacity ve decorScore arka planda da ciroyu artırır!
      const shopLevel = b.snapshot?.shop?.level || 1;
      const baseRate = 0.036 + (shopLevel - 1) * 0.012;
      const seatingMult = 1 + Math.max(0, (b.seatingCapacity || 6) - 6) * 0.025;
      const decorTrafficMult = 1 + Math.max(0, (b.decorScore || 12) - 12) * 0.003;
      const decorTicketMult = 1 + Math.max(0, (b.decorScore || 12) - 12) * 0.004 + (shopLevel - 1) * 0.06;

      const potentialFactor = (distDef?.customerPotential || 80) / 82;
      const repFactor = 0.62 + (b.neighborhoodReputation / 100) * 0.78;
      const hygFactor = b.hygiene >= 72 ? 1.06 : b.hygiene >= 52 ? 0.84 : 0.48;
      const stockFactor = b.stockHealthPct >= 40 ? 1.0 : 0.55;
      const gastronomyStarMult = cm?.gastronomyStarAwarded
        ? 1 + MANAGEMENT_CONFIG.gastronomyStarTrafficBoostPct
        : 1.0;

      // Mahalle Rakibi varsa pazar payı (marketShare %10-%50) oranında müşteri potansiyelini çalar
      const competitorShareMult = b.competitor
        ? Math.max(0.5, 1 - Math.min(50, Math.max(0, b.competitor.marketShare)) / 100)
        : 1.0;

      // Aile Uyumu (familyHarmony) şube verimliliğini doğrudan etkiler
      const familyHarmony = state.family?.familyHarmony ?? state.family?.avgHappiness ?? 84;
      const familyHarmonyMult = 0.88 + (familyHarmony / 100) * 0.22;
      const eliteTrafficMult =
        (state.eliteNpcs?.['elite_medya']?.hasActiveDeal ? 1.10 : 1.0) *
        (state.eliteNpcs?.['elite_avm_ceo']?.hasActiveDeal ? 1.08 : 1.0);
      const diffDemandMult = state.difficulty === 'kolay' ? 1.14 : state.difficulty === 'zor' ? 0.84 : 1.0;

      const expectedRate =
        baseRate *
        minutesDelta *
        potentialFactor *
        repFactor *
        hygFactor *
        stockFactor *
        seatingMult *
        decorTrafficMult *
        mgrSkillFactor *
        regionalBonus *
        cultureDemandMult *
        campaignMult *
        rivalPressure *
        gastronomyStarMult *
        competitorShareMult *
        familyHarmonyMult *
        eliteTrafficMult *
        diffDemandMult;

      // Küçük zaman adımlarında olasılıksal, büyük adımlarda tam sayı + kesir
      const wholeCustomers = Math.floor(expectedRate);
      const fracCustomer = Math.random() < expectedRate - wholeCustomers ? 1 : 0;
      const customersServedNow = wholeCustomers + fracCustomer;

      if (customersServedNow > 0) {
        // Politika fiyat çarpanı + dekorasyon/seviye adisyon bonusu + Merkez Ar-Ge Mutfağı marj bonusu
        const branchPol = cm?.branchPolicies?.[b.id];
        const regionPol = cm?.regionPolicies?.[regionName];
        const priceMode = branchPol?.pricePolicy || regionPol?.pricePolicy || cm?.chainPolicy?.pricePolicy || 'enflasyon_takip';
        const pricePolicyMult = priceMode === 'mahalle_dinamik' ? 1.08 : priceMode === 'enflasyon_takip' ? 1.02 : 0.93;
        const rdTicketMult = cm?.rdKitchenBuilt ? 1 + MANAGEMENT_CONFIG.rdKitchenMarginBoostPct * 0.6 : 1.0;

        const avgTicket = Math.round(
          138 * inf * pricePolicyMult * decorTicketMult * rdTicketMult * (0.9 + (b.neighborhoodReputation / 100) * 0.26)
        );
        let stepRevenue = avgTicket * customersServedNow;

        // Dışarıdan doğrudan alınan ve sadakati düşük müdür varsa arka plandaki şube cirosundan gizli kaçak/fire oluşur!
        // Kendi yetiştirdiğin (homegrown) veya aileden (isFamily) müdürlerin sadakati %100 olduğu için kaçak %0'dır.
        if (branchMgr && !branchMgr.isFamily && !branchMgr.homegrown && branchMgr.loyalty < 80) {
          const leakagePct = Math.min(0.18, ((80 - branchMgr.loyalty) / 100) * 0.25);
          const leakedAmount = Math.round(stepRevenue * leakagePct);
          stepRevenue = Math.max(0, stepRevenue - leakedAmount);
          branchMgr.embezzledTotal = (branchMgr.embezzledTotal || 0) + leakedAmount;
        }

        // Merkez Depo toplu alım indirimi, Ar-Ge Mutfağı, Besi Çiftliği enflasyon koruması ve tedarik krizi etkisi
        const warehouseDiscount = cm?.warehouse?.built ? cm.warehouse.bulkDiscountPct : 0;
        const rdCostSaving = cm?.rdKitchenBuilt ? MANAGEMENT_CONFIG.rdKitchenMarginBoostPct * 0.5 : 0;
        const crisisSurcharge = cm?.warehouse?.supplyCrisisDaysLeft && cm.warehouse.supplyCrisisDaysLeft > 0 ? 0.14 : 0;
        const wasteReduction = branchMgr ? (branchMgr.skill / 100) * 0.05 : 0;

        // Besi çiftliği varsa et enflasyonu artışının %50'sinden korunur (et toplam maliyette ~%65 ağırlığa sahiptir)
        const farmProtectionFactor =
          cm?.livestockFarmBuilt && inf > 1
            ? (1 + (inf - 1) * (1 - 0.65 * MANAGEMENT_CONFIG.livestockFarmInflationProtectionPct)) / inf
            : 1.0;
        const farmBaseSaving = cm?.livestockFarmBuilt ? 0.04 : 0;
        const eliteMeatSaving = state.eliteNpcs?.['elite_et_kombina']?.hasActiveDeal ? 0.10 : 0;

        const costRatio = Math.max(
          0.16,
          0.36 * (1 - warehouseDiscount - rdCostSaving - farmBaseSaving - eliteMeatSaving + crisisSurcharge - wasteReduction) * farmProtectionFactor
        );
        let stepIngCost = Math.round(stepRevenue * costRatio);

        // (a) 3 Günlük Fiyat Kırma (Damping) aktifse maliyetine satış yapılır (brüt kâr = 0)
        if (b.competitor && (b.competitor.dampingDaysLeft || 0) > 0) {
          stepRevenue = stepIngCost;
        }

        b.todayCustomers += customersServedNow;
        b.todayRevenue += stepRevenue;
        b.todayIngredientCost += stepIngCost;

        // Şubeye özel saatlik grafik ve müşteri segment istatistiklerini güncelle
        if (!b.hourlyStats || b.hourlyStats.length === 0) {
          b.hourlyStats = this.createEmptyHourlyStats();
        }
        const hSlotIdx = Math.min(7, Math.max(0, Math.floor((state.time.minuteOfDay - 480) / 120)));
        if (b.hourlyStats[hSlotIdx]) {
          b.hourlyStats[hSlotIdx].revenue = Math.round(b.todayRevenue);
          b.hourlyStats[hSlotIdx].cost = Math.round(b.todayIngredientCost);
          b.hourlyStats[hSlotIdx].customers = b.todayCustomers;
        }
        if (!b.customerTypeStats) b.customerTypeStats = this.createEmptyCustomerTypeStats();
        const segPool: CustomerType[] =
          b.neighborhoodType === 'universite_mahallesi'
            ? ['ogrenci', 'ogrenci', 'esnaf', 'aile']
            : b.neighborhoodType === 'turistik_merkez'
              ? ['turist', 'turist', 'aile', 'esnaf']
              : b.neighborhoodType === 'aile_semti'
                ? ['aile', 'aile', 'esnaf', 'ogrenci']
                : ['isci', 'isci', 'esnaf', 'aile'];
        const pickedSeg = segPool[Math.floor(Math.random() * segPool.length)];
        b.customerTypeStats[pickedSeg] = (b.customerTypeStats[pickedSeg] || 0) + customersServedNow;

        state.quests.lifetimeCustomersServed = (state.quests.lifetimeCustomersServed || 0) + customersServedNow;

        if (b.isFranchise) {
          // Bayilik (Franchise): sadece % royalty payı kasaya net gelir olarak girer
          const royaltyPct = (b.franchiseRoyaltyPct || MANAGEMENT_CONFIG.franchiseDefaultRoyaltyPct) / 100;
          const royaltyGain = Math.round(stepRevenue * royaltyPct);
          b.todayNetProfit += royaltyGain;
          state.finance.cash += royaltyGain;
        } else {
          state.finance.cash += stepRevenue - stepIngCost;
        }

        // Müdür varsa hijyeni korur, müdürsüz şube daha hızlı kirlenir
        const hygieneDrop = branchMgr
          ? Math.max(0.03, 0.12 - (branchMgr.skill / 100) * 0.08)
          : 0.17;
        b.hygiene = Math.max(25, Math.round((b.hygiene - hygieneDrop * customersServedNow) * 10) / 10);

        if (b.hygiene >= 74) {
          b.neighborhoodReputation = Math.min(100, Math.round((b.neighborhoodReputation + 0.07 * customersServedNow) * 10) / 10);
        } else if (b.hygiene < 52) {
          b.neighborhoodReputation = Math.max(15, Math.round((b.neighborhoodReputation - 0.18 * customersServedNow) * 10) / 10);
        }

        // Skandal kontrolü (müdür ve hijyen standardı etkili)
        const hygStd = branchPol?.hygieneStandard || regionPol?.hygieneStandard || cm?.chainPolicy?.hygieneStandard || 'normal';
        ReputationSystem.checkBranchScandal(
          state,
          b.name,
          b.provinceId,
          b.hygiene,
          branchMgr?.skill || 0,
          hygStd
        );
      }
    }
  }

  /**
   * Gün sonunda tüm şubelerin kira, vergi, uzak şehir lojistik, personel, müdür ve holding yönetim giderlerini keser.
   * Aktif şube hangisi olursa olsun çift kira/maaş kesintisini önler ve Z-Raporu için tüm zincir cirosunu konsolide eder.
   */
  public static settleAllBranchesEndOfDay(state: GameState) {
    this.saveActiveToBranch(state);
    const inf = state.finance.inflationIndex;
    const cm = state.chainManagement;

    let totalChainRevenue = 0;
    let totalChainExpenses = 0;

    state.branches.forEach((b, index) => {
      const isActiveBranch = b.id === state.activeBranchId;

      if (b.isFranchise) {
        // Bayi kendi kirasını ve personelini öder; oyuncuya sadece royalty kârı yazar
        const royaltyPct = (b.franchiseRoyaltyPct || MANAGEMENT_CONFIG.franchiseDefaultRoyaltyPct) / 100;
        const royaltyProfit = Math.round(b.todayRevenue * royaltyPct);
        b.todayRentAndTax = 0;
        b.todayLogisticsCost = 0;
        b.todayStaffCost = 0;
        b.todayNetProfit = royaltyProfit;
        b.totalCumulativeProfit += royaltyProfit;
        totalChainRevenue += royaltyProfit;

        // Konsolide Z-Raporu için bayi royalty gelirini ve müşteri sayısını genel gün sonu toplamına ekle
        state.finance.todayStats.revenue += royaltyProfit;
        state.finance.todayStats.customersServed += b.todayCustomers;
        return;
      }

      const prov = TURKEY_PROVINCES.find((p) => p.id === b.provinceId);
      const regionName = b.regionName || prov?.region || 'Marmara';
      const branchMgr = cm?.managers?.find((m) => m.id === b.managerId || (m.level === 'sube' && m.assignedId === b.id));
      const regionalMgr = cm?.managers?.find((m) => m.level === 'bolge' && m.assignedId === regionName);

      const shopLevel = isActiveBranch ? state.shop.level : (b.snapshot?.shop?.level || 1);
      const municipalRentMult = state.eliteNpcs?.['elite_belediye']?.hasActiveDeal ? 0.85 : 1.0;
      const chamberTaxMult = state.eliteNpcs?.['elite_ticaret_odasi']?.hasActiveDeal ? 0.70 : 1.0;
      const bankOverheadMult = state.eliteNpcs?.['elite_banka_gm']?.hasActiveDeal ? 0.88 : 1.0;

      const diffRentMult = state.difficulty === 'zor' ? 1.22 : state.difficulty === 'kolay' ? 0.88 : 1.0;
      const rent = Math.round(b.dailyRentBase * 1.15 * shopLevel * inf * municipalRentMult * diffRentMult);
      const tax = Math.round(b.todayRevenue * EXPANSION_CONFIG.corporateTaxRate * chamberTaxMult);

      // Merkez Depo soğuk zincir indirimi
      const warehouseColdReduction = cm?.warehouse?.built ? cm.warehouse.coldChainReductionPct : 0;
      const effectiveLogMult = Math.max(1.0, 1 + (b.logisticsMultiplier - 1) * (1 - warehouseColdReduction));

      const logistics = b.isHeadquarters
        ? Math.round(110 * inf)
        : Math.round(
            (200 * effectiveLogMult +
              b.todayIngredientCost * EXPANSION_CONFIG.remoteCityLogisticsBaseRate * (effectiveLogMult - 0.85)) *
              inf
          );

      // Faz 1.5: Şube sayısı arttıkça holding yönetim yükü artar, ANCAK şube müdürü ve bölge müdürü atanmışsa organizasyon indirimi uygulanır!
      let rawHoldingOverhead = b.isHeadquarters
        ? 0
        : (MANAGEMENT_CONFIG.holdingOverheadPerExtraBranchBase +
            index * MANAGEMENT_CONFIG.holdingQuadraticFactorBase) *
          (1 + index * EXPANSION_CONFIG.branchComplexityMultiplier) *
          inf;

      if (branchMgr) {
        rawHoldingOverhead *= 1 - MANAGEMENT_CONFIG.managedBranchOverheadDiscountPct;
      }
      if (regionalMgr) {
        rawHoldingOverhead *= 1 - MANAGEMENT_CONFIG.regionalManagerOverheadDiscountPct;
      }
      rawHoldingOverhead *= bankOverheadMult;
      const holdingOverhead = Math.round(rawHoldingOverhead);

      const activeStaffDailySalary = state.staff.reduce(
        (sum, member) => sum + (member.isFamily ? 0 : Math.round((member.baseSalary * inf) / 30)),
        0
      );
      const staffCost = isActiveBranch
        ? activeStaffDailySalary
        : Math.round(b.staffCount * (MANAGEMENT_CONFIG.baseChefMonthlySalary / 30) * inf);

      const mgrDailySalary = branchMgr ? Math.round((branchMgr.baseMonthlySalary / 30) * inf) : 0;

      b.todayRentAndTax = rent + tax + holdingOverhead;
      b.todayLogisticsCost = logistics;
      b.todayStaffCost = staffCost + mgrDailySalary;

      const branchTotalExpense = b.todayIngredientCost + b.todayRentAndTax + b.todayLogisticsCost + b.todayStaffCost;
      b.todayNetProfit = b.todayRevenue - branchTotalExpense;
      b.totalCumulativeProfit += b.todayNetProfit;
      b.totalRevenue = (b.totalRevenue || 0) + b.todayRevenue;
      b.totalCustomersServed = (b.totalCustomersServed || 0) + b.todayCustomers;
      b.bestDayRevenue = Math.max(b.bestDayRevenue || 0, Math.round(b.todayRevenue));
      b.daysOpen = (b.daysOpen || 0) + 1;

      if (!b.ledgerHistory) b.ledgerHistory = [];
      b.ledgerHistory.push({
        day: state.time.day,
        dateLabel: `Yıl ${state.time.year} • ${state.time.season} • Gün ${state.time.day}`,
        revenue: Math.round(b.todayRevenue),
        ingredientCost: Math.round(b.todayIngredientCost),
        operatingCost: Math.round(b.todayRentAndTax + b.todayLogisticsCost + b.todayStaffCost),
        familyCost: 0,
        investmentIncome: 0,
        netProfit: Math.round(b.todayNetProfit),
        customersServed: b.todayCustomers,
        customersLost: isActiveBranch ? state.finance.todayStats.customersLost : 0,
        inflationIndex: inf
      });
      if (b.ledgerHistory.length > 45) {
        b.ledgerHistory.shift();
      }

      // 3+ şube olduğunda şube müdürü yerel mahalle esnaf ilişkilerini devralır ve otomatik yürütür
      if (state.branches.length >= 3) {
        if (branchMgr) {
          const avgRel = Math.min(98, Math.round(58 + branchMgr.skill * 0.35 + (branchMgr.loyalty || 75) * 0.08));
          b.managerGuildSummary = `👔 ${branchMgr.name} yerel esnafla ilişkileri yönetiyor (Mahalle Uyumu: %${avgRel})`;
          if (b.localNpcs) {
            for (const npcKey of Object.keys(b.localNpcs)) {
              b.localNpcs[npcKey].relation = Math.min(100, Math.max(b.localNpcs[npcKey].relation, avgRel));
              if (avgRel >= 72) b.localNpcs[npcKey].hasActiveDeal = true;
            }
          }
        } else {
          b.managerGuildSummary = `⚠️ Müdür atanmadı — yerel esnaf ilişkileri zayıflıyor`;
        }
      }

      if (isActiveBranch) {
        // Aktif şubenin baz kirası (rent) ve personel maaşı (staffCost) finishDay içinde zaten kesildi;
        // burada yalnızca vergi, holding yükü, lojistik ve atanmış şube müdürü maaşını kesiyoruz (Çift kesinti önlendi).
        const activeExtraDeduction = tax + holdingOverhead + logistics + mgrDailySalary;
        state.finance.cash -= activeExtraDeduction;
        state.finance.todayStats.operatingCost += activeExtraDeduction;
      } else {
        // Arka plandaki şubelerin (Merkez şube arka planda olsa bile) kira, vergi, lojistik ve personel giderini kasadan düş
        const nonIngDeduction = b.todayRentAndTax + b.todayLogisticsCost + b.todayStaffCost;
        state.finance.cash -= nonIngDeduction;
        state.finance.todayStats.operatingCost += nonIngDeduction;

        // Konsolide Z-Raporu için arka plan şubesinin cirosunu, malzeme giderini ve müşteri sayısını genel toplama ekle
        state.finance.todayStats.revenue += b.todayRevenue;
        state.finance.todayStats.ingredientCost += b.todayIngredientCost;
        state.finance.todayStats.customersServed += b.todayCustomers;

        // Müdürlü şube sabah temizliğini politikaya göre tam yapar, müdürsüz şube hijyen kaybeder
        if (branchMgr) {
          b.hygiene = Math.min(96, b.hygiene + 18 + Math.round(branchMgr.skill * 0.08));
        } else {
          b.hygiene = Math.max(35, Math.min(82, b.hygiene + 6 - MANAGEMENT_CONFIG.unmanagedBranchHygieneDecayPerDay));
        }
      }

      totalChainRevenue += b.todayRevenue;
      totalChainExpenses += branchTotalExpense;
    });

    // Bölge müdürleri ve Merkez Depo günlük bakım gideri
    if (cm) {
      let hqExtraCost = 0;
      for (const m of cm.managers) {
        if (m.level === 'bolge' && m.assignedId) {
          hqExtraCost += Math.round((m.baseMonthlySalary / 30) * inf);
        }
      }
      if (cm.warehouse?.built) {
        hqExtraCost += Math.round(MANAGEMENT_CONFIG.warehouseDailyMaintenanceBase * cm.warehouse.level * inf);
      }
      if (hqExtraCost > 0) {
        state.finance.cash -= hqExtraCost;
        state.finance.todayStats.operatingCost += hqExtraCost;
        totalChainExpenses += hqExtraCost;
      }
    }

    ReputationSystem.syncReputations(state);

    // Gün sonunda mahalle rakipleri ve esnaf savaşları döngüsünü çalıştır
    this.updateAllCompetitorsDaily(state);

    return {
      totalChainRevenue,
      totalChainExpenses,
      totalChainNetProfit: totalChainRevenue - totalChainExpenses
    };
  }

  public static resetDailyBranchCounters(state: GameState): void {
    for (const b of state.branches || []) {
      b.todayRevenue = 0;
      b.todayIngredientCost = 0;
      b.todayRentAndTax = 0;
      b.todayLogisticsCost = 0;
      b.todayStaffCost = 0;
      b.todayNetProfit = 0;
      b.todayCustomers = 0;
      b.hourlyStats = this.createEmptyHourlyStats();
    }
  }

  // ==========================================================================
  // MAHALLE RAKİPLERİ & ESNAF SAVAŞLARI (BranchCompetitor)
  // ==========================================================================

  /**
   * Belirtilen şubede (veya rastgele bir açık şubede) yeni bir mahalle rakibi dönerci açar.
   */
  public static spawnCompetitorOnBranch(
    state: GameState,
    targetBranchId?: string,
    customName?: string,
    initialShare = 26,
    initialStrength = 65
  ): BranchState | null {
    const candidates = state.branches.filter((b) => !b.isFranchise && !b.competitor);
    const branch = targetBranchId
      ? state.branches.find((b) => b.id === targetBranchId)
      : candidates[Math.floor(Math.random() * candidates.length)];

    if (!branch || branch.competitor) return null;

    const compName =
      customName ||
      NEIGHBORHOOD_COMPETITOR_NAMES[Math.floor(Math.random() * NEIGHBORHOOD_COMPETITOR_NAMES.length)];

    branch.competitor = {
      name: compName,
      marketShare: Math.max(10, Math.min(50, Math.round(initialShare))),
      strength: Math.max(25, Math.min(100, Math.round(initialStrength))),
      activeCampaignDays: 0,
      dampingDaysLeft: 0,
      flyerDaysLeft: 0
    };

    state.storyLog.push({
      day: state.time.day,
      title: `⚔️ Mahallede Rakip Dönerci Açıldı: ${compName} (${branch.districtName})`,
      text: `${branch.name} şubesinin karşısına "${compName}" açıldı ve mahalle müşteri potansiyelinin %${branch.competitor.marketShare} kadarını çekmeye başladı!`
    });

    bus.emit('toast:show', {
      title: `⚔️ Rakip Dönerci Açıldı: ${compName}!`,
      text: `${branch.districtName} şubenizin sokağında açılan rakip, müşteri potansiyelinden %${branch.competitor.marketShare} pay çalıyor!`,
      type: 'warning'
    });
    return branch;
  }

  /**
   * Rakibin marketShare değeri %10'un altına düştüğünde rakip iflas edip kapanır ve
   * oyuncuya 'Mahalle Tekeli' itibar bonusu verir.
   */
  public static checkAndResolveCompetitorBankruptcy(state: GameState, branch: BranchState): boolean {
    if (!branch.competitor) return false;
    if (branch.competitor.marketShare >= MANAGEMENT_CONFIG.competitorBankruptThreshold) {
      return false;
    }

    const defeatedName = branch.competitor.name;
    branch.competitor = undefined;
    branch.monopolyBonusEarned = true;
    if (state.careerStats) {
      state.careerStats.rivalsDefeated = (state.careerStats.rivalsDefeated || 0) + 1;
    }

    const bonusRep = MANAGEMENT_CONFIG.competitorMonopolyRepBonus;
    branch.neighborhoodReputation = Math.min(100, branch.neighborhoodReputation + bonusRep);
    if (branch.id === state.activeBranchId) {
      state.shop.reputation = Math.min(100, state.shop.reputation + bonusRep);
    }
    state.reputation.cityReputations[branch.provinceId] = Math.min(
      100,
      (state.reputation.cityReputations[branch.provinceId] || 60) + Math.round(bonusRep * 0.5)
    );
    ReputationSystem.syncReputations(state);

    state.storyLog.push({
      day: state.time.day,
      title: `🏆 Mahalle Tekeli Zaferi: ${defeatedName} Kepenk İndirdi!`,
      text: `${branch.districtName} sokağındaki rakip "${defeatedName}" pazar payı %10'un altına düşünce iflas edip kapandı! (+${bonusRep} Mahalle Tekeli İtibar Bonusu)`
    });

    bus.emit('toast:show', {
      title: `🏆 Mahalle Tekeli! ${defeatedName} İflas Etti!`,
      text: `${branch.districtName} şubesindeki rakip kepenk kapattı! Sokağın tek hakimi oldunuz (+${bonusRep} İtibar Bonusu).`,
      type: 'success'
    });
    return true;
  }

  /**
   * (a) 3 Günlük Fiyat Kırma (Damping):
   * Maliyetine satış yaparak rakibin pazar payını 3 gün boyunca her gün %8 eritir.
   */
  public static startCompetitorDamping(state: GameState, branchId: string): { ok: boolean; msg: string } {
    const branch = state.branches.find((b) => b.id === branchId);
    if (!branch || !branch.competitor) {
      return { ok: false, msg: 'Bu şubede aktif bir mahalle rakibi bulunmuyor.' };
    }
    if ((branch.competitor.dampingDaysLeft || 0) > 0) {
      return { ok: false, msg: `Bu şubede zaten ${branch.competitor.dampingDaysLeft} gün sürecek Fiyat Kırma (Damping) aktif.` };
    }

    branch.competitor.dampingDaysLeft = 3;
    branch.competitor.activeCampaignDays = Math.max(branch.competitor.activeCampaignDays || 0, 3);

    bus.emit('toast:show', {
      title: `🔥 3 Günlük Fiyat Kırma (Damping) Başladı!`,
      text: `${branch.districtName} şubesinde 3 gün maliyetine satış yapılarak "${branch.competitor.name}" pazar payı her gün %8 eritilecek!`,
      type: 'info'
    });
    bus.emit('state:updated', state);
    return { ok: true, msg: '3 Günlük Fiyat Kırma (Damping) başlatıldı.' };
  }

  /**
   * (b) El İlanı & Tadım Kampanyası:
   * Nakit karşılığı 4 gün boyunca rakibin payını her gün %5 azaltır ve şube itibarını artırır.
   */
  public static startCompetitorFlyerCampaign(state: GameState, branchId: string): { ok: boolean; msg: string } {
    const branch = state.branches.find((b) => b.id === branchId);
    if (!branch || !branch.competitor) {
      return { ok: false, msg: 'Bu şubede aktif bir mahalle rakibi bulunmuyor.' };
    }
    if ((branch.competitor.flyerDaysLeft || 0) > 0) {
      return { ok: false, msg: `Bu şubede zaten ${branch.competitor.flyerDaysLeft} gün sürecek El İlanı & Tadım Kampanyası aktif.` };
    }

    const cost = Math.round(MANAGEMENT_CONFIG.competitorFlyerCostBase * state.finance.inflationIndex);
    if (state.finance.cash < cost) {
      return { ok: false, msg: `El İlanı & Tadım Kampanyası için ${cost.toLocaleString('tr-TR')} ₺ nakit gerekiyor.` };
    }

    state.finance.cash -= cost;
    state.finance.todayStats.operatingCost += cost;
    branch.competitor.flyerDaysLeft = 4;
    branch.competitor.activeCampaignDays = Math.max(branch.competitor.activeCampaignDays || 0, 4);

    // Anında itibar artışı (+4)
    branch.neighborhoodReputation = Math.min(100, branch.neighborhoodReputation + 4);
    if (branch.id === state.activeBranchId) {
      state.shop.reputation = Math.min(100, state.shop.reputation + 4);
    }
    ReputationSystem.syncReputations(state);

    bus.emit('toast:show', {
      title: `📣 El İlanı & Tadım Kampanyası Başladı!`,
      text: `${branch.districtName} şubesinde 4 gün boyunca "${branch.competitor.name}" pazar payı her gün %5 azalacak ve şube itibarı yükseldi!`,
      type: 'success'
    });
    bus.emit('state:updated', state);
    return { ok: true, msg: '4 Günlük El İlanı & Tadım Kampanyası başlatıldı.' };
  }

  /**
   * (c) Usta Transferi:
   * Yüksek nakit karşılığı rakibin baş ustasını transfer edip rakibin gücünü ve pazar payını anında yarıya indirir.
   */
  public static poachCompetitorHeadChef(state: GameState, branchId: string): { ok: boolean; msg: string } {
    const branch = state.branches.find((b) => b.id === branchId);
    if (!branch || !branch.competitor) {
      return { ok: false, msg: 'Bu şubede aktif bir mahalle rakibi bulunmuyor.' };
    }

    const cost = Math.round(MANAGEMENT_CONFIG.competitorPoachChefCostBase * state.finance.inflationIndex);
    if (state.finance.cash < cost) {
      return { ok: false, msg: `Rakibin baş ustasını transfer etmek için ${cost.toLocaleString('tr-TR')} ₺ nakit gerekiyor.` };
    }

    state.finance.cash -= cost;
    state.finance.todayStats.operatingCost += cost;

    const comp = branch.competitor;
    comp.strength = Math.max(10, Math.floor(comp.strength / 2));
    comp.marketShare = Math.floor(comp.marketShare / 2);

    // Transfer edilen baş ustayı şube kadrosuna da ekle (aktif şubeyse doğrudan staff listesine)
    const transferredChef = {
      id: 'staff_poached_' + Date.now(),
      name: `${comp.name.split(' ')[0]} Baş Ustası`,
      role: 'usta' as const,
      rank: 'usta' as const,
      loyalty: 86,
      skill: 85,
      morale: 92,
      baseSalary: 29500,
      experienceDays: 14
    };
    if (branch.id === state.activeBranchId) {
      state.staff.push(transferredChef);
    } else if (branch.snapshot?.staff) {
      branch.snapshot.staff.push(transferredChef);
    }
    branch.staffCount += 1;

    const bankrupted = this.checkAndResolveCompetitorBankruptcy(state, branch);
    if (!bankrupted) {
      bus.emit('toast:show', {
        title: `👨‍🍳 Rakibin Baş Ustası Transfer Edildi!`,
        text: `"${comp.name}" baş ustasını kadronuza kattınız! Rakibin gücü ve pazar payı (%${comp.marketShare}) anında yarıya indi!`,
        type: 'success'
      });
    }
    bus.emit('state:updated', state);
    return { ok: true, msg: 'Rakibin baş ustası transfer edildi!' };
  }

  /**
   * Gün sonunda tüm şubelerdeki aktif rakiplerin kampanya etkilerini (Damping -%8/gün, El İlanı -%5/gün)
   * işletir, %10'un altına düşenleri iflas ettirir ve zaman zaman yeni rakip açılışını tetikler.
   */
  public static updateAllCompetitorsDaily(state: GameState): void {
    for (const b of state.branches) {
      if (b.isFranchise) continue;
      const comp = b.competitor;
      if (comp) {
        if ((comp.dampingDaysLeft || 0) > 0) {
          comp.marketShare -= 8;
          comp.dampingDaysLeft = Math.max(0, (comp.dampingDaysLeft || 0) - 1);
        }
        if ((comp.flyerDaysLeft || 0) > 0) {
          comp.marketShare -= 5;
          comp.flyerDaysLeft = Math.max(0, (comp.flyerDaysLeft || 0) - 1);
          b.neighborhoodReputation = Math.min(100, b.neighborhoodReputation + 1);
          if (b.id === state.activeBranchId) {
            state.shop.reputation = Math.min(100, state.shop.reputation + 1);
          }
        }
        comp.activeCampaignDays = Math.max(comp.dampingDaysLeft || 0, comp.flyerDaysLeft || 0);

        // Oyuncu hiçbir karşı aksiyon almıyorsa ve şube itibarı düşükse rakip hafif güç kazanabilir
        if (comp.activeCampaignDays === 0 && b.neighborhoodReputation < 65 && comp.marketShare < 46) {
          comp.marketShare = Math.min(50, comp.marketShare + 1);
        }

        this.checkAndResolveCompetitorBankruptcy(state, b);
      }
    }

    // 4. günden itibaren rakibi olmayan bir şubede %14 olasılıkla yeni bir mahalle rakibi açılabilir
    if (state.time.day >= 4 && Math.random() < 0.14) {
      const withoutComp = state.branches.filter((b) => !b.isFranchise && !b.competitor);
      if (withoutComp.length > 0) {
        const target = withoutComp[Math.floor(Math.random() * withoutComp.length)];
        const share = 20 + Math.floor(Math.random() * 18); // %20 - %37
        const strength = 55 + Math.floor(Math.random() * 30);
        this.spawnCompetitorOnBranch(state, target.id, undefined, share, strength);
      }
    }
  }
}
