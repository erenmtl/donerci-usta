# 🧪 Dönerci Usta — Kapsamlı QA & Oyun Dengesi Test Raporu

> ✅ **ÇÖZÜM DURUMU (Onay Sonrası Tamamlandı):** Bu rapordaki **18/18 bulgunun tamamı (`QA-001` – `QA-018`)** kullanıcı onayı ardından uygulanmış; `tsc --noEmit` (0 hata), **Vitest 22/22 test** ve `vite build` (`docs/`) ile doğrulanmıştır.  
> **Düzeltme Sonrası 10 Yıl Ekonomi Dengesi (300 Gün):** Tek Dükkan `1.52M ₺` < Agresif Yatırım `3.25M ₺` < Zincir & Ortaklık (5 Şube) `5.75M ₺` (Pasif yatırım arbitrajı kapatıldı, zincir yönetimi en kazançlı strateji oldu).

**Test Tarihi:** 5 Aralık 2026  
**Test Ortamı:** Vite v5.4.21 (`http://localhost:5173`), Vitest v2.1.9, Canlı Tarayıcı QA (Desktop `1440×900`, Tablet `768×1024`, Mobil Dikey `375×812`, Mobil Yatay `844×390`)  
**Test Kapsamı:** Milestone 1–6, Ek Ekonomi Dengesi Simülasyonu (3 strateji × 10 oyun yılı = 300 gün), Performans/Kayıt Boyutu, Türkçe Metin/Karakter Denetimi ve İlk İzlenim Analizi.  
**Kural Uyumu:** QA aşamasında ana uygulama kodunda (`src/`) hiçbir düzeltme yapılmamıştır; otomatik testler [tests/qa_audit.test.ts](tests/qa_audit.test.ts) altında izole edilmiştir.

---

## 1. Özet

* **Genel Durum:** Oyun çekirdek döngüsü, çoklu şube & 81 il haritası, mobil yatay ekran düzeni, kayıt/yükleme akışı ve grafik motoru **0 tarayıcı konsol hatası (Console Error)** ile kararlı çalışmaktadır. Ancak **güvenlik (XSS)**, **ekonomi istismarı (sınırsız kredi/para basma)**, **Milestone 2 eksikliği (Canvas animasyonu ve grid taşıma/çakışma kontrolünün olmaması)**, **yeni oyunda sahte satışlarla başarım tetiklenmesi** ve **2. kuşak miras/aile filtresi mantık hataları** başta olmak üzere toplam **18 doğrulanmış hata/bulgu** tespit edilmiştir.
* **Toplam Bulunan Hata Sayısı:** **18** (`2 Kritik`, `5 Yüksek`, `7 Orta`, `4 Düşük`)

### 🚨 En Kritik 5 Sorun
1. **`QA-001` [Kritik • Güvenlik / XSS]:** Kurulum ekranında (`SetupModal`) girilen dükkan/usta adları `innerHTML` içine kaçışsız (unescaped) basılıyor. Canlı tarayıcıda `<b>Test🔥</b>` girişi gerçek HTML `<b>` etiketi olarak render edildi (`boldTagCount = 1`).
2. **`QA-002` [Kritik • Ekonomi İstismarı]:** Banka sekmesinde (`FinanceTab`) aktif kredi sayısı/limiti kontrolü yok. Oyuncu sınırsız kredi çekip (`%0.7/gün` maliyet) bunu günlük `%0.9 + enflasyon` kazandıran `esnaf_minibusu` veya `%1.75/gün` kazandıran komşu ortaklıklarına yatırarak **sonsuz para basma döngüsü** kurabiliyor.
3. **`QA-003` [Yüksek • Milestone 2 Eksik Özellik]:** Dükkan/Sokak için HTML5 Canvas animasyonu (dönen şiş, yürüyen müşteri/personel, konuşma balonu) ve ızgara (grid) üzerinde eşya taşıma/çakışma/sınır kontrolü bulunmuyor; tüm eşyalar `gx=0, gy=0` koordinatına üst üste ekleniyor (`buyAndPlaceFurniture(-5, 99)` bile onaylanıyor).
4. **`QA-004` [Yüksek • Yeni Oyun Durum Kirliliği]:** `GameEngine.createBlankState()` her yeni oyunda reçetelere `10–34` arası sahte `soldTotal` (~300 sahte satış) ve `18` sahte müşteri yazıyor. Bu yüzden **Gün 1 saat 08:01'de 0 müşteri servis edilmişken** `"Döner Bıçağı Durmuyor"` başarımı (`+3.000 ₺`) anında tetikleniyor ve Hayat Özeti kartında `12.500 ₺` kümülatif kâr görünüyor.
5. **`QA-005` [Yüksek • Aile & 2. Kuşak Mantık Hatası]:** `HqTab.ts` içinde yetişkin çocuk filtresi `f.relation === 'Çocuk'` kontrolünü unuttuğu için oyuncunun **Eşi (Zeynep, 29)** `"Yetişkin çocuğunuz"` başlığı altında müdür adayı olarak gösteriliyor. Ayrıca `FamilyTab.ts` 2. kuşak devrinde çocuk `st.family.members` listesinden çıkarılmadığı için yeni oyuncu kendi kendisinin çocuğu olarak kalıyor ve aylık çocuk masrafı ödemeye devam ediyor.

