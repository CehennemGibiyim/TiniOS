# TınıOS — Doğanın Frekans İşletim Sistemi

**Canlıların frekans kodlarını keşfedin, dinleyin ve araştırın.** Bakteriden balinaya, karıncadan ağaca kadar her canlı için frekans aralığı, insana ve doğaya etkisi, kaynaklarıyla birlikte incelenir; gerçek belgeseller sınıf sınıf izlenir.

Arayüz bir masaüstü işletim sistemi gibi çalışır: masaüstü simgeleri, pencereler, görev çubuğu, Başlat menüsü ve komut satırı vardır.

---

## Özellikler

### Frekans atlası
- **51 canlı** için elle işlenmiş, kaynak bağlantıları verilmiş frekans dosyası: yarasa, yunus, fil, balina, arı, karınca, termit, bakteri, maya, bitki ve daha fazlası.
- **454 tür** için gönüllü saha kayıtlarından sunucuda yapılan otomatik ölçüm (Frekans Atlası).
- Ölçüm, kaydın her anında uğultudan ayrışan baskın sesi bulur; arka plandan ayrışmayan türler haritaya alınmaz.

### Ses
- İnsan kulağı 20 Hz – 20 kHz aralığındadır. Bu aralığın altı (infrases) ve üstü (ultrases) için perde düşürülerek/kaldırılarak önizleme yapılır.
- Üç ses kaynağı: **gerçek alan kaydı**, **bilgisayar modeli** ve **saf ton**. Bir canlının sesi yoksa uydurma kayıt üretilmez.
- Frekans Radyosu 7 Hz – 1,3 MHz arasında serbest dolaşım; Dinleme İstasyonu mikrofonla veya ses dosyasıyla ölçüm yapar.

### Belgesel arşivi
- **168 belgesel, 18 sınıf**: memeliler, kuşlar, böcekler, bitkiler, mantarlar, bakteriler, tek hücreliler ve daha fazlası.
- Kaynaklar: YouTube, Dailymotion, Archive.org, Vimeo. Videolar kendi platformlarının oynatıcısında oynar.
- Bir canlı seçildiğinde önce o canlının filmleri, sonra akrabaları ve sınıfı listelenir.
- **Archive.org** videolarında İngilizce altyazı Türkçeye çevrilip Türkçe seslendirilebilir.

### Bilgi
- Her frekansın **kime, hangi canlıya faydası** olduğu ve **kanıt düzeyi** (kanıt yok → güçlü kanıt).
- Frekans Atlası, Yaşam Ağacı, araştırma paneli, Europe PMC makale taraması, uçbirim komutları.

---

## Kurulum

```bash
npm install
cp .env.example .env      # DATABASE_URL doldurun
npm run dev               # http://localhost:3000
```

Üretim:

```bash
npm run build
npm start
```

### Veritabanı

PostgreSQL gerekir. Tablolar ilk istekte otomatik oluşturulur ve çekirdek arşiv veritabanına yazılır; ayrıca `npx drizzle-kit push` kullanılabilir.

```bash
DATABASE_URL=postgresql://kullanici:sifre@localhost:5432/tinios npx drizzle-kit push
```

### Ortam değişkenleri

| Değişken | Zorunlu | Ne işe yarar |
|---|---|---|
| `DATABASE_URL` | Evet | Veritabanı |
| `YOUTUBE_API_KEY` | Hayır | YouTube canlı araması. Yoksa YouTube videolarında arama kapalı, bağlantı eklenir |
| `DEEPL_API_KEY` | Hayır | Altyazı çevirisi (önerilir) |
| `GOOGLE_TRANSLATE_KEY` | Hayır | DeepL yoksa çeviri |
| `MYMEMORY_EMAIL` | Hayır | Anahtarsız çeviri kotasını 5.000 → 50.000 karakter/gün büyütür |

Tüm anahtarlar `.env.example` içinde açıklamalıdır. **`.env` git'e girmez.**

---

## Mimari

