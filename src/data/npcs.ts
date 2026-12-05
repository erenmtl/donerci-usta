// ============================================================================
// SOKAK GÖRÜNÜMÜ BİNALARI VE ESNAF NPC VERİLERİ
// ============================================================================

export interface NPCDef {
  id: string;
  name: string;
  shopName: string;
  shopType: string;
  icon: string;
  buildingColor: string;
  signColor: string;
  personality: string;
  backstory: string;
  canPartner: boolean;
  partnerBaseValuation: number; // Ortaklık için baz dükkan değeri (TL)
  dailyDividendBase: number;    // %100 hisse için günlük baz kar
  dealOffer: {
    minRelation: number;
    title: string;
    description: string;
    effectKey: string;
  };
  dialogues: Array<{
    greeting: string;
    options: Array<{
      text: string;
      relationDelta: number;
      cashCost?: number;
      energyCost?: number;
      reply: string;
      specialAction?: 'activate_deal' | 'gossip' | 'partner_info';
    }>;
  }>;
}

export const STREET_NPCS: NPCDef[] = [
  {
    id: 'kasap_hasan',
    name: 'Kasap Hasan Abi',
    shopName: 'Öz Güven Kasabı',
    shopType: 'Kasap',
    icon: '🥩',
    buildingColor: '#7f2424',
    signColor: '#ef5350',
    personality: 'Babacan, dobra, veresiyeden hoşlanmaz ama dürüst esnafı kollar.',
    backstory: '35 yıldır aynı tezgâhta satır sallıyor. Trakya ve Balıkesir besicilerini bizzat tanır.',
    canPartner: true,
    partnerBaseValuation: 160000,
    dailyDividendBase: 2200,
    dealOffer: {
      minRelation: 70,
      title: 'Toptan Yaprak & Tavuk Eti İndirimi (%18)',
      description: 'Kasap Hasan Abi sana özel et ve tavuk tedarikinde %18 esnaf indirimi yapar.',
      effectKey: 'meat_discount_18'
    },
    dialogues: [
      {
        greeting: 'Bereketli olsun komşu! Senin dönerin kokusu yine bütün sokağı sardı.',
        options: [
          {
            text: 'Sağ ol Hasan Abi, gel bir çayımı iç, etlerin terbiyesini konuşalım.',
            relationDelta: 8,
            energyCost: 6,
            reply: 'Eyvallah usta! Bak sana söyleyeyim, sinirini iyi ayıklarsan senin dönerin üstüne kimse çıkamaz.'
          },
          {
            text: 'Hasan Abi, bu et fiyatlarına yine zam gelmiş, bize bir güzellik yapamaz mısın?',
            relationDelta: 4,
            reply: 'Vallahi yem fiyatları uçtu komşu. Ama aramız iyi oldukça seni ezdirmem, sözüm söz.',
            specialAction: 'activate_deal'
          },
          {
            text: 'Senin kasap dükkanını büyütmeyi düşünüyor musun? Ortaklık konuşalım.',
            relationDelta: 3,
            reply: 'Soğuk hava deposunu yenilemek istiyorum. Sermaye koyarsan kârı hakça bölüşürüz.',
            specialAction: 'partner_info'
          }
        ]
      }
    ]
  },
  {
    id: 'firinci_ayse',
    name: 'Fırıncı Ayşe Abla',
    shopName: 'Bereket Taş Fırını',
    shopType: 'Fırın',
    icon: '🥖',
    buildingColor: '#8d5524',
    signColor: '#ffb74d',
    personality: 'Çalışkan, sabah 4’te fırını açar, mahallenin ablasıdır.',
    backstory: 'Eşiyle kurduğu taş fırını yıllardır tek başına çekip çeviriyor. Tombik pidesi ve lavaşı meşhurdur.',
    canPartner: true,
    partnerBaseValuation: 130000,
    dailyDividendBase: 1750,
    dealOffer: {
      minRelation: 65,
      title: 'Sıcak Lavaş & Tombik Ekmek Anlaşması (%20 İndirim)',
      description: 'Lavaş ve ekmek maliyetin %20 düşer, tazelik süresi +2 gün uzar.',
      effectKey: 'bread_discount_20'
    },
    dialogues: [
      {
        greeting: 'Hoş geldin ustam! Fırından yeni susamlı tombik çıkardım, dumanı üstünde.',
        options: [
          {
            text: 'Ellerine sağlık Ayşe Abla, senin pideler olmasa bizim döner yarım kalır.',
            relationDelta: 9,
            energyCost: 5,
            reply: 'Estağfurullah komşum, o senin elinin lezzeti! Sabah ilk tepsiyi hep senin dükkana ayırıyorum.'
          },
          {
            text: 'Ayşe Abla, günlük düzenli lavaş-pide anlaşması yapalım mı?',
            relationDelta: 5,
            reply: 'Sen yeter ki iste! Aramızdaki güven tamamsa sana fırın geliş fiyatından veririm.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'cayci_riza',
    name: 'Çaycı Rıza Amca',
    shopName: 'Çınaraltı Çay Ocağı',
    shopType: 'Çay Ocağı',
    icon: '☕',
    buildingColor: '#2e5736',
    signColor: '#81c784',
    personality: 'Mahallenin haber ajansı. Kimin borcu var, zabıta ne zaman gelecek her şeyi bilir.',
    backstory: 'Emekli olduktan sonra çay ocağını açtı. Bütün esnafa askısıyla çay dağıtır.',
    canPartner: true,
    partnerBaseValuation: 75000,
    dailyDividendBase: 1100,
    dealOffer: {
      minRelation: 60,
      title: 'Mahalle İstihbaratı & Müşteri Yönlendirme',
      description: 'Rıza Amca çay içmeye gelenleri senin dükkana yönlendirir (+8 İtibar ve denetim uyarısı).',
      effectKey: 'tea_intel_boost'
    },
    dialogues: [
      {
        greeting: 'Gel bakalım dönerlerin sultanı! Tavşan kanı çayım yeni demlendi.',
        options: [
          {
            text: 'Bütün esnafa benden çay dağıt Rıza Amca! (250 TL)',
            relationDelta: 14,
            cashCost: 250,
            reply: 'Hay yaşa be! Esnaf dediğin eli açık olur, bütün çarşı senin hayrına içiyor şimdi.'
          },
          {
            text: 'Mahallede ne var ne yok Rıza Amca? Kulağına bir şey çalındı mı?',
            relationDelta: 6,
            energyCost: 5,
            reply: 'Belediye zabıtası bu hafta hijyen denetimine çıkacakmış diyorlar. Bir de altın fiyatları hareketli!',
            specialAction: 'gossip'
          },
          {
            text: 'Rıza Amca senin çayları bizim müşterilere de ikram edelim, ortak çalışalım.',
            relationDelta: 5,
            reply: 'Başım üstüne! Yemek üstü çayı benden içen müşteriye senin döneri överim.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'manav_cevdet',
    name: 'Manav Cevdet',
    shopName: 'Yeşilova Manavı',
    shopType: 'Manav',
    icon: '🍅',
    buildingColor: '#33691e',
    signColor: '#aed581',
    personality: 'Biraz tez canlı, sabah halden en iyi domatesi ve patatesi seçer.',
    backstory: 'Babası da hallerde komisyoncuydu. Salkım domatesin ve kızartmalık Afyon patatesinin ustasıdır.',
    canPartner: true,
    partnerBaseValuation: 95000,
    dailyDividendBase: 1350,
    dealOffer: {
      minRelation: 65,
      title: 'Hal Fiyatına Sebze & Patates (%20 İndirim)',
      description: 'Sebze garnitür ve patates alımlarında %20 indirim sağlar.',
      effectKey: 'veggie_discount_20'
    },
    dialogues: [
      {
        greeting: 'Ustam bak bu domatesler tarladan bu sabah geldi, dönerin içinde lokum gibi erir!',
        options: [
          {
            text: 'Senin seçtiğin mal hiç çürük çıkmaz Cevdet, hal işini biliyorsun.',
            relationDelta: 8,
            energyCost: 5,
            reply: 'Eyvallah ustam! Esnaf esnafın aynasıdır, sana kötü domates verirsem benim adım kirlenir.'
          },
          {
            text: 'Cevdet, sebze ve patateste haftalık sabit anlaşma yapalım mı?',
            relationDelta: 4,
            reply: 'Halden kendi kasamla senin kasayı bir getiririm, nakliyeden düşeriz!',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'emlakci_murat',
    name: 'Emlakçı Murat Bey',
    shopName: 'Kral Emlak & Yatırım',
    shopType: 'Emlakçı',
    icon: '🏢',
    buildingColor: '#1a4367',
    signColor: '#4fc3f7',
    personality: 'Kurnaz, ağzı iyi laf yapar, mahalledeki her kiralık/satılık mülkü takip eder.',
    backstory: 'Mahalledeki kentsel dönüşüm ve dükkan devirlerinden komisyon alarak büyüdü.',
    canPartner: false,
    partnerBaseValuation: 200000,
    dailyDividendBase: 2500,
    dealOffer: {
      minRelation: 70,
      title: 'Gayrimenkul & Yan Şube İndirimi (%15)',
      description: 'Dükkan büyütme, yeni şube açma ve emlak yatırımlarında %15 komisyon indirimi sağlar.',
      effectKey: 'realestate_discount_15'
    },
    dialogues: [
      {
        greeting: 'Ooo mahallemizin parlayan yıldızı! İşler tıkırında bakıyorum, kasalar doluyor.',
        options: [
          {
            text: 'Şükür Murat Bey, gel bugün öğlen sana özel tereyağlı İskender ikram edeyim.',
            relationDelta: 10,
            cashCost: 150,
            reply: 'İşte vizyoner esnaf! Senin İskender’e hayır denmez, kelepir dükkan düşerse ilk sana haber vereceğim.'
          },
          {
            text: 'Murat Bey, dükkanı büyütmek veya yan sokağa şube açmak için fırsat var mı?',
            relationDelta: 5,
            reply: 'Elimde çok güzel portföyler var. Dostluğumuz pekişirse komisyonda sana büyük kıyak geçerim.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'kafe_berkay',
    name: 'Barista Berkay',
    shopName: 'Üçüncü Nesil Roast Cafe',
    shopType: 'Kafe',
    icon: '🧋',
    buildingColor: '#4a354f',
    signColor: '#ce93d8',
    personality: 'Sosyal medya kurdu, gençlerle arası çok iyi, influencer tanıdıkları var.',
    backstory: 'Üniversiteden mezun olunca mahallede modern bir kahveci açtı.',
    canPartner: true,
    partnerBaseValuation: 145000,
    dailyDividendBase: 1950,
    dealOffer: {
      minRelation: 65,
      title: 'Sosyal Medya & Influencer Tanıtımı',
      description: 'Berkay gençleri ve gurme bloggerları dükkanına yönlendirir (Öğrenci & Turist akışı +%15).',
      effectKey: 'social_media_boost'
    },
    dialogues: [
      {
        greeting: 'Selam Usta! Dün senin tavuk dürümden yedim, story attım 500 kişi sordu valla!',
        options: [
          {
            text: 'Eyvallah Berkay! Gençlerin dilinden sen anlıyorsun, bize de sosyal medyayı öğret.',
            relationDelta: 9,
            energyCost: 5,
            reply: 'Ne demek usta! Döner keserken bir Reels çekeriz, bütün şehir senin dükkanı konuşur.'
          },
          {
            text: 'Menü sonrası kahve-döner çapraz kampanyası yapalım mı?',
            relationDelta: 5,
            reply: 'Harika fikir! Senin fişle gelene kahve indirimli, benim müşteriye senin döner önerili!',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'rakip_sahin',
    name: 'Rakip Şahin Usta',
    shopName: 'Şahin Mega Döner',
    shopType: 'Rakip Dönerci',
    icon: '⚔️',
    buildingColor: '#5c1919',
    signColor: '#ff5252',
    personality: 'Hırslı, fiyat kırarak müşteri çalmaya çalışır ama saygı duyarsa centilmence yarışır.',
    backstory: 'Sokağın diğer ucunda kampanyalı döner satıyor. İlişkin çok düşerse fiyat savaşı başlatır.',
    canPartner: true,
    partnerBaseValuation: 210000,
    dailyDividendBase: 2800,
    dealOffer: {
      minRelation: 75,
      title: 'Esnaf Centilmenlik Anlaşması (Fiyat Savaşı Biter)',
      description: 'Şahin Usta fiyat kırmayı bırakır, yoğun günlerde taşan müşterileri birbirinize paslarsınız.',
      effectKey: 'rival_truce'
    },
    dialogues: [
      {
        greeting: 'Bakıyorum yine kapının önünde kuyruk yapmaya çalışıyorsun komşu...',
        options: [
          {
            text: 'Rızkı veren Allah Şahin Usta, bu sokakta ikimize de ekmek var. Gel çay içelim.',
            relationDelta: 10,
            energyCost: 6,
            reply: 'Doğru dedin usta... Ucuz etle fiyat kırmaktan ben de yoruldum, kaliteyle yarışalım.'
          },
          {
            text: 'Fiyat kırmayı bırakıp mahallede ortak taban fiyat belirleyelim.',
            relationDelta: 5,
            reply: 'Bak bu aklıma yattı. Aramızdaki güven tamamsa birbirimizin ayağına basmayalım.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  }
];

/**
 * 3+ şubeye ulaşıldığında oyuncunun muhatap olduğu Üst Sınıf / Holding & Ulusal İş Konseyi figürleri.
 * (3+ şubede yerel mahalle esnafı ilişkilerini Şube Müdürleri devralır.)
 */
export const ELITE_NPCS: NPCDef[] = [
  {
    id: 'elite_belediye',
    name: 'Başkan Selim Kaya',
    shopName: 'Büyükşehir Belediyesi & İmar Konseyi',
    shopType: 'Kamu & İmar',
    icon: '🏛️',
    buildingColor: '#1b3a5c',
    signColor: '#63b3ed',
    personality: 'Prestije, hijyene ve istihdama önem verir. Kentin gastronomik markalarını destekler.',
    backstory: 'Büyükşehir belediye başkanı. Temiz ve yüksek istihdam sağlayan yerli zincirlere ruhsat ve kaldırım kolaylığı sağlar.',
    canPartner: false,
    partnerBaseValuation: 900000,
    dailyDividendBase: 0,
    dealOffer: {
      minRelation: 68,
      title: 'Belediye Prestij & Ruhsat Kalkanı (-%15 Kira & +Şehir İtibarı)',
      description: 'Tüm şubelerde ruhsat/tabela kolaylığı, belediye kira teşviki (%15 düşüş) ve şehir itibarında günlük prestij artışı sağlar.',
      effectKey: 'elite_municipal_shield'
    },
    dialogues: [
      {
        greeting: 'Hoş geldiniz, şehrimizin yükselen gastronomi markasını ağırlamaktan mutluluk duyuyoruz.',
        options: [
          {
            text: 'Şehrimizde 100 gence istihdam ve aşevi desteği sözü veriyoruz (-3.500 ₺)',
            relationDelta: 14,
            cashCost: 3500,
            reply: 'İşte örnek iş insanı duruşu! Belediye festivalinde ana sponsor olarak markanızı öne çıkaracağız.'
          },
          {
            text: 'Yeni cadde ve meydan şubelerimiz için ruhsat ve kira teşvik protokolü imzalayalım.',
            relationDelta: 6,
            energyCost: 6,
            reply: 'Hijyen standartlarınız mükemmel olduğu sürece belediyemizin kapısı size her zaman açıktır.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'elite_avm_ceo',
    name: 'Leyla Hanım (CEO)',
    shopName: 'Anadolu AVM & Gayrimenkul Holdingi',
    shopType: 'AVM & Emlak Holding',
    icon: '🏙️',
    buildingColor: '#283655',
    signColor: '#f5c76b',
    personality: 'Rakamlarla konuşur, yüksek cirolu kurumsal markalara AVM yemek katlarında öncelik verir.',
    backstory: 'Türkiye genelinde 24 büyük AVM ve prestijli cadde portföyünü yöneten gayrimenkul devinin CEO’su.',
    canPartner: true,
    partnerBaseValuation: 780000,
    dailyDividendBase: 9800,
    dealOffer: {
      minRelation: 70,
      title: 'AVM & Cadde Portföy Anlaşması (-%18 Şube Açılış Maliyeti)',
      description: 'Yeni şube açılış maliyetlerinde %18 holding indirimi ve tüm şubelerde +%8 müşteri trafiği sağlar.',
      effectKey: 'elite_mall_portfolio'
    },
    dialogues: [
      {
        greeting: 'Toplantımıza hoş geldiniz. Zincirinizin büyüme metrikleri yönetim kurulumuzun dikkatini çekti.',
        options: [
          {
            text: 'Yeni açılacak AVM yemek katları için kurumsal lansman daveti verelim (-4.500 ₺)',
            relationDelta: 13,
            cashCost: 4500,
            reply: 'Harika bir sunum! En işlek köşe dükkanlarımızda markanıza öncelikli tahsis yapacağız.'
          },
          {
            text: 'Türkiye genelinde şube açılış komisyon indirimi protokolünü yürürlüğe koyalım.',
            relationDelta: 5,
            energyCost: 6,
            reply: 'Güvenimiz tam. Holding portföyümüzden açacağınız her şubede %18 avantajlı koşulları tanımlıyorum.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'elite_et_kombina',
    name: 'Hacı Ekrem Bey',
    shopName: 'Trakya & Anadolu Et Entegre Kombinası',
    shopType: 'Sanayi & Tedarik',
    icon: '🥩',
    buildingColor: '#5c1f1f',
    signColor: '#f68773',
    personality: 'Ağırbaşlı Anadolu sanayicisi; sözünün eri olan büyük zincirlerle uzun vadeli kontrat yapar.',
    backstory: 'Ülkenin en büyük soğuk zincir et entegre tesislerinin sahibi. Günde tonlarca yaprak et sevk eder.',
    canPartner: true,
    partnerBaseValuation: 850000,
    dailyDividendBase: 11200,
    dealOffer: {
      minRelation: 68,
      title: 'Ulusal Et Kombinası Kontratı (-%15 Tüm Zincir Et Maliyeti)',
      description: 'Tüm şubelerde et ve tavuk maliyetini kalıcı %15 düşürür, tedarik krizi darbesini azaltır.',
      effectKey: 'elite_meat_contract'
    },
    dialogues: [
      {
        greeting: 'Hoş geldin evladım, küçük ocaktan holding patronluğuna çıktığını duyduk, helal olsun.',
        options: [
          {
            text: 'Tesislerinizi ziyaret edip yıllık tonaj taahhüt yemeği düzenleyelim (-3.000 ₺)',
            relationDelta: 12,
            cashCost: 3000,
            reply: 'Senin gibi kaliteden şaşmayan markayla çalışmak bizim için de şereftir.'
          },
          {
            text: 'Tüm Türkiye şubelerimiz için sabit %15 iskonto kontratını imzalayalım.',
            relationDelta: 5,
            energyCost: 5,
            reply: 'İmzalar atıldı! Soğuk zincir tırlarımız ilk olarak senin depolarına uğrayacak.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'elite_banka_gm',
    name: 'Kenan Aksoy (Genel Müdür)',
    shopName: 'Anadolu Ticaret & Yatırım Bankası',
    shopType: 'Finans & Bankacılık',
    icon: '🏦',
    buildingColor: '#163a35',
    signColor: '#38d39f',
    personality: 'Soğukkanlı finansçı; bilanço disiplinini ve nakit akışını sever.',
    backstory: 'Ülkenin önde gelen ticari bankalarından birinin genel müdürü. Holdinglere özel kredi limitleri ve yatırım fonları sunar.',
    canPartner: true,
    partnerBaseValuation: 960000,
    dailyDividendBase: 12800,
    dealOffer: {
      minRelation: 72,
      title: 'Holding Hazine & Özel Faiz Protokolü (+%25 Yatırım Getirisi)',
      description: 'Mevduat/yatırım günlük getirilerinizi %25 artırır ve günlük holding genel giderinde %12 finansman avantajı sağlar.',
      effectKey: 'elite_bank_treasury'
    },
    dialogues: [
      {
        greeting: 'Bilançonuzu inceledik; döner sektöründe nadir görülen bir nakit akışı disiplininiz var.',
        options: [
          {
            text: 'Kurumsal POS ve maaş hesaplarını bankanıza taşıyalım (-2.500 ₺ protokol)',
            relationDelta: 12,
            cashCost: 2500,
            reply: 'Mükemmel karar! Holdinginizi VIP Hazine Müşterisi statüsüne yükselttik.'
          },
          {
            text: 'Holding Hazine ve düşük komisyon protokolünü aktif edelim.',
            relationDelta: 5,
            energyCost: 5,
            reply: 'Anlaşmamız yürürlüğe girdi; artık yatırım getirilerinizde özel banka oranları geçerli.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'elite_medya',
    name: 'Defne Soyer',
    shopName: 'Ulusal Medya & Gurme TV Grubu',
    shopType: 'Medya & PR',
    icon: '📺',
    buildingColor: '#452459',
    signColor: '#b794f4',
    personality: 'Trendleri belirler, tek bir yayınla bir markayı tüm Türkiye’de konuşulur hale getirir.',
    backstory: 'En çok izlenen gastronomi belgesellerinin ve ulusal reklam ağının baş yapımcısı.',
    canPartner: true,
    partnerBaseValuation: 690000,
    dailyDividendBase: 8900,
    dealOffer: {
      minRelation: 66,
      title: 'Ulusal Prime-Time & Kriz Kalkanı (+%10 Trafik & +Ülke İtibarı)',
      description: 'Tüm şubelerde kalıcı +%10 marka trafiği sağlar ve marka skandallarının ülke itibarına etkisini azaltır.',
      effectKey: 'elite_media_shield'
    },
    dialogues: [
      {
        greeting: 'Merhaba! Türkiye’nin en hızlı büyüyen döner zincirinin hikayesini belgesel yapmak istiyoruz.',
        options: [
          {
            text: 'Gala gecesi ve ulusal gurme tadım etkinliğine sponsor olalım (-4.000 ₺)',
            relationDelta: 14,
            cashCost: 4000,
            reply: 'Tüm kanallarda ve sosyal medyada manşet oldunuz! Marka bilinirliğiniz uçuşa geçti.'
          },
          {
            text: 'Yıllık medya görünürlüğü ve PR kalkanı anlaşmasını imzalayalım.',
            relationDelta: 5,
            energyCost: 5,
            reply: 'Harika! Bundan sonra markanız ulusal yayınlarımızda daima pozitif konumlanacak.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  },
  {
    id: 'elite_ticaret_odasi',
    name: 'Orhan Başkan',
    shopName: 'Türkiye Ticaret & Franchise Konseyi',
    shopType: 'Ticaret Odası',
    icon: '⚖️',
    buildingColor: '#2d3748',
    signColor: '#fbd38d',
    personality: 'Bayileşme, vergi teşvikleri ve ulusal marka standartlarının duayeni.',
    backstory: 'Türkiye genelindeki perakende ve gastronomi zincirlerinin çatı konseyinin başkanı.',
    canPartner: false,
    partnerBaseValuation: 820000,
    dailyDividendBase: 0,
    dealOffer: {
      minRelation: 70,
      title: 'Ulusal Franchise & Vergi Teşvik Belgesi (-%30 Kurumsal Vergi & +%20 Bayi Geliri)',
      description: 'Şubelerin kurumsal vergi yükünü %30 azaltır ve bayilik (franchise) peşin isim hakkını %20 artırır.',
      effectKey: 'elite_chamber_incentive'
    },
    dialogues: [
      {
        greeting: 'Yerli bir döner markasının 81 ile yayılma vizyonunu görmek bizi gururlandırıyor.',
        options: [
          {
            text: 'Ulusal Franchise Fuarında ana stant ve gastronomi paneli açalım (-3.800 ₺)',
            relationDelta: 13,
            cashCost: 3800,
            reply: 'Yatırımcılar sıraya girdi! Konseyimizin "Güvenilir Yerli Zincir" ödülüne aday gösterildiniz.'
          },
          {
            text: 'Vergi teşvik ve franchise akreditasyon belgesini onaylayalım.',
            relationDelta: 5,
            energyCost: 5,
            reply: 'Tebrikler! Belgeniz onaylandı, artık hem vergi avantajı hem de yüksek bayi değerlemesi sizde.',
            specialAction: 'activate_deal'
          }
        ]
      }
    ]
  }
];

export function createInitialNpcStateMap(defs: NPCDef[], baseRelation = 55, seedOffset = 0): Record<string, {
  id: string;
  relation: number;
  shopHealth: number;
  hasActiveDeal: boolean;
  partnerShare: number;
  talkedToday: boolean;
}> {
  const map: Record<string, {
    id: string;
    relation: number;
    shopHealth: number;
    hasActiveDeal: boolean;
    partnerShare: number;
    talkedToday: boolean;
  }> = {};
  defs.forEach((npc, idx) => {
    const jitter = ((idx * 7 + seedOffset * 13) % 15) - 6;
    map[npc.id] = {
      id: npc.id,
      relation: Math.max(35, Math.min(82, baseRelation + jitter)),
      shopHealth: 80 + ((idx * 5 + seedOffset) % 15),
      hasActiveDeal: false,
      partnerShare: 0,
      talkedToday: false
    };
  });
  return map;
}

/**
 * Her şube için (3 şube altındayken) yerel mahalle esnafının ismini o şubenin ilçesine göre özelleştirir.
 */
export function getLocalizedStreetNpcLabel(npc: NPCDef, districtName: string, isHq: boolean): { name: string; shopName: string } {
  if (isHq || !districtName) {
    return { name: npc.name, shopName: npc.shopName };
  }
  const shortDist = districtName.split('/')[0].trim();
  const altFirstNames: Record<string, string[]> = {
    kasap_hasan: ['Kasap Süleyman', 'Kasap İrfan', 'Kasap Nuri'],
    firinci_ayse: ['Fırıncı Fatma Abla', 'Fırıncı Cemile', 'Fırıncı Zeki Usta'],
    cayci_riza: ['Çaycı Haydar Amca', 'Çaycı Şükrü', 'Çaycı Veysel'],
    manav_cevdet: ['Manav İzzet', 'Manav Bayram', 'Manav Yaşar'],
    emlakci_murat: ['Emlakçı Serkan Bey', 'Emlakçı Hakan Bey', 'Emlakçı Filiz Hanım'],
    kafe_berkay: ['Barista Emir', 'Barista Selin', 'Barista Doruk'],
    rakip_sahin: ['Rakip Gürkan Usta', 'Rakip İskender Usta', 'Rakip Remzi Usta']
  };
  let hash = 0;
  for (let i = 0; i < shortDist.length; i++) hash = (hash * 31 + shortDist.charCodeAt(i)) % 997;
  const pool = altFirstNames[npc.id];
  const localizedName = pool ? pool[hash % pool.length] : npc.name;
  const localizedShop = `${shortDist} ${npc.shopType}`;
  return { name: localizedName, shopName: localizedShop };
}