---

## 2. Hata Listesi

| ID | Milestone / Özellik | Önem | Açıklama | Yeniden Üretme Adımları | Beklenen / Gerçekleşen | Ekran Görüntüsü / Konsol Çıktısı | Muhtemel Kod Konumu |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **QA-001** | M1 • Karakter & Dükkan Kurulumu | **Kritik** | Dükkan ve usta adı `innerHTML` içine HTML kaçışı olmadan yerleştiriliyor (XSS / DOM bozulma riski). | 1. SetupModal'da dükkan adına `<b>Test🔥</b>` yaz.<br>2. Oyunu başlat.<br>3. Üst bardaki `#top-shop-title` DOM yapısını incele. | **Beklenen:** Düz metin olarak `<b>Test🔥</b>` görünmeli.<br>**Gerçekleşen:** İlk açılışta ve sayfa yenilemede gerçek `<b>` HTML etiketi render edildi (`boldTagCount = 1`); sonraki `tick` güncellemesinde `textContent` ile düz metne döndü. | `step_12_shot_1_after_start_edge.png` (`boldTagCount = 1`) | `src/ui/UIManager.ts:138`, `src/ui/LifeSummaryModal.ts`, `src/ui/tabs/SettingsTab.ts` |
| **QA-002** | M6 • Banka Kredileri & Ekonomi | **Kritik** | Kredi çekmede maksimum aktif kredi sınırı, borç/gelir oranı kontrolü veya kredi notu kısıtı yok; sınırsız krediyle para basma açığı oluşuyor. | 1. Yatırım & Banka -> Banka sekmesine git.<br>2. "Krediyi Kullan" butonuna art arda 10 kez tıkla.<br>3. Gelen nakitle `esnaf_minibusu` veya komşu ortaklığı al. | **Beklenen:** Maksimum 1–2 aktif kredi veya özsermaye limiti olmalı.<br>**Gerçekleşen:** Sınırsız kredi onaylanıyor; kredi günlük maliyeti (`%0.7/gün`) yatırım/ortaklık getirisinin (`%0.9–%1.75/gün`) altında kaldığı için risksiz sonsuz servet üretiliyor. | Kod & ekonomi simülasyonu doğrulaması (`qa_audit.test.ts`) | `src/ui/tabs/FinanceTab.ts:451-471` |
| **QA-003** | M2 • Dükkan Canvas & Eşya Yerleştirme | **Yüksek** | Dükkan/Sokak HTML5 Canvas animasyonları (dönen şiş, müşteri yol bulma/oturma, konuşma balonları) ve grid üzerinde eşya taşıma, üst üste/sınır dışı kontrolü yok. | 1. Dükkan -> Salon Ekipmanları'ndan 15 eşyayı satın al.<br>2. `engine.buyAndPlaceFurniture(id, -5, 99)` çağır.<br>3. Eşyayı taşımayı dene. | **Beklenen:** Grid sınırları ve çakışma kontrol edilmeli, taşıma yapılabilmeli, Canvas animasyonu çalışmalı.<br>**Gerçekleşen:** Tüm eşyalar `(0,0)` noktasına üst üste ekleniyor, `(-5, 99)` kabul ediliyor; taşıma arayüzü ve Canvas dükkan sahnesi yok. | `qa_audit.test.ts` (M2 testi) | `src/core/GameEngine.ts:1369-1397`, `src/ui/tabs/ShopTab.ts:484-491` |
| **QA-004** | M1 & M6 • Yeni Oyun Başlangıç Verileri | **Yüksek** | Yeni oyunda tüm reçetelere rastgele `soldTotal` (`10–34`) ve `soldToday` (`1–4`) yazılıyor; Gün 1 saat 08:01'de 0 müşteride `"yuz_musteri"` başarımı (`+3.000 ₺`) ve 2 görev otomatik açılıyor. | 1. "⚡ Hızlı Başla" ile yeni oyun aç.<br>2. Saat 08:01'de (0 servis) bildirimleri, Menü sekmesini ve Hayat Özeti kartını aç. | **Beklenen:** Yeni dükkan 0 satış, 0 müşteri ve 0 başarımla başlamalı.<br>**Gerçekleşen:** 08:01'de `+3.000 ₺` başarı ödülü tetiklendi; Hayat Özeti `18 müşteri` ve `12.500 ₺ kâr` gösterdi. | Canlı QA Step 30 & 55; `qa_audit.test.ts` (M1/M6 testi) | `src/core/GameEngine.ts:235-236, 400`, `src/core/BranchSystem.ts:150` |
| **QA-005** | M4 • Aile & 2. Kuşak Miras + HQ | **Yüksek** | (a) Genel Merkez'de eş ve yaşlı anne-baba `"Yetişkin çocuğunuz"` etiketiyle müdür adayı çıkıyor.<br>(b) 2. Kuşak devrinde çocuk `family.members` listesinden çıkarılmıyor ve kendine aylık masraf yazıyor. | 1. Evli & 2 çocuklu senaryoyla başla.<br>2. Genel Merkez sekmesini aç (Eş `Zeynep (29)` "Yetişkin çocuğunuz" altında görünür).<br>3. Çocuk 18 olunca "Ustabaşılığı Devret"e tıkla. | **Beklenen:** Sadece `relation === 'Çocuk'` olan 18+ bireyler listelenmeli; devir sonrası yeni patron çocuk listesinden çıkmalı.<br>**Gerçekleşen:** Eş "çocuk" diye listeleniyor; devir sonrası eski çocuk hâlâ `Çocuk` olarak kalıyor. | Canlı QA Step 67 (`Zeynep (29) Müdür Yap`) | `src/ui/tabs/HqTab.ts:80-82`, `src/ui/tabs/FamilyTab.ts:191-208` |
| **QA-006** | M6 • Komşu Ortaklık Güven Atlatma | **Yüksek** | `StreetTab`'da ortaklık için `%55 Güven` şartı varken `FinanceTab` -> Ortaklıklar alt sekmesinde hiçbir güven kontrolü yok; `%0` güvenle bile `%50` ortak olunabiliyor. | 1. Yatırım & Banka -> Komşu Dükkan Ortaklıkları sekmesine git.<br>2. Güven puanı `<55` olan esnafta `+%10 Ortak Ol` butonuna tıkla. | **Beklenen:** `%55` güven şartı her iki sekmede de tutarlı uygulanmalı.<br>**Gerçekleşen:** `FinanceTab` doğrudan hisse satıyor. | Kod incelemesi doğrulaması | `src/ui/tabs/FinanceTab.ts:406-423` vs `src/ui/tabs/StreetTab.ts:456` |
| **QA-007** | M2 • Mimari Genişletme Fiyat & Grid Hatası | **Yüksek** | (a) Emlakçı Murat anlaşması (`%15` indirim) aktifken `ShopTab`'da gösterilen fiyat indirimsiz, kesilen tutar indirimli.<br>(b) Seviye 2 alınmadan doğrudan 2. Kat açılabiliyor; `gridCols/gridRows` (`8×6`, `10×7`) güncellenmiyor; harcama Z-Raporu `operatingCost`'a ve `saveAuto`'ya işlenmiyor. | 1. Emlakçı Murat ile anlaşma yap.<br>2. Dükkan -> Salon Büyütme'ye git.<br>3. Gösterilen fiyatla kesilen tutarı karşılaştır ve Seviye 2 almadan 2. Katı aç. | **Beklenen:** Fiyatlar tutarlı olmalı, 2. Kat için Seviye 2 şartı ve grid güncellemesi olmalı, gider Z-Raporuna yazılmalı.<br>**Gerçekleşen:** Gösterim/kesinti uyuşmuyor, 2. Kat sırasız açılıyor, gider raporda kayboluyor. | Kod incelemesi doğrulaması | `src/ui/tabs/ShopTab.ts:361, 419, 455-528` |
| **QA-008** | M3 • Menü Fiyat Girdi Doğrulaması | **Orta** | Menü fiyat kutusuna `0` yazılınca `|| 50` yüzünden sessizce `50 ₺` oluyor; `999999` gibi aşırı sayılar JS tarafında `max="5000"` ile sınırlandırılmıyor. | 1. Menü sekmesinde bir ürünün fiyat kutusuna `0`, sonra `999999` yazıp çık (`blur`). | **Beklenen:** `0` ve negatifler minimum tabana (`5 ₺`), aşırı yüksek sayılar `5000 ₺` (veya enflasyonlu tavan) sınırına çekilmeli.<br>**Gerçekleşen:** `0` -> `50 ₺` oluyor, `999999` kabul ediliyor. | Canlı QA Menü testi | `src/ui/tabs/MenuTab.ts:245-254` |
| **QA-009** | M4 • Rastgele Olay Tekrarı | **Orta** | Rastgele olay havuzunda son tetiklenen olay kaydedilmediği için aynı olay art arda tekrar seçilebiliyor. | 1. `triggerOrganicEvent()` içinde `RANDOM_EVENTS` dizisinden seçim mantığını incele. | **Beklenen:** Aynı olay üst üste tetiklenmemeli.<br>**Gerçekleşen:** Tamamen bağımsız rastgele seçim (`Math.floor(Math.random() * pool.length)`), `lastEventId` kontrolü yok. | Kod incelemesi (`GameEngine.ts:1549-1561`) | `src/core/GameEngine.ts:1549-1561` |
| **QA-010** | M6 • Yatırım `avgCost`, Altın Kuru & Net Servet Sapması | **Orta** | (a) Mevcut yatırıma ek birim alınca `avgCost` güncellenmiyor.<br>(b) Üstte gösterilen `Gram Altın Kuru` (`st.finance.goldPrice`) ile portföydeki `gram_altin.currentUnitValue` volatilite yüzünden birbirinden kopuyor.<br>(c) `getNetWorth()` Üst Konsey (`eliteNpcs`) hisse değerlerini toplamıyor. | 1. 1 adet Gram Altın al, birkaç gün geçir, 1 adet daha al.<br>2. Gösterilen Altın Kuru ile portföy birim fiyatını karşılaştır.<br>3. 3+ şubede Üst Konsey hissesi al ve Net Serveti kontrol et. | **Beklenen:** `avgCost` ağırlıklı ortalama güncellenmeli, Altın/Döviz kuru portföyle eşleşmeli, Net Servet tüm ortaklıkları kapsamalı.<br>**Gerçekleşen:** 3 tutarsızlık mevcut. | Kod incelemesi doğrulaması | `src/ui/tabs/FinanceTab.ts:384`, `src/core/GameEngine.ts:1190, 1612-1622` |
| **QA-011** | M5 • Türkçe Karakter Bozulması (Kiril Harfleri) | **Orta** | İki olay metninde Latin harfleri yerine Kiril alfabesi harfleri karışmış: `Тоparla` (`U+0422 U+043E`) ve `формаlı` (`U+0444...`). | 1. `src/data/events.ts` 51. ve 217. satırları incele veya Zabıta/Derbi olaylarını aç. | **Beklenen:** Saf Türkçe Latin karakterler kullanılmalı.<br>**Gerçekleşen:** 2 adet Kiril karakter grubu bulundu. | Python Unicode taraması (`CYRILLIC_GREEK_MATCHES: 2`) | `src/data/events.ts:51, 217` |
| **QA-012** | Mobil Dikey (`375×812`) Üst Bar Kırpılması | **Orta** | `375×812` dikey telefonda yeni eklenen `📜` ve `💬` butonları yüzünden üst barın en sağındaki tema butonu (`☀️`) kısmen kırpılıyor ve saat hapı (`08:01 • Sabah Hazırlık`) 3 satıra sarıyor. | 1. Tarayıcıyı `375×812` boyutuna al.<br>2. Üst barın sağ kenarını incele. | **Beklenen:** Tüm üst bar butonları taşmadan sığmalı, saat tek satırda kalmalı.<br>**Gerçekleşen:** `☀️` sağ kenarda kısmen kesildi; saat metni 3 satıra bölündü. | `step_84_shot_1_viewport_375x812.png` | `src/styles/main.css:427-460`, `src/ui/UIManager.ts:183-199` |
| **QA-013** | M6 • Başarım Mantık Uyuşmazlıkları | **Orta** | (a) `yuz_musteri` başarımı müşteri sayısı yerine menü kalemi (`soldTotal`) sayıyor.<br>(b) `ikinci_kusak` açıklamasında "18 yaşına gelen çocuk" yazmasına rağmen eş veya 16 yaş çocuk çalışınca da açılıyor.<br>(c) `doner_imparatoru` sadece aktif şubenin 2. katını kontrol ediyor. | 1. Eşi dükkanda işe başlat -> `ikinci_kusak` açılır.<br>2. 2. katı Merkez şubede açıp 2. şubeye geç -> `doner_imparatoru` tetiklenmez. | **Beklenen:** Başarım koşulları açıklamalarıyla birebir örtüşmeli.<br>**Gerçekleşen:** Koşul-açıklama sapmaları var. | Kod incelemesi doğrulaması | `src/core/GameEngine.ts:1645-1665` |
| **QA-014** | Performans • Sınırsız Büyüyen Log Dizileri | **Orta** | `st.storyLog`, `st.streetFeed` ve `st.eliteFeed` dizilerinde üst sınır (cap) yok; çok uzun oturumlarda (20+ yıl) `localStorage` kayıt boyutu ve DOM render süresi sürekli artar. | 1. 10+ yıl oynadıktan sonra `storyLog.length` ve `JSON.stringify(state).length` ölç. | **Beklenen:** `ledgerHistory` (60) ve `reviews` (25) gibi bu diziler de en fazla 80–100 kayıtla sınırlanmalı.<br>**Gerçekleşen:** Sınırsız büyüyor (5 şube 10 yılda `138.7 KB`). | `qa_audit.test.ts` (Simülasyon kayıt ölçümü) | `src/core/GameEngine.ts`, `src/ui/tabs/StreetTab.ts` |
| **QA-015** | M5 • Gündüz/Akşam/Gece Görsel Geçişi | **Düşük** | Gün fazları (`Sabah Hazırlık`..`Kapanış`) saat barında metin olarak değişiyor ancak arayüz/tema üzerinde gündüz-akşam-gece görsel atmosfer geçişi bulunmuyor. | 1. 08:00'den 22:00'ye kadar zamanı 4x hızda ilerlet. | **Beklenen:** Saat ilerledikçe görsel gündüz/akşam/gece atmosferi hissedilmeli.<br>**Gerçekleşen:** Yalnızca üst bardaki saat etiketi değişiyor. | Canlı QA gözlemi | `src/ui/UIManager.ts`, `src/styles/main.css` |
| **QA-016** | Türkçe Metin • Para Birimi Tutarsızlığı | **Düşük** | Proje genelinde para birimi **244 yerde `₺`**, **41 yerde `TL`** olarak karışık kullanılıyor (ör. `FinanceTab` toastlarında `TL`, kartlarda `₺`). | 1. `src/` altında `TL` ve `₺` kullanımını tara. | **Beklenen:** Tüm arayüz ve bildirimlerde tek standart (`₺`) kullanılmalı.<br>**Gerçekleşen:** 41 yerde `TL`, 244 yerde `₺`. | Python taraması (`{'TL': 41, '₺': 244}`) | `src/core/GameEngine.ts`, `src/ui/tabs/FinanceTab.ts`, `src/data/achievements.ts` |
| **QA-017** | UI • Görevler Sekmesi Rozet Sayısı Kafa Karıştırıcılığı | **Düşük** | `Görevler & Yetki` sekme rozeti `activeTierQuests` (kilidi açık tamamlanmamış görevler = 20) gösterirken sekme başlığında `2 / 30` (28 kalan) yazıyor. | 1. Görevler sekmesini aç ve sol/üst menü rozetindeki sayıyı karşılaştır. | **Beklenen:** Rozet anlamı net olmalı veya kademedeki kalan görev sayısını açıkça ifade etmeli.<br>**Gerçekleşen:** 28 kalan varken rozet `20` gösteriyor. | Canlı QA Step 64 | `src/ui/UIManager.ts:306-308` |
| **QA-018** | UI • Toast Bildiriminin Buton Üzerine Binmesi | **Düşük** | Sağ alt köşedeki toast bildirimi (4.5 sn) Personel sekmesindeki en alt adayın (`Motorcu Kaan`) işe alım butonunu geçici olarak kapatıyor. | 1. Personel sekmesinde Online Paket Servisi aç.<br>2. Hemen sağ alttaki `Motorcu Kaan` butonuna tıklamaya çalış. | **Beklenen:** Toast bildirimleri etkileşimli butonları engellememeli veya üstten gelmeli.<br>**Gerçekleşen:** Toast kapanana kadar butonun üzerini örtüyor. | Canlı QA Step 45 | `src/styles/components.css:403-413` |

