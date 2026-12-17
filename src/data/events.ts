// ============================================================================
// ORGANİK RASTGELE OLAYLAR: HİJYEN, MÜŞTERİ YOĞUNLUĞU, SOSYAL ÇEVRE VE AİLE
// (Manuel Tetiklenmez; Gün İçinde Duruma ve Şansa Göre Kendiliğinden Gelişir)
// ============================================================================

export interface GameEventDef {
  id: string;
  category: 'hijyen' | 'musteri_akisi' | 'esnaf' | 'aile' | 'ekonomi';
  title: string;
  icon: string;
  description: string;
  choices: Array<{
    label: string;
    outcomeText: string;
    effects: {
      cashDelta?: number;
      reputationDelta?: number;
      hygieneDelta?: number;
      energyDelta?: number;
      familyHappinessDelta?: number;
      familyHarmonyDelta?: number; // Aile Uyumunu (ve şube verimliliğini) doğrudan etkiler
      inflationDelta?: number;
      trafficMultiplierDelta?: number; // Günlük müşteri geliş hızını doğrudan etkiler!
      addVeresiye?: { debtorName: string; amount: number; trustScore: number; note: string };
      spawnCompetitor?: { name?: string; marketShare: number; strength: number };
      appointCousinManager?: boolean;
    };
  }>;
}

