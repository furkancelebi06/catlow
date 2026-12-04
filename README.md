<p align="center">
  <img src="docs/icon.png" width="128" alt="Catlow icon">
</p>

<h1 align="center">Catlow</h1>

<p align="center">
  Cartoon cats that live on your desktop — for macOS and Windows.<br>
  Masaüstünüzde yaşayan çizgi film kediler — macOS ve Windows için.
</p>

<p align="center">
  <a href="#english">English</a> · <a href="#türkçe">Türkçe</a>
</p>

<p align="center">
  <img src="docs/breeds.png" alt="Catlow breeds">
</p>

---

## English

### What is Catlow?

Catlow puts cartoon cats on your desktop. They stroll along the top of the Dock or the taskbar, set up a tiny ladder to climb onto your open windows, and curl up for a nap in the corners. Each cat has its own look and personality, and you decide everything about them.

### Features

- **11 breeds to start from:** Tabby, Orange Tabby, Van Cat, Turkish Angora, Siamese, British Shorthair, Scottish Fold, Maine Coon, Calico, Tuxedo and Bombay.
- **Make every cat your own:** name, base / chest / pattern colors, coat pattern, a different color for each eye, ear shape, fur length, chubbiness and size.
- **Personalities:** Sleepy, Curious, Energetic or Calm — each one walks, sits, sleeps and climbs differently.
- **Lives on top of your windows:** cats climb onto window edges with a ladder, follow the window when you drag it, and nap in the corners.
- **Put a cat anywhere:** drag a cat with the mouse and drop it wherever you like, then choose *Sit*, *Sleep* or *Let go*. A placed cat stays there until you let it go — even after a restart.
- **Never in your way:** clicks pass straight through to the apps behind the cats.
- **Menu bar / tray icon:** open the Cat Studio, hide or show the cats, let all cats go, or quit.

### Installation