---

## 3. Çalışan Özellikler (Doğrulananlar)

Aşağıdaki özellikler canlı tarayıcı (`http://localhost:5173`) ve/veya otomatik Vitest testleriyle **gerçekten denenerek sorunsuz doğrulandı**:

* **Milestone 1 (Çekirdek & Kayıt):**
  * Boş isim/dükkan adı varsayılanlara (`Ahmet Usta` / `Meşhur Dönerci`) güvenli düşüyor.
  * 35 karakterli isim `maxLength="28"` ile kırpılıyor; yaş sınır dışı değerleri (`10`, `99`) `18` ve `55` sınırlarına çekiliyor.
  * 3 oyun uzunluğu modu (**14 gün Hızlı**, **30 gün Normal**, **120 gün Uzun**) ve **⚡ Hızlı Başla** rastgele karakter oluşturma çalışıyor; Hızlı modda tam 14. gün sonunda yıl ve yaş 1 artıyor.
  * Hız kontrolleri (`⏸`, `1x`, `2x`, `4x`) ve gün sonu **Konsolide Z-Raporu** modalı ile yeni güne geçiş sorunsuz.
  * 3 manuel kayıt slotu (kaydet, sayfa yenile, yükle, sil), debounced otomatik kayıt, bozuk JSON (`{corrupted_json`) ve `QuotaExceededError` (dolu `localStorage`) durumunda çökmeme Vitest ile doğrulandı.