export const RANDOM_EVENTS: GameEventDef[] = [
  // HİJYEN VE İNTERAKTİF DENETİM OLAYLARI
  {
    id: 'zabita_denetimi',
    category: 'hijyen',
    title: 'Sürpriz Belediye Gıda & Hijyen Denetimi!',
    icon: '👮',
    description: 'Belediye zabıta ve gıda kontrol ekipleri ellerinde termometre ve tutanakla dükkana girdi! Ocak davlumbazını, kesim tezgahını ve dolap soğukluğunu inceliyorlar.',
    choices: [
      {
        label: 'Hemen Profesyonel Buharlı Temizlik ve Filtre Değişimi Yaptır (-1.800 ₺)',
        outcomeText: 'Denetimden tam puan aldın! Cama "Beyaz Bayraklı Hijyenik Esnaf" etiketi yapıştırıldı, yoldan geçen müşterilerin güveni arttı.',
        effects: {
          cashDelta: -1800,
          hygieneDelta: 25,
          reputationDelta: 7,
          trafficMultiplierDelta: 0.25
        }
      },
      {
        label: 'Çırakla Hızlıca Tezgahı Toparla ve Kendin İlgilen (-15 Enerji)',
        outcomeText: 'Ufak bir uyarı ile cezadan kurtuldun ama yorucu oldu.',
        effects: {
          energyDelta: -15,
          hygieneDelta: 10
        }
      },
      {
        label: 'Mevcut Halinle Denetime Gir ("Bizim Mutfağımız Açıktır Memur Bey")',
        outcomeText: 'Masalardaki yağ lekeleri yüzünden uyarı tutanağı tutuldu. Gören bazı müşteriler kapıdan döndü.',
        effects: {
          hygieneDelta: -8,
          reputationDelta: -5,
          trafficMultiplierDelta: -0.25
        }
      }
    ]
  },
  {
    id: 'davlumbaz_duman',
    category: 'hijyen',
    title: 'Döner Ocağı Davlumbazı Tıkandı, İçeriyi Duman Bastı!',
    icon: '💨',
    description: 'Öğle servisinin ortasında bacanın yağ filtresi tıkandı. Salonun içine ağır bir yağ kokusu ve duman yayılıyor, oturan müşteriler öksürmeye başladı!',
    choices: [
      {
        label: 'Acil Bacacı Çağır ve Havalandırmayı Yenile (-1.400 ₺)',
        outcomeText: 'Usta 20 dakikada filtreyi temizledi, dükkan ferahladı. Müşteriler duyarlılığını takdir etti.',
        effects: {
          cashDelta: -1400,
          hygieneDelta: 18,
          reputationDelta: 4,
          trafficMultiplierDelta: 0.15
        }
      },
      {
        label: 'Kapıyı Pencereyi Açıp Kendin Silmeye Çalış (-20 Enerji)',
        outcomeText: 'Duman biraz dağıldı ama içerisi soğudu ve bugün müşteri akışı yavaşladı.',
        effects: {
          energyDelta: -20,
          hygieneDelta: -5,
          trafficMultiplierDelta: -0.20
        }
      }
    ]
  },
  {
    id: 'musteri_hijyen_sikayeti',
    category: 'hijyen',
    title: 'Titiz Müşteriden Masa ve Bardak Şikayeti!',
    icon: '🧼',
    description: 'Salonda oturan bir aile müşterisi sesini yükseltti: "Ustam masalar yapış yapış, ayran maşrapası da tam yıkanmamış! Böyle esnaflık olur mu?"',
    choices: [
      {
        label: 'Özür Dile, Hesabı Alma ve Tüm Salonu Dezenfekte Et (-450 ₺, -10 Enerji)',
        outcomeText: 'Müşterinin gönlünü aldın, diğer masalar da temizliği görünce rahatladı.',
        effects: {
          cashDelta: -450,
          energyDelta: -10,
          hygieneDelta: 16,
          reputationDelta: 3
        }
      },
      {
        label: '"Yoğunluktan Yetişemiyoruz Kardeşim" Deyip Geç',
        outcomeText: 'Müşteri sinirle kalkıp sosyal medyada kötü yorum yazdı. Bugün dükkana giren çıkan azaldı!',
        effects: {
          hygieneDelta: -10,
          reputationDelta: -7,
          trafficMultiplierDelta: -0.30
        }
      }
    ]
  },

  // MÜŞTERİ YOĞUNLUĞUNU DOĞRUDAN ETKİLEYEN SOKAK & ÇEVRE OLAYLARI
  {
    id: 'belediye_kazi_calismasi',
    category: 'musteri_akisi',
    title: 'Dükkan Önünde Belediye Asfalt ve Boru Kazısı!',
    icon: '🚧',
    description: 'Sabah kepengi bir açtın ki belediye kepçesi dükkanın tam önündeki kaldırımı kazıyor! Toz toprak içinde kalan sokaktan yayalar geçemiyor.',
    choices: [
      {
        label: 'Geçici Ahşap Köprü Kur ve İşçilere Dürüm-Çay İkram Et (-750 ₺)',
        outcomeText: 'İşçiler senin dükkanın önünü hemen düzeltip geçiş açtı, üstüne şantiye ekibi de senden döner yedi!',
        effects: {
          cashDelta: -750,
          reputationDelta: 5,
          trafficMultiplierDelta: 0.15
        }
      },
      {
        label: 'Camları Kapatıp Kazının Bitmesini Bekle',
        outcomeText: 'Kaldırım kapalı olduğu için bugün yaya müşterilerin neredeyse yarısı dükkana giremedi.',
        effects: {
          hygieneDelta: -8,
          trafficMultiplierDelta: -0.40
        }
      }
    ]
  },
  {
    id: 'saganak_yagmur_firtina',
    category: 'musteri_akisi',
    title: 'Şiddetli Sağanak Yağmur Sokağı Boşalttı!',
    icon: '🌧️',
    description: 'Bardaktan boşanırcasına yağmur başladı. Sokakta yürüyen kimse kalmadı, yaya müşteri akışı bıçak gibi kesildi.',
    choices: [
      {
        label: 'Yağmurdan Kaçanlara Sıcak Mercimek Çorbası & Çay İkramı Duyur (-500 ₺)',
        outcomeText: 'Islanan mahalleli ve öğrenciler sığınmak için dükkanına doluştu, içerisi sıcacık muhabbetle doldu!',
        effects: {
          cashDelta: -500,
          reputationDelta: 6,
          trafficMultiplierDelta: 0.20
        }
      },
      {
        label: 'Ocağın Ateşini Kısıp Sakin Bir Gün Geçir (+15 Enerji)',
        outcomeText: 'Bugün müşteri çok az geldi ama sen de biraz soluklanmış oldun.',
        effects: {
          energyDelta: 15,
          trafficMultiplierDelta: -0.45
        }
      }
    ]
  },
  {
    id: 'rakip_fiyat_kampanyasi',
    category: 'musteri_akisi',
    title: 'Rakip Şahin Usta "Yarı Fiyatına Döner" Pankartı Astı!',
    icon: '📢',
    description: 'Sokağın başındaki rakip dönerci kapısına dev hoparlör koyup ucuz kampanya başlattı. Sokaktaki kalabalık oraya doğru kayıyor!',
    choices: [
      {
        label: 'Kaliteden Ödün Verme, Kapı Önünde Sıcak Yaprak Döner Tadımı Yap (-800 ₺)',
        outcomeText: 'Gerçek etin kokusunu ve lezzetini tadan müşteriler rakibin ucuz kıymalı dönerini bırakıp sana döndü!',
        effects: {
          cashDelta: -800,
          reputationDelta: 6,
          trafficMultiplierDelta: 0.25
        }
      },
      {
        label: 'Bugünlük Günlük İndirimli "Dürüm + Ayran" Menüsü Çıkar (-400 ₺)',
        outcomeText: 'Müşteri kaybını önledin, dükkanın temposu korundu.',
        effects: {
          cashDelta: -400,
          trafficMultiplierDelta: 0.05
        }
      },
      {
        label: 'Hiçbir Şey Yapma ("Herkesin Rızkı Kendine")',
        outcomeText: 'Fiyata duyarlı müşterilerin bir kısmı bugün rakibe gitti.',
        effects: {
          trafficMultiplierDelta: -0.35
        }
      }
    ]
  },
  {
    id: 'derbi_maci',
    category: 'musteri_akisi',
    title: 'Mahallede Büyük Derbi Heyecanı!',
    icon: '⚽',
    description: 'Bu akşam büyük maç var. Kahveler ve sokak şimdiden formalı taraftarlarla dolmaya başladı.',
    choices: [
      {
        label: 'Şişe Ekstra Et Tak ve "Taraftar Dürüm + Şalgam" Kampanyası Başlat (-1.200 ₺)',
        outcomeText: 'Taraftarlar maç öncesi dükkanın önünde kuyruk oluşturdu, satışlar patladı!',
        effects: {
          cashDelta: -1200,
          reputationDelta: 5,
          energyDelta: -15,
          trafficMultiplierDelta: 0.50
        }
      },
      {
        label: 'Normal Hazırlıkla Devam Et',
        outcomeText: 'Maç hareketliliği sayesinde yine de güzel müşteri geldi.',
        effects: {
          trafficMultiplierDelta: 0.20
        }
      }
    ]
  },

  // ESNAF, VERESİYE VE AİLE OLAYLARI
  {
    id: 'veresiye_hamdi',
    category: 'esnaf',
    title: 'Emekli Hamdi Abi Veresiye İstiyor',
    icon: '📓',
    description: 'Mahallenin eski sakinlerinden Hamdi Abi mahcup bir şekilde kasaya yanaştı: "Ustam maaşa 10 gün kaldı, torunlar döner çekti, 4 porsiyonu deftere yazsak olur mu?"',
    choices: [
      {
        label: 'Deftere Yaz ve Yanına Tatlı İkram Et ("Lafı mı olur Hamdi Abi!")',
        outcomeText: 'Hamdi Abi gözleri dolarak teşekkür etti. Mahallede esnaflığın övüldü, veresiye defterine 850 ₺ yazıldı.',
        effects: {
          reputationDelta: 5,
          trafficMultiplierDelta: 0.15,
          addVeresiye: {
            debtorName: 'Emekli Hamdi Abi',
            amount: 850,
            trustScore: 88,
            note: 'Emekli maaşı yatınca ödeyecek'
          }
        }
      },
      {
        label: 'Sadece Dönerleri Veresiye Yaz',
        outcomeText: 'Hamdi Abi teşekkür edip paketleri aldı. Veresiye defterine 650 ₺ eklendi.',
        effects: {
          reputationDelta: 2,
          addVeresiye: {
            debtorName: 'Emekli Hamdi Abi',
            amount: 650,
            trustScore: 85,
            note: 'Torunlara döner paketi'
          }
        }
      },
      {
        label: 'Kibarca Reddet ("Vallahi toptancıya ödemem var abi")',
        outcomeText: 'Hamdi Abi boynunu büküp çıktı. Gören komşular biraz soğuk baktı.',
        effects: {
          reputationDelta: -4,
          trafficMultiplierDelta: -0.10
        }
      }
    ]
  },
  {
    id: 'kacan_musteri',
    category: 'esnaf',
    title: 'Hesabı Ödemeden Kaçan Müşteri!',
    icon: '🏃',
    description: 'Kalabalık öğle servisinde iki porsiyon İskender ve künefe yiyen bir müşteri telefonla konuşuyormuş gibi yapıp sokağa doğru koşmaya başladı!',
    choices: [
      {
        label: 'Önlüğü Çıkarıp Peşinden Koş! (-18 Enerji)',
        outcomeText: 'Sokağın başında yakaladın! Cüzdanından hesabı kuruşu kuruşuna aldın, esnaf alkışladı.',
        effects: {
          cashDelta: 650,
          energyDelta: -18,
          reputationDelta: 3
        }
      },
      {
        label: 'Dükkanı Boş Bırakma, Tezgahtaki Müşterilerle İlgilen',
        outcomeText: 'Hesap kaçtı ama o sırada tezgahtaki diğer müşterilerin siparişi aksamadı.',
        effects: {
          cashDelta: -450
        }
      }
    ]
  },
  {
    id: 'aile_erken_gel',
    category: 'aile',
    title: 'Evden Telefon: "Bu Akşam Erken Gel"',
    icon: '🏠',
    description: 'Ailen aradı: "Günlerdir yüzünü sadece gece yarısı görüyoruz. Bu akşam dükkanı biraz erken bırakıp birlikte sıcak bir yemek yiyelim."',
    choices: [
      {
        label: 'Akşam Servisini Çırağa Bırakıp Ailene Koş',
        outcomeText: 'Akşam müşteri akışı biraz yavaşladı ama evdeki kahkahalar ve huzur her şeye değdi.',
        effects: {
          familyHappinessDelta: 15,
          energyDelta: 15,
          trafficMultiplierDelta: -0.20
        }
      },
      {
        label: 'Eve Sıcak İskender ve Künefe Paketi Gönderip Çalışmaya Devam Et (-600 ₺)',
        outcomeText: 'Gönüllerini biraz aldın, dükkanın başından da ayrılmamış oldun.',
        effects: {
          cashDelta: -600,
          familyHappinessDelta: 4
        }
      },
      {
        label: '"Ekmek Parası Peşindeyiz" Deyip Kapanışa Kadar Kal',
        outcomeText: 'Dükkan tam kapasite çalıştı ama evde suratlar asıldı.',
        effects: {
          familyHappinessDelta: -10,
          energyDelta: -10
        }
      }
    ]
  },
  {
    id: 'enflasyon_dalgasi',
    category: 'ekonomi',
    title: 'Toptan Et, Un ve Enerji Fiyatlarına Zam!',
    icon: '📈',
    description: 'Piyasalardaki maliyet artışı nedeniyle toptancılar fiyat listesini güncelledi. Menü fiyatlarını ve sokağın alım gücünü dengelemen gerekiyor.',
    choices: [
      {
        label: 'Fiyatları Hemen Yansıtmak Üzere Menü Sekmesini Kontrol Et',
        outcomeText: 'Enflasyon endeksi yükseldi. Menü sekmesinden mahallenin sosyal çevresine uygun fiyat ayarlaması yapabilirsin.',
        effects: {
          inflationDelta: 0.04
        }
      }
    ]
  },

  // FAZ 6: ZİNCİR, ŞUBE VE MARKA KRİZ OLAY KARTLARI
  {
    id: 'zincir_bakanlik_teftisi',
    category: 'hijyen',
    title: 'Tarım ve Gıda Bakanlığı Zincir Genelinde Eşzamanlı Denetim Başlattı!',
    icon: '🔬',
    description: 'Bakanlık müfettişleri şubelerinizden et, sos ve kızartma yağı numuneleri alıyor. Tüm Türkiye basını denetim sonuçlarını bekliyor!',
    choices: [
      {
        label: 'Bağımsız Gıda Laboratuvarı Tut ve Tüm Şubeleri Dezenfekte Et (-3.200 ₺)',
        outcomeText: 'Numuneler %100 dana ve taze tavuk çıktı! Ulusal basında "Örnek Döner Zinciri" olarak haber oldunuz.',
        effects: {
          cashDelta: -3200,
          hygieneDelta: 22,
          reputationDelta: 9,
          trafficMultiplierDelta: 0.30
        }
      },
      {
        label: 'Şube Müdürlerine Güven ve Rutin Belgeleri Sun',
        outcomeText: 'Denetim sorunsuz geçti, müşterilerin markaya güveni tazelendi.',
        effects: {
          hygieneDelta: 6,
          reputationDelta: 3
        }
      }
    ]
  },
  {
    id: 'zincir_kurye_personel_grevi',
    category: 'esnaf',
    title: 'Şube Ustaları ve Paket Kuryeleri Prim & Maaş İyileştirmesi İstiyor!',
    icon: '✊',
    description: 'Artan hayat pahalılığı sonrası şubelerdeki ustalar ve kuryeler öğle servisi öncesi iş yavaşlatma eylemi yaptı.',
    choices: [
      {
        label: 'Tüm Kadroya Bayram İkramiyesi ve Sıcak Yemek Primi Dağıt (-2.800 ₺)',
        outcomeText: 'Personel alkışlarla ocağın başına döndü! Servis hızı ve güler yüz müşterileri mest etti.',
        effects: {
          cashDelta: -2800,
          reputationDelta: 6,
          trafficMultiplierDelta: 0.22
        }
      },
      {
        label: 'Sadece Performansı Yüksek Ustalara Zam Sözü Ver (-1.100 ₺)',
        outcomeText: 'Eylem sona erdi, servis normal seyrine döndü.',
        effects: {
          cashDelta: -1100,
          reputationDelta: 1
        }
      },
      {
        label: 'Talebi Reddet ("Beğenmeyen Önlüğü Bıraksın")',
        outcomeText: 'Bazı kuryeler işi bıraktı, siparişler gecikti ve müşteri şikayetleri arttı.',
        effects: {
          reputationDelta: -7,
          trafficMultiplierDelta: -0.28
        }
      }
    ]
  },
  {
    id: 'zincir_avm_kira_artisi',
    category: 'ekonomi',
    title: 'Dükkan Mülk Sahiplerinden Ek Kira ve Hava Parası Baskısı!',
    icon: '🏢',
    description: 'Merkezi caddedeki mülk sahipleri dönercinin önündeki kuyruğu görünce kira kontratını yenilemek için ek ödeme talep etti.',
    choices: [
      {
        label: 'Emlakçı Murat ve Avukatla Masaya Oturup Peşin Uzlaş (-2.400 ₺)',
        outcomeText: 'Kontrat 5 yıl uzatıldı, tabela ve vitrin yenilendi.',
        effects: {
          cashDelta: -2400,
          reputationDelta: 4
        }
      },
      {
        label: 'Mahalle Esnaf Odasını Devreye Sok (-12 Enerji)',
        outcomeText: 'Esnaf odası araya girdi, makul bir artışla tatlıya bağlandı.',
        effects: {
          energyDelta: -12,
          cashDelta: -950
        }
      }
    ]
  },
  {
    id: 'zincir_ulusal_gurme_haberi',
    category: 'musteri_akisi',
    title: 'Ünlü Gastronomi Kanalı ve Gazete Gurmesi Şubene Geldi!',
    icon: '📺',
    description: 'Türkiye’nin en çok izlenen sokak lezzetleri programı kamerasıyla ocağın önüne geldi. Tüm ülke senin yaprak döner kesimini izleyecek!',
    choices: [
      {
        label: 'Özel Tereyağlı İskender, Soslu Dürüm ve Künefe Şovu Yap (-1.600 ₺)',
        outcomeText: 'Video 2 milyon izlendi! "Türkiye’nin En İyi Döner Ustası" başlığıyla viral oldun, kapıda kuyruk oluştu!',
        effects: {
          cashDelta: -1600,
          reputationDelta: 10,
          trafficMultiplierDelta: 0.45
        }
      },
      {
        label: 'Doğal Esnaf Samimiyetiyle Klasik Dürüm İkram Et (-500 ₺)',
        outcomeText: 'Samimi sohbetin çok sevildi, mahalle ve şehir itibarın yükseldi.',
        effects: {
          cashDelta: -500,
          reputationDelta: 5,
          trafficMultiplierDelta: 0.20
        }
      }
    ]
  },

  // AİLE İLİŞKİLERİ, AKRABA TALEPLERİ VE MAHALLE RAKİBİ AÇILIŞ OLAYLARI
  {
    id: 'aile_amcaoglu_mudurluk',
    category: 'aile',
    title: 'Amcaoğlu Cevahir Yeni Şubeye Müdürlük & Ortaklık İstiyor!',
    icon: '👨‍👦',
    description: 'Memleketten amcan aradı: "Yeğenim maşallah dükkanları büyütmüşsün. Bizim Cevahir boşta, yeni şubenin başına müdür yap da yabancıya gitmesin!" Aile büyükleri kararını bekliyor.',
    choices: [
      {
        label: 'Amcaoğlu Cevahir’i Kırmayıp Şube Müdürü Kadrosuna Al (+14 Aile Uyumu)',
        outcomeText: 'Amcan ve tüm sülale çok sevindi! Cevahir yüksek aile sadakatiyle ama orta seviye yetenekle yönetici kadrosuna katıldı, aile uyumu ve şube morali yükseldi.',
        effects: {
          familyHappinessDelta: 10,
          familyHarmonyDelta: 14,
          appointCousinManager: true
        }
      },
      {
        label: 'Müdürlük Yerine Harçlık Verip Çıraklıktan Başlamasını Öner (-1.500 ₺)',
        outcomeText: 'Amcan biraz homurdansa da harçlığı görünce yumuşadı. İş disiplinin bozulmadı.',
        effects: {
          cashDelta: -1500,
          familyHarmonyDelta: 4,
          reputationDelta: 2
        }
      },
      {
        label: 'Kesin Bir Dille Reddet ("Dükkan İşine Akraba Karıştırmam!")',
        outcomeText: 'Profesyonel duruşunu korudun ama bayram sofrasında soğuk rüzgarlar esti; aile uyumu düştü.',
        effects: {
          familyHappinessDelta: -8,
          familyHarmonyDelta: -14
        }
      }
    ]
  },
  {
    id: 'aile_buyuk_sofra_destegi',
    category: 'aile',
    title: 'Aile Büyüklerinden Pazar Kahvaltısı ve Manevi Destek!',
    icon: '🥘',
    description: 'Eşin ve aile büyükleri yoğun çalışma temponu görünce tüm aileyi ve şube ustalarını büyük bir pazar sofrasında buluşturmak istiyor.',
    choices: [
      {
        label: 'Tüm Aileyi ve Baş Ustaları Ziyafete Davet Et (-1.200 ₺)',
        outcomeText: 'Birlik ve beraberlik duygusu tavan yaptı! Aile uyumu ve şubelerin çalışma verimliliği gözle görülür biçimde arttı.',
        effects: {
          cashDelta: -1200,
          familyHappinessDelta: 14,
          familyHarmonyDelta: 16,
          energyDelta: 15,
          trafficMultiplierDelta: 0.18
        }
      },
      {
        label: 'Kısa Bir Çay Sohbetiyle Yetinip Dükkana Dön',
        outcomeText: 'Yine de aile büyüklerinin hayır duasını aldın.',
        effects: {
          familyHarmonyDelta: 5,
          energyDelta: 5
        }
      }
    ]
  },
  {
    id: 'mahalle_yeni_rakip_acildi',
    category: 'esnaf',
    title: 'Sokağın Karşısına Rakip Dönerci Açıldı: "Meşhur Hakiki Döner"!',
    icon: '⚔️',
    description: 'Sabah bir baktın ki karşı köşedeki boş dükkana dev kırmızı tabelayla "Meşhur Hakiki Döner" açılmış! Palyaço ve balonlarla müşteri çekmeye çalışıyorlar.',
    choices: [
      {
        label: 'Hemen Karşı Hamle Hazırla ve Dükkan Sekmesinden Rekabet Başlat!',
        outcomeText: 'Rakip dönerci mahalle pazarından pay çalmaya başladı. Dükkan veya Harita sekmesindeki "Esnaf Rekabeti" panelinden Damping, El İlanı veya Usta Transferi ile rakibi iflas ettirebilirsin!',
        effects: {
          spawnCompetitor: {
            name: 'Meşhur Hakiki Döner',
            marketShare: 26,
            strength: 68
          }
        }
      },
      {
        label: 'Önce Kapı Önünde Tadım İkramıyla İlk Dalga Müşteriyi Tut (-950 ₺)',
        outcomeText: 'Tadım ikramın sayesinde rakip daha düşük bir pazar payıyla (%18) başlayabildi!',
        effects: {
          cashDelta: -950,
          reputationDelta: 3,
          spawnCompetitor: {
            name: 'Mega Fast Döner',
            marketShare: 18,
            strength: 56
          }
        }
      }
    ]
  },

  // YENİ ÇEŞİTLENDİRİLMİŞ GÜNLÜK ESNAF & SEMT OLAYLARI (Tekrarı Önleyen Geniş Havuz)
  {
    id: 'mahalle_dugun_siparisi',
    category: 'musteri_akisi',
    title: 'Mahalle Düğününden 60 Kişilik Toplu Dürüm Siparişi!',
    icon: '🎉',
    description: 'Yan sokakta düğün telaşı var! Damadın babası koşa koşa geldi: "Ustam 2 saat içinde 60 adet sıcak dürüm ve ayran lazım, yetiştirebilir misin?"',
    choices: [
      {
        label: 'Hemen Ocağı Harla ve Tüm Siparişi Yetiştir (-18 Enerji, +3.400 ₺)',
        outcomeText: 'Düğün konvoyu dürümlerine bayıldı! Hem güzel kazandın hem bütün mahallede adın konuşuldu.',
        effects: {
          cashDelta: 3400,
          energyDelta: -18,
          reputationDelta: 6,
          trafficMultiplierDelta: 0.22
        }
      },
      {
        label: 'Yarısını Hazırla, Kalanını Fırıncı ve Komşularla Bölüş (-8 Enerji, +1.700 ₺)',
        outcomeText: 'Kendini yormadan temiz bir iş çıkardın, mahalle esnafı dayanışmanı takdir etti.',
        effects: {
          cashDelta: 1700,
          energyDelta: -8,
          reputationDelta: 3
        }
      },
      {
        label: 'Dükkan Müşterisini Aksatmamak İçin Kibarca Reddet',
        outcomeText: 'Salondaki düzenli müşterilerin servisi aksamadan devam etti.',
        effects: {
          energyDelta: 4
        }
      }
    ]
  },
  {
    id: 'elektrik_kesintisi_jenerator',
    category: 'hijyen',
    title: 'Mahallede Planlı Elektrik Kesintisi!',
    icon: '⚡',
    description: 'Bölge trafosunda arıza çıktı! Dolapların soğutması ve dükkan ışıkları 3 saatliğine kesildi. Etlerin tazeliği risk altında.',
    choices: [
      {
        label: 'Komşu Sanayiden Acil Jeneratör Kirala (-1.100 ₺)',
        outcomeText: 'Dolaplar soğuk kaldı, ışıklar yandı! Karanlık sokakta tek açık ve ışıl ışıl dükkan sen oldun.',
        effects: {
          cashDelta: -1100,
          hygieneDelta: 8,
          reputationDelta: 4,
          trafficMultiplierDelta: 0.18
        }
      },
      {
        label: 'Dolap Kapaklarını Kapalı Tutup Tüplü Ocakla İdare Et (-10 Enerji)',
        outcomeText: 'Biraz ter döktün ama masrafsız atlattın.',
        effects: {
          energyDelta: -10,
          hygieneDelta: -4,
          trafficMultiplierDelta: -0.10
        }
      }
    ]
  },
  {
    id: 'yemek_bloggeri_gizli_ziyaret',
    category: 'musteri_akisi',
    title: 'Ünlü Sokak Lezzetleri Yorumcusu Masada Oturuyor!',
    icon: '📸',
    description: 'Köşedeki masada telefonuyla her detayı çeken meşhur bir yemek gezgini var. Yaprak dönerin kesimini ve tezgahın temizliğini puanlayacak!',
    choices: [
      {
        label: 'En Özel Yaprak Kesimden İkram Et ve Sosun Hikayesini Anlat (-650 ₺)',
        outcomeText: '"Şehrin gizli hazinesi!" başlığıyla paylaştı. Akşama kadar telefon ve kapı susmadı!',
        effects: {
          cashDelta: -650,
          reputationDelta: 7,
          trafficMultiplierDelta: 0.32
        }
      },
      {
        label: 'Herkese Nasıl Servis Yapıyorsan Öyle Ağırlamaya Devam Et',
        outcomeText: 'Doğallığın ve dürüst porsiyonun çok beğenildi, samimi bir övgü yazısı geldi.',
        effects: {
          reputationDelta: 4,
          trafficMultiplierDelta: 0.14
        }
      }
    ]
  },
  {
    id: 'gece_vardiyasi_fabrika_talebi',
    category: 'esnaf',
    title: 'Yakındaki Hastane ve Fabrika Gece Ekibi Acıktı!',
    icon: '🏥',
    description: 'Nöbetçi hemşireler ve gece vardiyası çalışanları akşam kapanışa yakın sıcak çorba ve tavuk dürüm siparişi vermek için aradı.',
    choices: [
      {
        label: 'Nöbetçilere %15 İndirimli Sıcak Paket Gönder (+1.900 ₺, -12 Enerji)',
        outcomeText: 'Hemşireler ve işçiler dualarla teşekkür etti; artık her hafta düzenli sipariş veriyorlar!',
        effects: {
          cashDelta: 1900,
          energyDelta: -12,
          reputationDelta: 6,
          trafficMultiplierDelta: 0.16
        }
      },
      {
        label: 'Standart Fiyattan Hemen Hazırla (+2.400 ₺, -14 Enerji)',
        outcomeText: 'Kapanış öncesi kasaya güzel bir ciro daha girdi.',
        effects: {
          cashDelta: 2400,
          energyDelta: -14,
          reputationDelta: 2
        }
      }
    ]
  },
  {
    id: 'sicak_cay_ikram_gunu',
    category: 'esnaf',
    title: 'Çaycı Rıza Amca ile "Dönerin Yanında Çay Bedava" Günü',
    icon: '☕',
    description: 'Rıza Amca semaveri kapının önüne kurdu: "Ustam bugün gelen her müşterine benden taze tavşan kanı çay ikram edelim, sokak şenlensin!"',
    choices: [
      {
        label: 'Harika Fikir! Masraflara Ortak Ol (-450 ₺)',
        outcomeText: 'Döner sonrası sıcak çay sohbeti müşterileri mest etti; komşuluk ve itibar yükseldi!',
        effects: {
          cashDelta: -450,
          reputationDelta: 5,
          trafficMultiplierDelta: 0.20
        }
      },
      {
        label: 'Teşekkür Et, Sadece Öğle Saatinde Yapalım (-200 ₺)',
        outcomeText: 'Öğle yoğunluğunda keyifli bir esnaf atmosferi oluştu.',
        effects: {
          cashDelta: -200,
          reputationDelta: 2,
          trafficMultiplierDelta: 0.10
        }
      }
    ]
  },
  {
    id: 'belediye_ornek_esnaf_odulu',
    category: 'ekonomi',
    title: 'Esnaf Odası "Yılın Örnek Lokantası" Adaylığı',
    icon: '🏅',
    description: 'İlçe Esnaf Odası hijyen, dürüst fiyat ve komşuluk ilişkileri yüksek dükkanlar arasında değerlendirme yapıyor. Başvuru için dosya ve vitrin düzenlemesi gerekiyor.',
    choices: [
      {
        label: 'Vitrin ve Mutfak Denetimine Hazırlanarak Başvur (-1.400 ₺)',
        outcomeText: 'Örnek Esnaf beratını dükkanın baş köşesine astın! Müşteri güveni ve itibar sıçradı.',
        effects: {
          cashDelta: -1400,
          hygieneDelta: 10,
          reputationDelta: 8,
          trafficMultiplierDelta: 0.24
        }
      },
      {
        label: 'Şimdilik Masrafa Girme, İşine Odaklan',
        outcomeText: 'Bütçeni koruyup günlük operasyona odaklandın.',
        effects: {
          reputationDelta: 1
        }
      }
    ]
  }
];

