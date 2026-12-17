# 🍎 Dönerci Usta — Mac Olmadan iOS & App Store Yayın Rehberi

Bu proje **Capacitor 9** ile tam native iOS uygulamasına (`ios/App/App.xcodeproj`) dönüştürüldü ve **Windows'tan Mac olmadan** bulut üzerinden imzalı `.ipa` üretip **TestFlight / App Store Connect**'e göndermeye hazırlandı.

---

## ✅ Projede Hazırlanan iOS Özellikleri
1. **Native iOS Projesi (`capacitor.config.ts` & `ios/App/`):**
   - Bundle ID: `com.donerciusta.app` • Görünen Ad: `Dönerci Usta`
   - Tam ekran koyu gece mavisi (`#09121b`) açılış ekranı (`SplashScreen`), Dynamic Island / çentik / Home Indicator 4 yönlü `safe-area` koruması, kök sayfa rubber-band sıçrama engeli.
   - **App Store Uyumlu İkon & Splash:** `1024×1024` şeffaflıksız (opak RGB) AppIcon ve `2732×2732` açılış görseli `ios/App/App/Assets.xcassets/` içine yerleştirildi.
   - **`Info.plist` Hazır:** `ITSAppUsesNonExemptEncryption = false` (Apple şifreleme anketini atlar), Fotoğraflar kaydetme izni açıklaması (`NSPhotoLibraryAddUsageDescription`), Türkçe + İngilizce yerelleştirme ve dikey/yatay ekran desteği tanımlandı.
2. **Native iOS Yetenekleri (`src/core/NativeIOS.ts`):**
   - **Dokunsal Geri Bildirim (Haptics):** Sekme geçişleri, hız değişimi, başarı ve uyarı bildirimlerinde gerçek iPhone titreşimi.
   - **Status Bar Tema Uyumu:** Koyu/Açık temaya göre iPhone üst saat/pil ikon rengini anında günceller.
   - **Kayıp Önleyici Kayıt Yedeklemesi:** Uygulama arka plana atıldığında (`appStateChange`, `pagehide`, `visibilitychange`) zamanı duraklatır, bekleyen kaydı anında diske yazar ve tüm kayıtları yerel iOS `UserDefaults` (`@capacitor/preferences`) üzerine yedekler.
   - **Native iOS Paylaşım Ekranı:** Hayat Özeti PNG kartı artık iOS yerel paylaşım menüsüyle açılır (**Fotoğraflara Kaydet**, Instagram, WhatsApp, AirDrop).
3. **Gizlilik Politikası (`public/privacy.html`):**
   - Apple App Store zorunluluğu olan Türkçe & İngilizce Gizlilik Politikası sayfası eklendi ve oyun içi **Kayıt & Ayarlar** sekmesine bağlandı.
   - Canlı link (Cloudflare veya GitHub Pages): `https://erenmtl.github.io/donerci-usta/privacy.html` (veya kendi özel domaininiz + `/privacy.html`).

---

## 🚀 Adım Adım Mac Olmadan App Store'a Yükleme (Codemagic)

> **Not:** App Store'da yayınlamak için aktif bir **Apple Developer Program** üyeliği ($99/yıl — https://developer.apple.com) gereklidir. Codemagic her ay **500 dakika ücretsiz macOS M2 derleme süresi** verir; Mac bilgisayara ihtiyaç duymazsınız.

### Adım 1: Apple Developer & App Store Connect Hazırlığı
1. https://developer.apple.com/account → **Certificates, Identifiers & Profiles → Identifiers → (+)** tıklayın:
   - **App IDs** → **App** seçin.
   - Description: `Donerci Usta`
   - Bundle ID (Explicit): `com.donerciusta.app` (isterseniz kendi benzersiz ID'nizi yazıp `capacitor.config.ts`, `codemagic.yaml` ve `ios/App/App.xcodeproj/project.pbxproj` içindeki `com.donerciusta.app` değerini aynı yapın).
2. https://appstoreconnect.apple.com → **Apps → (+ New App)** tıklayın:
   - Platform: **iOS**
   - Name: `Dönerci Usta`
   - Primary Language: **Turkish**
   - Bundle ID: `com.donerciusta.app`
   - SKU: `donerci-usta-ios-01`
3. App Store Connect'te oluşturduğunuz uygulamanın **App Information** sayfasından **Apple ID** numarasını (ör. `6741234567`) not edin.

### Adım 2: App Store Connect API Anahtarı Oluşturma (Codemagic İçin)
1. App Store Connect → **Users and Access → Integrations → App Store Connect API → Team Keys → (+)** tıklayın.
2. Name: `Codemagic`, Access: **App Manager** seçip oluşturun.
3. Şu 3 bilgiyi kaydedin:
   - **Issuer ID**
   - **Key ID**
   - **`.p8` dosyasını indirin** (yalnızca 1 kez indirilebilir!).

### Adım 3: Codemagic'te Otomatik Derleme & TestFlight Yükleme
1. https://codemagic.io adresine **GitHub hesabınızla** giriş yapın ve `erenmtl/donerci-usta` deposunu ekleyin (`codemagic.yaml` otomatik algılanır).
2. Codemagic → **Teams / User Settings → Integrations → App Store Connect → Connect** tıklayın:
   - Integration name: **`codemagic`** (tam bu isimle, çünkü `codemagic.yaml` bunu kullanır)
   - Issuer ID, Key ID ve `.p8` dosyasını yükleyip kaydedin.
3. Uygulama ayarlarında **Environment variables** bölümüne şunu ekleyin (Group gerekmez veya `ios` grubu):
   - `APP_STORE_APPLE_ID` = Adım 1'de not ettiğiniz sayısal Apple ID (ör. `6741234567`).
4. **Start new build → `ios-app-store` workflow → Start** tıklayın!
5. Codemagic ~6–8 dakikada macOS M2 sunucuda:
   - `npm ci` → `npm run build` → `npm test` → `npx cap sync ios` çalıştırır,
   - Apple sertifikanızı ve Provisioning Profile'ınızı **otomatik oluşturup imzalar**,
   - `.ipa` dosyasını doğrudan **TestFlight**'a yükler ve `iletisim.donerciusta1@gmail.com` adresine e-posta bildirimi atar!

### Adım 4: iPhone'unuzda TestFlight ile Test & App Store İncelemesine Gönderme
1. iPhone'unuza Apple'ın **TestFlight** uygulamasını indirin ve kendi Apple hesabınızla yüklenen build'i test edin.
2. App Store Connect → **App Store** sekmesinde şu alanları doldurun:
   - **Privacy Policy URL:** `https://<alan-adiniz>/privacy.html` (veya `https://erenmtl.github.io/donerci-usta/privacy.html`)
   - **App Privacy:** "Data Not Collected" (veya isteğe bağlı destek/geri bildirim e-postası beyanı)
   - **Screenshots:** iPhone 6.7" (1290×2796 veya 1284×2778) için TestFlight'tan aldığınız 3–5 oyun içi ekran görüntüsü.
   - **Build:** TestFlight'a yüklenen derlemeyi seçip **"Add for Review" → "Submit to App Review"** tıklayın!