Download the latest version from the [**Releases**](https://github.com/furkancelebi06/catlow/releases) page.

#### macOS

1. Download `Catlow_x.y.z_universal.dmg` (works on both Apple Silicon and Intel Macs).
2. Open the `.dmg` and drag **Catlow** into the **Applications** folder.
3. The app is not signed with an Apple Developer certificate yet, so the first time:
   - Right-click **Catlow** in Applications → **Open** → **Open**, **or**
   - Go to **System Settings → Privacy & Security** and click **Open Anyway** next to the Catlow message.
4. If macOS says the app *"is damaged and can't be opened"*, run this once in Terminal and open it again:
   ```bash
   xattr -cr /Applications/Catlow.app
   ```

#### Windows

> The Windows installer is coming soon. Until then you can [build from source](#build-from-source).

1. Download `Catlow_x.y.z_x64-setup.exe` (or the `.msi` installer).
2. Run it. Because the app is not code-signed yet, Windows SmartScreen may warn you: click **More info → Run anyway**.
3. Catlow starts after installation and appears in the system tray (bottom-right, next to the clock).

> Catlow uses Microsoft Edge WebView2, which is already included in Windows 10 and 11. The installer downloads it automatically if it is missing.

### Usage

- On first launch the **Cat Studio** opens. Add cats, pick a breed and customize them; changes appear on your desktop instantly.
- Closing the Studio does **not** quit Catlow — the cats stay. Reopen it from the menu bar / tray icon (or by clicking Catlow in the Dock on macOS).
- **Hover** a cat and **drag** it to move it. **Click** a cat to choose *Sit*, *Sleep* or *Let go*.
- In the Studio, the **On the desktop** section does the same: *Free*, *Sitting* or *Sleeping*.
- To quit, use **Quit Catlow** in the menu bar / tray menu.

### Build from source

Requirements:

- [Node.js](https://nodejs.org) 18 or newer
- [Rust](https://rustup.rs) (stable)
- macOS: Xcode Command Line Tools (`xcode-select --install`)
- Windows: [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) ("Desktop development with C++") and WebView2

```bash
git clone https://github.com/furkancelebi06/catlow.git
cd catlow
npm install
npm run tauri dev     # run in development mode
npm run tauri build   # create the installer for your platform
```

Installers are written to `src-tauri/target/release/bundle/`.

### Releasing

Pushing a version tag builds the macOS and Windows installers on GitHub Actions and attaches them to a draft release:

```bash
git tag v0.1.0
git push origin v0.1.0
```

### Project structure

```
src/                 web front end (no bundler)
  art/cartoon.js     cat drawing (all breeds, poses and patterns)
  art/breeds.js      breed presets and cat settings
  overlay.js         the desktop layer: walking, climbing, sleeping, dragging
  studio.*           the Cat Studio window
src-tauri/           Rust side (Tauri 2)
  src/lib.rs         windows, tray menu, screen info
  src/platforms.rs   finds visible window edges on macOS and Windows
```

---

## Türkçe

### Catlow nedir?

Catlow, masaüstünüze çizgi film kediler yerleştirir. Kediler Dock'un ya da görev çubuğunun üstünde dolaşır, açık pencerelerinizin üstüne küçük bir merdivenle tırmanır ve köşelerde kıvrılıp uyur. Her kedinin kendi görünüşü ve karakteri vardır; her şeyine siz karar verirsiniz.

### Özellikler

- **11 cins:** Tekir, Sarman, Van Kedisi, Ankara Kedisi, Siyam, British Shorthair, Scottish Fold, Maine Coon, Üç Renkli, Smokin ve Bombay.
- **Her kedi size özel:** isim, ana / göğüs / desen renkleri, desen, her göz için ayrı renk, kulak tipi, tüy uzunluğu, dolgunluk ve boyut.
- **Karakterler:** Uykucu, Meraklı, Enerjik ya da Sakin. Her biri farklı yürür, oturur, uyur ve tırmanır.
- **Pencerelerin üstünde yaşar:** kediler pencere kenarlarına merdivenle çıkar, pencereyi sürüklediğinizde onunla gider, köşelerde uyur.
- **Kediyi istediğiniz yere koyun:** kediyi fareyle sürükleyip istediğiniz yere bırakın, ardından *Otursun*, *Uyusun* ya da *Serbest bırak* seçin. Yerleştirdiğiniz kedi, siz serbest bırakana kadar orada kalır — uygulamayı yeniden başlatsanız bile.
- **Asla engel olmaz:** tıklamalar kedilerin arkasındaki uygulamalara geçer.
- **Menü çubuğu / sistem tepsisi simgesi:** Kedi Atölyesi'ni açın, kedileri gizleyin ya da gösterin, tüm kedileri serbest bırakın veya çıkın.

### Kurulum

En son sürümü [**Releases**](https://github.com/furkancelebi06/catlow/releases) sayfasından indirin.

#### macOS

1. `Catlow_x.y.z_universal.dmg` dosyasını indirin (Apple Silicon ve Intel Mac'lerde çalışır).
2. `.dmg` dosyasını açın ve **Catlow**'u **Uygulamalar** (Applications) klasörüne sürükleyin.
3. Uygulama henüz Apple geliştirici sertifikasıyla imzalı olmadığı için ilk açılışta:
   - Uygulamalar klasöründe **Catlow**'a sağ tıklayın → **Aç** → **Aç**, **ya da**
   - **Sistem Ayarları → Gizlilik ve Güvenlik** bölümüne gidip Catlow uyarısının yanındaki **Yine de Aç** düğmesine tıklayın.
4. macOS *"hasarlı ve açılamıyor"* derse, Terminal'de bir kez şunu çalıştırıp tekrar açın:
   ```bash
   xattr -cr /Applications/Catlow.app
   ```

#### Windows

> Windows kurulum dosyası yakında geliyor. O zamana kadar [kaynak koddan derleyebilirsiniz](#kaynak-koddan-derleme).

1. `Catlow_x.y.z_x64-setup.exe` dosyasını (ya da `.msi` kurulum dosyasını) indirin.
2. Çalıştırın. Uygulama henüz imzalı olmadığı için Windows SmartScreen uyarı verebilir: **Ek bilgi → Yine de çalıştır**'a tıklayın.
3. Kurulumdan sonra Catlow açılır ve sistem tepsisinde (sağ altta, saatin yanında) görünür.

> Catlow, Windows 10 ve 11'de hazır gelen Microsoft Edge WebView2'yi kullanır. Eksikse kurulum dosyası otomatik olarak indirir.

### Kullanım

- İlk açılışta **Kedi Atölyesi** açılır. Kedi ekleyin, cins seçin ve kişiselleştirin; değişiklikler masaüstünde anında görünür.
- Atölye penceresini kapatmak Catlow'u **kapatmaz**, kediler kalır. Atölye'yi menü çubuğu / sistem tepsisi simgesinden (macOS'ta Dock'taki Catlow simgesinden de) yeniden açabilirsiniz.
- Bir kedinin **üstüne gelip sürükleyerek** taşıyın. Kediye **tıklayınca** *Otursun*, *Uyusun* ya da *Serbest bırak* seçenekleri çıkar.
- Atölye'deki **Masaüstünde** bölümü de aynı işi yapar: *Serbest*, *Oturuyor* ya da *Uyuyor*.
- Çıkmak için menü çubuğu / sistem tepsisi menüsünden **Catlow'dan çık**'ı seçin.

### Kaynak koddan derleme

Gerekenler:

- [Node.js](https://nodejs.org) 18 veya üstü
- [Rust](https://rustup.rs) (stable)
- macOS: Xcode Komut Satırı Araçları (`xcode-select --install`)
- Windows: [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) ("Desktop development with C++") ve WebView2

```bash
git clone https://github.com/furkancelebi06/catlow.git
cd catlow
npm install
npm run tauri dev     # geliştirme modunda çalıştır
npm run tauri build   # kendi platformun için kurulum dosyası üret
```

Kurulum dosyaları `src-tauri/target/release/bundle/` klasörüne yazılır.

### Sürüm yayınlama

Bir sürüm etiketi gönderildiğinde GitHub Actions macOS ve Windows kurulum dosyalarını derleyip taslak bir sürüme ekler:

```bash
git tag v0.1.0
git push origin v0.1.0
```

---

<p align="center">Made by Furkan Çelebi · Furkan Çelebi tarafından yapıldı<br>MIT License · MIT Lisansı</p>