export interface SpecialCalendarDay {
  name: string;
  demandMultiplier: number;
  description: string;
}

export const SPECIAL_CALENDAR_DAYS: Record<number, SpecialCalendarDay> = {
  7:  { name: 'Mahalle Pazarı Günü', demandMultiplier: 1.25, description: 'Pazar alışverişine çıkan aileler ve esnaf dönerciye uğrar.' },
  15: { name: 'Maaş Günü & Çarşı Hareketliliği', demandMultiplier: 1.35, description: 'Maaşlar yattı! Porsiyon ve İskender siparişleri artar.' },
  22: { name: 'Hafta Sonu Maç Günü', demandMultiplier: 1.30, description: 'Öğrenci ve işçi müşteriler dürüm ve paket servise yüklenir.' },
  30: { name: 'Ay Sonu & Enflasyon Hesap Günü', demandMultiplier: 1.20, description: 'Aylık enflasyon güncellenir, ev kirası ve maaşlar ödenir.' }
};

export const REVIEW_TEMPLATES = {
  positive: [
    'Ustanın eli çok bol, tavuk dürümün sosu efsane! Mahallenin bir numarası.',
    'Yaprak döner gerçek etten, sinir yok kıyma yok. Yanındaki köpüklü ayran şahane.',
    'Ailecek İskender yedik, tereyağı cızır cızır geldi. Tertemiz esnaf lokantası.',
    'Mahallenin bütçesine uygun fiyatlar, sıcacık lavaş. Tek kurtarıcımız!'
  ],
  neutral: [
    'Lezzet güzel ama öğle saatinde biraz sıra bekledik, bir usta daha lazım.',
    'Döner lezzetliydi fakat fiyatlar geçen aya göre biraz artmış, enflasyon malum.',
    'Porsiyon doyurucu, salon biraz daha genişletilebilir.'
  ],
  negative: [
    'Fiyatlar bizim mahallenin bütçesine göre fazla pahalı kalmış!',
    'Masalar biraz geç siliniyor, hijyene ve havalandırmaya daha çok dikkat edilmeli.',
    'Çok sıra bekledik, istediğimiz menü kalmamış dediler.'
  ]
};