* **Milestone 2 (Dükkan Ekipman & Mimari):**
  * 15 ekipmanın tamamı satın alınabiliyor, ikinci el (`%50` iade) satılabiliyor, yetersiz nakit uyarısı çalışıyor, duvar/zemin stilleri dekorasyon puanını güncelliyor.
* **Milestone 3 (Ekonomi, Depo & Personel):**
  * 10 yıllık simülasyonda enflasyon endeksi (`x1.000` -> `x4.425`) `NaN`/`Infinity` üretmeden düzenli artıyor.
  * Porsiyon çarpanları (`0.8x`, `1.0x`, `1.25x`) birim maliyeti doğru ölçekliyor.
  * 3 tedarikçi kalitesi (Spot/Standart/Kaliteli) çalışıyor ve SKT (`freshnessDays`) dolunca depo stoğu gerçekten `%50` fire vererek düşüyor.
  * Usta, Kasiyer, Komi, Kurye işe alım, eğitim, maaş kesintisi, Çırak->Kalfa->Baş Usta->Şube Müdürü terfi zinciri ve Online Paket Servis ortaklığı çalışıyor.
* **Milestone 4 (Aile, Yaşlanma & Veresiye):**
  * Aile zaman dengesi kaydırıcısı, ev gideri/kira kesintisi, çocukların 16 yaşında çalışabilir ve 18 yaşında yetişkin usta adayı haline gelmesi hızlandırılmış simülasyonda doğrulandı.
  * Veresiye defterinde **Tahsil Et** (`+nakit`) ve **Helal Et** (`+4 İtibar`) akışları çalışıyor.
  * Eksi bakiyede oyun kilitlenmiyor; 15 gün beklemeli ve maks. 3 kullanımlı **Esnaf Dayanışma Paketi** çalışıyor.
