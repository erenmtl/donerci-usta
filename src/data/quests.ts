// ============================================================================
// KADEMELİ GÖREV SİSTEMİ VE EKONOMİK GENİŞLEME KONFİGÜRASYONU (quests.ts)
// Tüm denge sabitleri EXPANSION_CONFIG içinden kolayca ayarlanabilir.
// ============================================================================

import { MANAGEMENT_CONFIG } from './management.ts';

export const EXPANSION_CONFIG = {
  // Şube sayısı arttıkça şube başına eklenen günlük yönetim/holding genel gideri (TL)
  holdingOverheadPerBranch: MANAGEMENT_CONFIG.holdingOverheadPerExtraBranchBase,
  // Her ek şubenin yönetim zorluğu çarpanı (gider artışı)
  branchComplexityMultiplier: 0.12,
  // Satış üzerinden alınan yerel belediye & gelir vergisi oranı
  corporateTaxRate: 0.06,
  // Aynı şehir içi yeni şube lojistik çarpanı
  sameCityLogisticsRate: 0.03,
  // Farklı şehir / uzak il tedarik ve soğuk zincir nakliye çarpanı
  remoteCityLogisticsBaseRate: 0.09,
  // Şube kapatma / devretme durumunda açılış maliyetinin nakit iade oranı
  branchCloseRefundRatio: 0.42,
  // Şube kapatmanın şehir ve ülke itibarına etkisi
  branchCloseCityRepPenalty: -7,
  branchCloseBrandRepPenalty: -4,
  // Bir şubede hijyen %35 altına düştüğünde patlak veren skandalın ülke markasına cezası
  scandalBrandRepPenalty: -8,
  scandalCityRepPenalty: -12,
  // Faz 0 & Faz 1 ek sabitler
  baseChefMonthlySalary: MANAGEMENT_CONFIG.baseChefMonthlySalary,
  hqOpeningCostBase: MANAGEMENT_CONFIG.hqOpeningCostBase,
  hqInitialCumulativeProfitBase: MANAGEMENT_CONFIG.hqInitialCumulativeProfitBase
};

export interface QuestDef {
  id: string;
  tier: number; // 1..5 Ana Şube Yetki Kademeleri, 0: Özel Ustalık & Yan Görevler
  tierTitle: string;
  title: string;
  description: string;
  icon: string;
  category?: 'yetki' | 'mutfak' | 'esnaf' | 'yonetim' | 'rekabet' | 'aile' | 'holding';
  isSideQuest?: boolean;
  metric:
    | 'total_customers'
    | 'daily_revenue'
    | 'neighborhood_rep'
    | 'city_rep'
    | 'country_rep'
    | 'hygiene'
    | 'days_survived'
    | 'active_branches'
    | 'active_cities'
    | 'staff_count'
    | 'net_worth'
    | 'active_menu_count'
    | 'decor_score'
    | 'seating_capacity'
    | 'online_orders'
    | 'active_deals'
    | 'partnered_shops'
    | 'elite_deals'
    | 'homegrown_managers'
    | 'managers_count'
    | 'rivals_defeated'
    | 'family_harmony'
    | 'family_working'
    | 'franchise_count'
    | 'warehouse_built'
    | 'holding_investments'
    | 'gastronomy_star';
  targetValue: number;
  rewardCash: number;
  rewardBrandRep: number;
  unlocksMaxBranches: number; // Bu kademedeki tüm görevler bitince açılan maksimum şube limiti
}