```
src/
├── app/               # Sayfalar ve API uçları (App Router)
│   ├── api/           # 21 uç: canlı arama, ölçüm, belgesel, çeviri, medya aktarımı…
│   └── page.tsx       # İşletim sistemi kabuğu
├── components/
│   ├── os/            # Masaüstü: pencere, görev çubuğu, Başlat, açılış
│   ├── apps/          # Uygulamalar: Arşiv, Yaşam Ağacı, Atlas, Belgesel…
│   └── viz/           # Frekans portresi ve spektrogram
├── lib/
│   ├── analyse.ts     # Spektrogram ve frekans ölçümü
│   ├── audio.ts       # Web Audio motoru
│   ├── synth.ts       # Frekans modeli sentezi
│   ├── captions.ts    # Altyazı okuma (SRT/VTT)
│   ├── translate.ts   # Türkçe çeviri katmanı
│   └── videos.ts      # Belgesel kataloğu ve canlı arama
└── data/              # Çekirdek arşiv, atlasta ölçülenler, video kataloğu
```

---

## Veri kaynakları ve lisanslar

| Kaynak | Ne alınır |
|---|---|
| **iNaturalist** | Tür adları, sınıflandırma, fotoğraflar, gönüllü ses kayıtları |
| **GBIF** | Tür adları, ökaryot tür sayısı, bazı kayıtlar |
| **Archive.org** | Altyazı dosyaları ve eğitim filmleri |
| **Wikimedia Commons / Wikipedia** | Fotoğraflar, videolar, özetler |
| **Europe PMC** | Makaleler ve özetler |
| **Wikidata** | Türkçe ad eşleştirme |
| **Dailymotion · YouTube · Vimeo** | Belgesel videolar (kendi oynatıcılarında) |
| **Pexels** | Duvar kâğıtları ve temsili grup videoları |
| **MyMemory · DeepL · Google** | Altyazı çevirisi |

Fotoğraf, ses ve videoların **lisansı her öğenin yanında** yazar (CC BY, CC BY-SA, kamu malı vb.). Yerel kayıtlar `public/ses/`, fotoğraflar `public/canlilar/`, duvar kâğıtları `public/duvar/` altındadır. Duvar kâğıtları ile *Vibrio* ve *Supersonus* temsili görselleri yapay zekâ ile üretilmiştir.

Belgesellerin **bilimsel doğruluğu tek tek incelenmemiştir**; katalog elle seçildi, yalnızca oynatılabilir olduğu denetlendi.

---

## Yayına alma

### Sunuculu sürüm (önerilir)

Postgres ve API uçları gerektirir. Vercel, Railway, Fly.io veya kendi sunucunuz:

```bash
npm ci && npm run build && npm start
```

GitHub Actions her push'ta tür, lint ve üretim derlemesini doğrular (`.github/workflows/ci.yml`).

### GitHub Pages (statik sürüm)

GitHub Pages **sunucuzdur**: API uçları, PostgreSQL ve sunucu tarafındaki dış çağrılar çalışır. Bu yüzden Pages'e göndermek için veri katmanının tarayıcıya taşınması gerekir:

- Veritabanındaki kişisel veriler (not, favori, ölçüm, eklenen videolar) `localStorage`/IndexedDB'ye,
- Tür araması ve dosya bilgisi doğrudan iNaturalist/GBIF/Archive.org'a (CORS izinli),
- Çekirdek arşiv ve atlasta ölçülenler gömülü JSON'a,

taşınmalıdır. Bu, çok kullanıcılı paylaşımı bırakıp her cihazın kendi verisini tutması anlamına gelir. Tam sürüm ile statik sürüm aynı kod tabanından iki farklı derleme olarak üretilebilir.

---

## Yöntem notları

- **Bir canlının tek bir "kodu" yoktur.** Sesler bir aralığa yayılır; gösterilen sayı en belirgin frekanstır.
- **Ölçümün dört kaynağı** ayrı ayrı işaretlenir: arşivde işlenmiş, kayıttan otomatik ölçüm, atlas ölçümü, akraba bilgisi. Hiçbiri yoksa "Frekans verisi yok" yazılır; uydurma değer üretilmez.
- **İnfrases ve ultrases** insan kulağına sığmaz; önizlemede perde kaydırılır ve bu açıkça belirtilir.
- **Güvenli dinleme:** sesi düşük açıp yavaşça yükseltin; tiz ve sürekli tonları kulaklıkla uzun süre dinlemeyin. Buradaki sesler tedavi yerine geçmez.

Daha ayrıntılı açıklama için uygulama içindeki **Yöntem** penceresine bakın.