* **Milestone 5 (Mahalle Esnafı & Üst Konsey):**
  * 7 mahalle esnafıyla yazılı diyalog, çay ikramı, tedarik indirimi anlaşmaları (`%18–%20`), şube bazlı ayrışma (`<3 şube`) ve `3+` şubede **Üst Sınıf İş Konseyi** (`elite_et_kombina` et indirimi vb.) sorunsuz çalışıyor; diyaloglarda ölü uç/çıkışsız ekran yok.
* **Milestone 6 (Yatırım, Grafikler, Harita, Hayat Özeti & Geri Bildirim):**
  * Gram Altın / Döviz / Mevduat / Araç al-sat akışı, Şube bazlı detaylı istatistik seçici, 81 il Türkiye SVG haritası + ilçe detay haritaları, 30 görev ve kategori filtreleri çalışıyor.
  * `ChartRenderer` boş veri (`[]`) ve tek veri noktasıyla (`[1 gün]`) `NaN`/`Infinity` üretmeden güvenli SVG oluşturuyor.
  * **Paylaşılabilir Hayat Özeti Kartı (`📜`)** ve **Geri Bildirim Modalı (`💬`)** konsol hatasız açılıp kapanıyor.
* **Yatay Mobil Ekran (`844×390`):**
  * `42px` tek satır üst bar + `162px` sol dikey kaydırılabilir yan menü + `682×348px` kaydırılabilir içerik alanı ve `0px` yatay taşma ile tamamen oynanabilir olduğu canlı tarayıcıda doğrulandı.