export const QUEST_CATALOG: QuestDef[] = [
  // ==========================================================================
  // KADEME 1: İLK ŞUBE YETKİSİ (2. Dükkanı Açma Hakkı)
  // ==========================================================================
  {
    id: 'q_t1_customers',
    tier: 1,
    tierTitle: 'Kademe 1 • İlk Şube (2. Dükkan) Açma Yetkisi',
    title: 'Mahallede Ağız Tadı',
    description: 'Toplam 80 müşteriye başarılı şekilde döner servis et.',
    icon: '🌯',
    metric: 'total_customers',
    targetValue: 80,
    rewardCash: 4500,
    rewardBrandRep: 2,
    unlocksMaxBranches: 2
  },
  {
    id: 'q_t1_daily_rev',
    tier: 1,
    tierTitle: 'Kademe 1 • İlk Şube (2. Dükkan) Açma Yetkisi',
    title: 'Kasada Bereket',
    description: 'Tek bir günde en az 7.500 ₺ günlük satış cirosuna ulaş.',
    icon: '💵',
    metric: 'daily_revenue',
    targetValue: 7500,
    rewardCash: 5500,
    rewardBrandRep: 2,
    unlocksMaxBranches: 2
  },
  {
    id: 'q_t1_local_rep',
    tier: 1,
    tierTitle: 'Kademe 1 • İlk Şube (2. Dükkan) Açma Yetkisi',
    title: 'Sokağın Güvenilir Ustası',
    description: 'Aktif şubenin Mahalle İtibarını en az 72 puana çıkar.',
    icon: '⭐',
    metric: 'neighborhood_rep',
    targetValue: 72,
    rewardCash: 5000,
    rewardBrandRep: 3,
    unlocksMaxBranches: 2
  },
  {
    id: 'q_t1_hygiene',
    tier: 1,
    tierTitle: 'Kademe 1 • İlk Şube (2. Dükkan) Açma Yetkisi',
    title: 'Beyaz Önlük & Pırıl Pırıl Tezgah',
    description: 'Dükkan hijyen puanını %92 ve üzerine çıkar.',
    icon: '🧼',
    metric: 'hygiene',
    targetValue: 92,
    rewardCash: 3500,
    rewardBrandRep: 2,
    unlocksMaxBranches: 2
  },

  // ==========================================================================
  // KADEME 2: ŞEHİR İÇİ BÜYÜME YETKİSİ (3. Şube Açma Hakkı)
  // ==========================================================================
  {
    id: 'q_t2_open_second',
    tier: 2,
    tierTitle: 'Kademe 2 • Şehir İçi Zincir (3. Şube) Yetkisi',
    title: 'İkinci Ocak Tütüyor',
    description: 'Harita üzerinden 2. şubeni aç ve aktif şube sayını 2 yap.',
    icon: '🏪',
    metric: 'active_branches',
    targetValue: 2,
    rewardCash: 10000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 3
  },
  {
    id: 'q_t2_city_rep',
    tier: 2,
    tierTitle: 'Kademe 2 • Şehir İçi Zincir (3. Şube) Yetkisi',
    title: 'Şehirde Duyulan Lezzet',
    description: 'Bulunduğun ildeki Şehir İtibarını en az 72 puana ulaştır.',
    icon: '🏙️',
    metric: 'city_rep',
    targetValue: 72,
    rewardCash: 12000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 3
  },
  {
    id: 'q_t2_survive',
    tier: 2,
    tierTitle: 'Kademe 2 • Şehir İçi Zincir (3. Şube) Yetkisi',
    title: 'Esnaf İstikrarı',
    description: 'İflas etmeden en az 10. güne ulaş.',
    icon: '📅',
    metric: 'days_survived',
    targetValue: 10,
    rewardCash: 8000,
    rewardBrandRep: 2,
    unlocksMaxBranches: 3
  },

  // ==========================================================================
  // KADEME 3: ŞEHİRLER ARASI ANADOLU AÇILIMI (5 Şube Yetkisi)
  // ==========================================================================
  {
    id: 'q_t3_three_branches',
    tier: 3,
    tierTitle: 'Kademe 3 • Türkiye Şehirler Arası Bayileşme (5 Şube) Yetkisi',
    title: 'Üçlü Saçayağı',
    description: 'Toplam 3 aktif döner şubesine ulaş.',
    icon: '🏢',
    metric: 'active_branches',
    targetValue: 3,
    rewardCash: 22000,
    rewardBrandRep: 5,
    unlocksMaxBranches: 5
  },
  {
    id: 'q_t3_brand_rep',
    tier: 3,
    tierTitle: 'Kademe 3 • Türkiye Şehirler Arası Bayileşme (5 Şube) Yetkisi',
    title: 'Ulusal Marka Tohumu',
    description: 'Ülke (Türkiye Marka) İtibarını en az 70 puana çıkar.',
    icon: '🇹🇷',
    metric: 'country_rep',
    targetValue: 70,
    rewardCash: 25000,
    rewardBrandRep: 5,
    unlocksMaxBranches: 5
  },
  {
    id: 'q_t3_staff',
    tier: 3,
    tierTitle: 'Kademe 3 • Türkiye Şehirler Arası Bayileşme (5 Şube) Yetkisi',
    title: 'Ustalar Kadrosu',
    description: 'Şubelerinde toplam en az 4 profesyonel personel istihdam et.',
    icon: '👨‍🍳',
    metric: 'staff_count',
    targetValue: 4,
    rewardCash: 15000,
    rewardBrandRep: 3,
    unlocksMaxBranches: 5
  },

  // ==========================================================================
  // KADEME 4: BÖLGESEL DÖNER HOLDİNGİ (8 Şube Yetkisi)
  // ==========================================================================
  {
    id: 'q_t4_multi_city',
    tier: 4,
    tierTitle: 'Kademe 4 • Bölgesel Döner Holdingi (8 Şube) Yetkisi',
    title: 'Şehirler Arası Lezzet Köprüsü',
    description: 'Türkiye haritasında en az 3 farklı ilde aktif şube işlet.',
    icon: '🗺️',
    metric: 'active_cities',
    targetValue: 3,
    rewardCash: 45000,
    rewardBrandRep: 6,
    unlocksMaxBranches: 8
  },
  {
    id: 'q_t4_networth',
    tier: 4,
    tierTitle: 'Kademe 4 • Bölgesel Döner Holdingi (8 Şube) Yetkisi',
    title: 'Güçlü Özsermaye',
    description: 'Toplam net servetini 450.000 ₺ üzerine çıkar.',
    icon: '💼',
    metric: 'net_worth',
    targetValue: 450000,
    rewardCash: 40000,
    rewardBrandRep: 5,
    unlocksMaxBranches: 8
  },

  // ==========================================================================
  // KADEME 5: 81 İL TÜRKİYE DÖNER İMPARATORLUĞU (Sınırsız Şube Yetkisi)
  // ==========================================================================
  {
    id: 'q_t5_five_branches',
    tier: 5,
    tierTitle: 'Kademe 5 • 81 İl Türkiye Döner İmparatorluğu (Sınırsız Şube)',
    title: 'Altılı Anadolu Zinciri',
    description: 'Türkiye genelinde toplam 6 aktif şubeye ulaş.',
    icon: '👑',
    metric: 'active_branches',
    targetValue: 6,
    rewardCash: 90000,
    rewardBrandRep: 8,
    unlocksMaxBranches: 99
  },
  {
    id: 'q_t5_national_rep',
    tier: 5,
    tierTitle: 'Kademe 5 • 81 İl Türkiye Döner İmparatorluğu (Sınırsız Şube)',
    title: 'Türkiye’nin 1 Numaralı Döner Markası',
    description: 'Ülke (Türkiye Marka) İtibarını 85 puana ulaştır.',
    icon: '🏆',
    metric: 'country_rep',
    targetValue: 85,
    rewardCash: 120000,
    rewardBrandRep: 10,
    unlocksMaxBranches: 99
  },

  // ==========================================================================
  // ÖZEL USTALIK, ESNAF, REKABET, AİLE VE HOLDİNG GÖREVLERİ (Çeşitlendirilmiş)
  // ==========================================================================
  {
    id: 'q_side_menu_master',
    tier: 0,
    isSideQuest: true,
    category: 'mutfak',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Zengin Döner Menüsü',
    description: 'Menünde aynı anda en az 11 farklı ürünü aktif satışa aç.',
    icon: '🍽️',
    metric: 'active_menu_count',
    targetValue: 11,
    rewardCash: 6500,
    rewardBrandRep: 2,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_decor_king',
    tier: 0,
    isSideQuest: true,
    category: 'mutfak',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'İç Mimari & Şık Salon',
    description: 'Aktif şubenin Salon Dekorasyon Puanını 65 ve üzerine çıkar.',
    icon: '🪑',
    metric: 'decor_score',
    targetValue: 65,
    rewardCash: 9000,
    rewardBrandRep: 3,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_seating_pro',
    tier: 0,
    isSideQuest: true,
    category: 'mutfak',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Geniş Aile Lokantası',
    description: 'Aktif şubenin koltuk kapasitesini 22 kişiye çıkar.',
    icon: '🏛️',
    metric: 'seating_capacity',
    targetValue: 22,
    rewardCash: 12000,
    rewardBrandRep: 3,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_online_hub',
    tier: 0,
    isSideQuest: true,
    category: 'mutfak',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Sıcak Paket Servis Yıldızı',
    description: 'Online paket servisi aktif edip bir günde en az 12 online sipariş teslim et.',
    icon: '🛵',
    metric: 'online_orders',
    targetValue: 12,
    rewardCash: 8500,
    rewardBrandRep: 3,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_guild_deals',
    tier: 0,
    isSideQuest: true,
    category: 'esnaf',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Çarşıda Sözü Geçen Esnaf',
    description: 'Komşu esnaflarla en az 4 özel tedarik veya ticaret anlaşması imzala.',
    icon: '🤝',
    metric: 'active_deals',
    targetValue: 4,
    rewardCash: 11000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_partner_owner',
    tier: 0,
    isSideQuest: true,
    category: 'esnaf',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Çarşının Yatırımcı Ortağı',
    description: 'En az 2 komşu dükkana veya konsey kurumuna ortaklık hissesi al.',
    icon: '💎',
    metric: 'partnered_shops',
    targetValue: 2,
    rewardCash: 16000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_elite_council',
    tier: 0,
    isSideQuest: true,
    category: 'esnaf',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Üst Düzey İş Konseyi Masası',
    description: '3+ şubeye ulaşıp Üst Sınıf İş Konseyi ile en az 3 stratejik protokol imzala.',
    icon: '🏛️',
    metric: 'elite_deals',
    targetValue: 3,
    rewardCash: 45000,
    rewardBrandRep: 6,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_rival_monopoly',
    tier: 0,
    isSideQuest: true,
    category: 'rekabet',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Mahalle Tekeli Zaferi',
    description: 'Esnaf rekabetinde en az 2 rakip dönercinin pazar payını %10 altına düşürüp iflas ettir.',
    icon: '⚔️',
    metric: 'rivals_defeated',
    targetValue: 2,
    rewardCash: 22000,
    rewardBrandRep: 6,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_homegrown_mgr',
    tier: 0,
    isSideQuest: true,
    category: 'yonetim',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Çıraktan Müdürlüğe Vefa',
    description: 'Kendi dükkanında yetişen en az 2 Baş Ustayı %100 sadakatle Şube Müdürü yap.',
    icon: '🎖️',
    metric: 'homegrown_managers',
    targetValue: 2,
    rewardCash: 18000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_manager_team',
    tier: 0,
    isSideQuest: true,
    category: 'yonetim',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Otopilot Yönetim Kadrosu',
    description: 'Genel Merkez kadrosunda en az 5 Şube veya Bölge Müdürü istihdam et.',
    icon: '👔',
    metric: 'managers_count',
    targetValue: 5,
    rewardCash: 28000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_family_harmony',
    tier: 0,
    isSideQuest: true,
    category: 'aile',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Huzurlu Ocak, Huzurlu Yuva',
    description: 'Aile Uyumu (Family Harmony) puanını %96 ve üzerine çıkar.',
    icon: '❤️',
    metric: 'family_harmony',
    targetValue: 96,
    rewardCash: 10000,
    rewardBrandRep: 3,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_second_gen',
    tier: 0,
    isSideQuest: true,
    category: 'aile',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Aile Mirası & Omuz Omuza',
    description: 'En az 1 aile üyesini dükkan kadrosuna veya şube yönetimine dahil et.',
    icon: '👨‍👩‍👧‍👦',
    metric: 'family_working',
    targetValue: 1,
    rewardCash: 15000,
    rewardBrandRep: 4,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_franchise_net',
    tier: 0,
    isSideQuest: true,
    category: 'holding',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'İsim Hakkı & Bayilik Ağı',
    description: 'Harita üzerinden en az 2 Bayilik (Franchise) sözleşmesi imzala.',
    icon: '◆',
    metric: 'franchise_count',
    targetValue: 2,
    rewardCash: 35000,
    rewardBrandRep: 5,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_central_wh',
    tier: 0,
    isSideQuest: true,
    category: 'holding',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Soğuk Zincir Lojistik Üssü',
    description: 'Genel Merkez sekmesinden Merkez Depo & Soğuk Zincir Üssünü kur.',
    icon: '🏭',
    metric: 'warehouse_built',
    targetValue: 1,
    rewardCash: 40000,
    rewardBrandRep: 5,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_holding_endgame',
    tier: 0,
    isSideQuest: true,
    category: 'holding',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Dikey Entegre Döner Holdingi',
    description: '5+ şubeye ulaşıp hem Merkez Ar-Ge Mutfağını hem de Bölgesel Besi Çiftliğini kur.',
    icon: '🧪',
    metric: 'holding_investments',
    targetValue: 2,
    rewardCash: 150000,
    rewardBrandRep: 8,
    unlocksMaxBranches: 1
  },
  {
    id: 'q_side_gastronomy_star',
    tier: 0,
    isSideQuest: true,
    category: 'holding',
    tierTitle: '🌟 Özel Ustalık, Esnaf, Rekabet & Holding Görevleri',
    title: 'Altın Şiş Gastronomi Efsanesi',
    description: 'Tüm şubelerde 10 gün kesintisiz %90+ Hijyen ve 85+ İtibar ile Ulusal Gastronomi Yıldızını kazan.',
    icon: '🌟',
    metric: 'gastronomy_star',
    targetValue: 1,
    rewardCash: 200000,
    rewardBrandRep: 12,
    unlocksMaxBranches: 1
  }
];