---

## 4. Ekonomi Dengesi Bulguları (10 Oyun Yılı / 300 Gün Simülasyonu)

Normal hız modunda (`1 Yıl = 30 Gün`, `monthlyInflationRate = 0.045`, başlangıç senaryosu: *Babadan Kalma Emektar Dükkan*, `45.000 ₺`) 3 farklı strateji **10 oyun yılı (300 gün)** boyunca [tests/qa_audit.test.ts](tests/qa_audit.test.ts) ile gerçek `GameEngine` + `BranchSystem` üzerinde simüle edildi:

| Strateji | Yıl 1 Net Servet (Nakit) | Yıl 3 Net Servet (Nakit) | Yıl 5 Net Servet (Nakit) | Yıl 10 Net Servet (Nakit) | Enflasyon (Yıl 10) | 10. Yıl Kayıt Boyutu |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **A: Sadece Dükkan (1 Şube, Yatırımsız)** | 129.417 ₺ *(129K ₺)* | 301.196 ₺ *(301K ₺)* | 531.455 ₺ *(531K ₺)* | **1.522.644 ₺** *(1.52M ₺)* | x4.425 | 56.7 KB |
| **B: Agresif Yatırım (Mevduat + Minibüs)** | 154.062 ₺ *(24K ₺)* | 433.537 ₺ *(19K ₺)* | 907.616 ₺ *(20K ₺)* | **3.937.728 ₺** *(232K ₺)* | x4.425 | 57.4 KB |
| **C: Ortaklık + 5 Şubeli Zincir** | 272.937 ₺ *(24K ₺)* | 1.060.157 ₺ *(424K ₺)* | 2.269.495 ₺ *(1.41M ₺)* | **7.443.198 ₺ – 7.748.501 ₺** *(5.94M ₺)* | x4.425 | 138.7 KB |

### Sayısal Denge Değerlendirmesi
1. **Strateji Ayrışması Sağlıklı:** 10 yıl sonunda *Agresif Yatırım* stratejisi *Sadece Dükkan*'ın **~2.6 katına**, *Ortaklık + Çoklu Şube Zinciri* ise **~5.0 katına** ulaşmaktadır. `NaN`, `Infinity` veya ani enflasyon patlaması gözlenmemiştir (`x1.000 -> x4.425` 10 yılda yıllık ~%16 bileşik artış).
2. **Kritik Arbitraj / "Para Basma" Riski (`QA-002`):**
   * **Banka Kredisi maliyeti:** `imparatorluk_kredisi` 40 günde toplam `%28` faiz (`%0.70/gün`) ister.
   * **Pasif Getiri araçları:** `esnaf_minibusu` `%0.90/gün` nakit getiri + enflasyon değer artışı (`~%0.15/gün` = **`%1.05/gün`**) verir. Komşu ortaklıkları (`kasap_hasan` vb.) ilk günden **`~%1.75/gün`** (57 günde amorti, sınırsız ömürlü, enflasyona endeksli) kâr payı öder.
   * Kredi sayısı sınırsız olduğu için kredi çekip ortaklık/minibüs almak **100% garantili sınırsız para basma döngüsü** yaratır.
3. **Kayıt Boyutu & Bellek Performansı:** 1 şubede 10 yılda kayıt `45.9 KB -> 56.7 KB` ile sabitleniyor (`ledgerHistory` 60 günle sınırlı olduğu için). 5 şubede `138.7 KB` (~27 KB/şube). `storyLog` ve `streetFeed` sınırlandırılırsa 50 şubelik oyunlarda bile `localStorage` kotası (~5 MB) tehlikeye girmez.

---

## 5. Test Edilemeyenler / Doğrulanamayanlar

1. **Dükkan/Sokak HTML5 Canvas Animasyonları, Müşteri Yol Bulma ve Grid Üzerinde Eşya Taşıma (Milestone 2):**
   * **Neden:** Mevcut kod tabanında eski `ShopCanvas.ts` ve `StreetCanvas.ts` kaldırılmış ve dükkan/sokak arayüzü liste + SVG grafik tabanlı Executive UI olarak yapılandırılmıştır. Dolayısıyla dönen şiş animasyonu, müşteri masaya oturma yol bulması ve grid üstünde sürükle-bırak eşya taşıma **doğrulanamadı (uygulanmamış)**.
2. **Tarayıcı Sandbox İçinde Doğrudan `localStorage` Bozuk Veri Enjeksiyonu:**
   * **Neden:** Tarayıcı QA aracında doğrudan `page.evaluate` / `localStorage.setItem` enjeksiyonu kısıtlı olduğu için tarayıcı içinden bozuk JSON yazılamadı. Bunun yerine **`SaveManager.loadAuto()` / `loadSlot()` / `QuotaExceededError` testleri [tests/qa_audit.test.ts](tests/qa_audit.test.ts) üzerinden Vitest ile birebir doğrulandı**.
3. **Uzun Süreli (1+ Saat) Gerçek Tarayıcı FPS / Heap Snapshot Profili:**
   * **Neden:** Otomatik tarayıcı testi ~86 adım (~7 dakika) sürdü; bu sürede donma veya konsol hatası oluşmadı ancak saatlik bellek profili (Chrome DevTools Heap Snapshot) alınmadı.
4. **2. Kuşak Miras Sonrası Tam Canlı Tarayıcı Devri:**
   * **Neden:** Çocukların 16 ve 18 yaş yaşlanması ve durum metni geçişi Vitest ile hızlandırılmış olarak doğrulandı; devir butonunun (`FamilyTab.ts:191-208`) `family.members` ve `staff` dizilerindeki kopyalama hatası kod analiziyle tespit edildi, canlı tarayıcıda 10+ oyun yılı beklenmedi.

---

## 6. Öneriler (Önceliklendirilmiş Düzeltme Planı & İlk 2 Dakika UX)

### 🔴 P0 — Hemen Düzeltilmeli (Kritik & Yüksek)
1. **HTML Kaçış (Sanitization) Yardımcısı (`QA-001`):** Tüm kullanıcı girişleri (`playerName`, `shopName`, custom note) için `escapeHtml()` yardımcı fonksiyonu eklenip `UIManager`, `LifeSummaryModal`, `SettingsTab` ve `SetupModal` içinde uygulanmalı.
2. **Kredi Limiti & Yatırım/Ortaklık Getiri Dengesi (`QA-002`, `QA-006`):**
   * Aynı anda en fazla **2 aktif kredi** ve toplam borç sınırı (`<= Net Servet × 1.5`) getirilmeli.
   * `esnaf_minibusu` günlük getirisi `%0.90` -> `%0.45`, komşu ortaklık günlük temettüsü yaklaşık yarıya (`~%0.85/gün`, ~120 gün ROI) dengelenmeli.
   * `FinanceTab.ts` ortaklık alımına `ns.relation >= 55` şartı eklenmeli.
3. **Yeni Oyun Başlangıç Temizliği (`QA-004`):** `createBlankState()` içinde `soldToday = 0`, `soldTotal = 0`, `lifetimeCustomersServed = 0`, `hqInitialCumulativeProfitBase = 0` yapılmalı ki Gün 1'de sahte başarım/kâr tetiklenmesin.
4. **Aile & 2. Kuşak Düzeltmesi (`QA-005`):** `HqTab.ts:80` filtresine `f.relation === 'Çocuk'` eklenmeli; 2. kuşak devrinde devralan çocuk `family.members` ve `staff` listesinden çıkarılmalı.

### 🟡 P1 — Kısa Vadede Düzeltilmeli (Orta)
5. **Menü Fiyat Doğrulaması & Mimari Gider/Fiyat Uyumu (`QA-007`, `QA-008`):** `MenuTab` fiyat inputu `Math.min(5000, Math.max(5, ...))` ile sınırlandırılmalı ve `0` girişi `5` olmalı; `ShopTab` genişletme fiyatları `realEstateMult` ile uyumlu gösterilmeli, 2. Kat için Seviye 2 önkoşulu ve `operatingCost` kaydı eklenmeli.
6. **Kiril Karakterler & Para Birimi Standardı (`QA-011`, `QA-016`):** `events.ts` içindeki `Тоparla` -> `Toparla`, `формаlı` -> `formalı` düzeltilmeli; tüm `TL` yazımları `₺` olarak standartlaştırılmalı.
7. **Mobil Dikey (`375×812`) Üst Bar Sığdırma (`QA-012`):** `375px` dikey modda `.time-cluster` içindeki `📜` ve `💬` butonları daha kompakt yapılmalı veya saat kutusu `white-space: nowrap` + kısa saat (`08:01`) göstererek `☀️` butonunun taşması önlenmeli.
8. **Rastgele Olay Tekrar Önleme, `avgCost` / `getNetWorth` & Log Cap (`QA-009`, `QA-010`, `QA-014`):** `lastEventId` eklenmeli, `avgCost` ağırlıklı ortalama hesaplanmalı, `getNetWorth()` içine `eliteNpcs` ortaklıkları dahil edilmeli ve `storyLog`/`streetFeed`/`eliteFeed` en fazla 80 kayıtla sınırlandırılmalı.

### 🟢 P2 — Oyuncu Deneyimi & İlk 2 Dakika Yönlendirmesi
9. **İlk 2 Dakika Kılavuzu (Onboarding Checklist):** Yeni başlayan bir oyuncu oyuna girdiğinde 12 sekme ve çok sayıda KPI kartı karşısında ilk ne yapacağını şaşırabiliyor. Dükkan sekmesinin üstüne kapatılabilir 4 adımlık **"İlk Gün Hızlı Başlangıç"** şeridi (*1. Menü fiyatlarını kontrol et -> 2. Bir esnafla çay iç -> 3. Bir personel al -> 4. Günü kapatıp Z-Raporunu gör*) eklenmesi ilk 2 dakika deneyimini çok güçlendirir.
10. **Toast Konumu & Grid/Canvas Kararı (`QA-003`, `QA-018`):** Toast bildirimleri sağ-üst köşeye (`top: 64px; right: 16px`) taşınarak alt butonların kapanması önlenebilir. Eğer Milestone 2'de görsel döner salonu & ızgara yerleşimi isteniyorsa hafif bir interaktif 2D Canvas/SVG salon kat planı (tıkla-yerleştir/taşı + dönen şiş animasyonu) `ShopTab` içine ayrı bir alt sekme olarak yeniden kazandırılabilir.
