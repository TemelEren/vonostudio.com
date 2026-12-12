# İçerik veritabanı (content.db)

Sitedeki **bütün yazılar, projeler ve görseller** tek bir SQLite dosyasından
okunur. Bu site o dosyaya sadece **okuma** yapar; yazma işini düzenleme arayüzü
üstlenir. Bu belge ikisinin arasındaki sözleşmedir.

Site her isteği yeni bir bağlantıyla karşılar: veritabanına yazdığınız an
sitede görünür, yeniden başlatmak ya da derlemek gerekmez.

## Tablolar

```sql
-- Tekil belgeler: settings, about, services, references, strings.tr, strings.en
CREATE TABLE content (
  key  TEXT PRIMARY KEY,
  data TEXT NOT NULL          -- JSON
);

-- Her proje bir satır. 'position' sitedeki sırayı belirler (küçükten büyüğe).
CREATE TABLE projects (
  slug     TEXT PRIMARY KEY,  -- adresteki ad: /projeler/<slug>
  position INTEGER NOT NULL,
  data     TEXT NOT NULL      -- JSON
);

-- Eskiden /public altında duran her dosya, URL adresiyle.
CREATE TABLE assets (
  path    TEXT PRIMARY KEY,   -- '/projects/vono-ofis.jpg' — başında / var
  mime    TEXT NOT NULL,      -- 'image/jpeg'
  bytes   BLOB NOT NULL,          -- videoda BOŞ (x'')
  updated INTEGER NOT NULL,       -- unix SANİYE; ETag ve Last-Modified bundan üretilir
  file    TEXT,                   -- '<sha256>.<ext>' (content-medya/ içinde); eski satırlarda NULL
  variants TEXT                   -- sıkıştırılmış görselin kopyaları (JSON, aşağıda); NULL = orijinal
);
```

Bu şemayı `seed/` klasöründeki dosyalardan üreten betik:
`npm run db:seed` → [scripts/seed.mjs](scripts/seed.mjs). Betik tabloları
**silip yeniden kurar**, yani boş bir ortamı sıfırdan hazırlamak içindir.

## `content` satırları

### `settings`

```jsonc
{
  "siteName": "Vono Studio",
  "legalName": "Vono Design Studio Mimarlık İnşaat",
  "founded": "2021",
  "email": "info@vonostudio.com",
  "phone": "+90 555 035 66 55",
  "address": { "tr": "...", "en": "..." },
  "seo": {
    "ogImage": "/about/team.jpg",   // link paylaşınca çıkan görsel (assets yolu)
    "addressLocality": "Sarıyer",   // Google işletme kartı alanları
    "addressRegion": "İstanbul",
    "postalCode": "34460",
    "addressCountry": "TR",
    "priceRange": "$$$",
    "areaServed": { "tr": "Türkiye", "en": "Turkey" }
  },
  "social": [{ "name": "Instagram", "link": "https://..." }],
  "stats":  [{ "value": "12+", "label": { "tr": "Proje", "en": "Projects" } }]
}
```

`social` listesi Google'a "bu hesaplar bu firmaya aittir" diye bildirilir
(`sameAs`), o yüzden güncel tutmak SEO açısından önemlidir.

### `about`

```jsonc
{
  "photo": "/about/team.jpg",
  "intro":   { "tr": ["paragraf", "paragraf"], "en": [...] },
  "vision":  { "tr": "...", "en": "..." },
  "mission": { "tr": "...", "en": "..." },
  "values":  [{ "title": {...}, "description": {...} }],
  "awards":  [{ "year": "2019", "name": {...}, "prize": {...} }],
  "team":    [{ "name": "Ad Soyad", "role": {...}, "bio": {...} }],
  "showAwards": true,                       // yoksa false: ödüller sayfada basılmaz
  "showTeam": true,                         // yoksa false: ekip sayfada basılmaz
  "awardsTitle": { "tr": "Ödüller", "en": "Awards" },   // boşsa başlıksız basılır
  "teamTitle":   { "tr": "Ekibimiz", "en": "Our team" }
}
```

Hakkımızda bölümü fotoğrafı, ilk paragrafı ve sayaçları basar. Ödüller ve ekip
yalnız `showAwards` / `showTeam` açıksa fotoğrafın altında çıkar. Bu iki alanın
başlığı `strings.*` içinde değil, burada durur: yeni bir metin anahtarı, satırı
olmayan canlı veritabanında sayfaya kendi adını basardı.

### `services`

```jsonc
[{ "title": { "tr": "Mimarlık", "en": "Architecture" }, "description": { "tr": "...", "en": "..." } }]
```

### `references`

```jsonc
[{ "name": "SOCAR", "logo": "/references/socar.png" }]
```

### `strings.tr` / `strings.en`

Menü, başlık ve etiket yazıları — düz anahtar/değer sözlüğü. İki dilin anahtar
listesi **birebir aynı** olmalıdır. Anahtar isimleri kodda geçtiği için
düzenleme arayüzü yeni anahtar uydurmamalı, var olanların değerini değiştirmeli.

Arama sonuçlarında görünen yazılar burada: `meta.title` (~60 karakteri
geçmesin) ve `meta.description` (~155 karakter).

### `analytics` (isteğe bağlı — ERP §5.496)

Analitik ve izleme kimlikleri. Satır yoksa site hiçbir izleme etiketi basmaz ve çerez
şeridi yalnız haritayı sorar (eski davranış birebir).

```jsonc
{
  "ga4MeasurementId": "G-WLLZZRRVVG",     // ^G-[A-Z0-9]+$       (≤ 24)
  "gtmId": "",                            // ^GTM-[A-Z0-9]+$     (≤ 24)
  "metaPixelId": "",                      // yalnız rakam         (≤ 20)
  "pinterestTagId": "",                   // yalnız rakam         (≤ 20)
  "linkedinPartnerId": "",                // yalnız rakam         (≤ 20)
  "googleSiteVerification": ""            // ^[A-Za-z0-9_-]+$    (≤ 100)
}
```

- Yalnız KİMLİK saklanır, HTML/betik değil. Boş ya da biçime uymayan alan = etiket yok
  (`src/db/tracking.ts → resolveTracking`); ERP paneli ve sunucusu aynı kuralla kaydı
  reddeder (ortak vektörler ERP'de `ClientApp/test/sabit/site-tracking-vectors.json`).
- Etiketler `<head>`e çalışmaz biçimde (`type="text/plain"`) basılır
  (`components/TrackingTags.astro`); çerez şeridi ziyaretçinin izin verdiği kategoriyi
  (`analytics` = GA4, Tag Manager · `marketing` = Meta, Pinterest, LinkedIn) başlatır.
  Önizleme kopyası (`data-onizleme`) hiç başlamaz. Google doğrulama `<meta>`sı izinsiz basılır.
- Tanımlı her araç çerez politikası tablosuna kendi satırını ekler (`consent/cookies.ts → cookiesFor`).

## `projects` satırları

```jsonc
{
  "slug": "vono-ofis",              // satırın slug sütunuyla aynı olmalı
  "title": "Vono Ofis",
  "meta": [                         // başlık altındaki bilgi şeridi — bkz. aşağısı
    { "key": "year",     "value": "2021" },
    { "key": "location", "value": { "tr": "İstinye, İstanbul", "en": "İstinye, Istanbul" } },
    { "label": { "tr": "Sahip", "en": "Owner" }, "value": "Ali Yılmaz" }
  ],
  "excerpt":  { "tr": "...", "en": "..." },   // proje sayfasının meta açıklaması
  "body":     { "tr": ["paragraf", ...], "en": [...] },
  "cover":   "/projects/vono-ofis.jpg",       // assets yolu
  "gallery": ["/projects/vono-ofis-1.jpg"]    // boş liste olabilir
}
```

### Bilgi şeridi (`meta`)

Proje başlığının altında yan yana çıkan "Yıl · Konum · Alan · Durum · Kategori"
satırı. Sabit beş alan değil, **satır listesidir**: adları değiştirilebilir,
sırası değiştirilebilir, gereksizi çıkarılabilir ve projeye özel alan eklenebilir.
Kaç alan olursa olsun sitede yan yana dizilir ve dar ekranda alt alta geçer.

```jsonc
{ "key": "year",                              "value": "2021" }
{ "key": "status", "label": { "tr": "Aşama" }, "value": { "tr": "...", "en": "..." } }
{                  "label": { "tr": "Sahip", "en": "Owner" }, "value": "Ali Yılmaz" }
```

- **`key` satırın kimliğidir, adı değil.** Proje kartı ve arama sonucu
  (`schema.org`) `year`, `location` ve `category` satırlarını ANAHTARLARIYLA
  okur; bu yüzden "Yıl"ı "Tarih" diye yeniden adlandırmak onları bozmaz, ama
  satırı SİLMEK değeri oralardan da kaldırır — yerine bir şey uydurulmaz.
  Sonradan eklenen alanların anahtarı yoktur.
- **`label` yalnız yeniden adlandırınca yazılır.** Yokken site kendi
  `project.<key>` arayüz metnini kullanır → "Yıl" sözcüğü tek yerden, bütün
  projeler için değiştirilebilir kalır. Tek dili yazmak meşrudur; öbür dilde
  sitenin kendi adı çıkar (panel bunu uyarı olarak söyler).
- **Değerin BİÇİMİ, çevrilip çevrilmediğini söyler**: düz metin iki dilde aynı
  okunur (yıl, m²), `{ "tr": …, "en": … }` çifti çevrilmesi gerekendir ve boş
  kalan yanı 3. kural kapsamındadır. Değerin yanına ayrı bir bayrak konulsaydı
  ikisi ayrışabilirdi.
- **Değeri boş olan satır sitede hiç basılmaz** — boş bir başlık, "bu projede
  yok" değil "veri eksik" diye okunur.
- **`meta` YOKSA eski beş alan (`year · area · location · category · status`)
  şeridin kendisidir** ve aynen çalışır; panel bu satırlara ilk dokunuşta
  listeye çevirir ve o beş alanı siler — aynı değer iki yerde durmaz.

- `slug` adres olur: `/projeler/<slug>` ve `/en/projects/<slug>`. Küçük harf ve
  tire kullanın; boşluk ve Türkçe karakter olmasın.
- `excerpt` proje sayfasının Google'daki açıklaması ve sosyal medya kartındaki
  metnidir — her projeye iyi bir `excerpt` yazmak doğrudan SEO'ya yarar.
- `cover` sosyal medya paylaşım görseli olarak da kullanılır.
- Sıra `position` ile belirlenir; yeniden sıralamak için sadece bu sütun
  güncellenir. Aralık bırakmak (10, 20, 30...) araya proje eklemeyi kolaylaştırır.

## `assets` satırları

`content` ve `projects` içindeki `/projects/...`, `/references/...`,
`/about/...` gibi bütün görsel adresleri bu tablonun `path` sütununa denk gelir.
Site bir adresi önce burada arar, bulursa dosyayı doğrudan veritabanından
gönderir.

- `path` mutlaka `/` ile başlar ve site kökünden itibaren yazılır.
- `mime` doğru olmalı; tarayıcı dosyayı buna göre yorumlar.
- `updated` her yazışta güncellenmeli — ETag bundan üretilir, yoksa tarayıcılar
  eski görseli göstermeye devam eder.
- Fotoğraflar tam boy yüklenir; sıkıştırmayı panelin **Kalite (0–10)** seçimi
  yapar (aşağıda). Elle sıkıştırmak gerekmez.

### Görsel kalitesi ve sıkıştırılmış kopyalar (`variants`)

Panelde her görselin bir kalite seviyesi vardır: **10 = orijinal**, 0–9 arası
küçültülmüş ve sıkıştırılmış kopyalar. Seviye seçilince panel orijinali saklar ve
AVIF + WebP + JPEG (saydam görselde PNG) kopyalarını `content-medya/`ye yazar:

```jsonc
{ "level": 6, "width": 2560, "height": 1440,
  "original": { "file": "<sha256>.jpg", "mime": "image/jpeg", "size": 9943549, "width": 7952, "height": 4472 },
  "outputs":  [ { "file": "<sha256>.avif", "mime": "image/avif", "size": 204000 },
                { "file": "<sha256>.webp", "mime": "image/webp", "size": 399000 },
                { "file": "<sha256>.jpg",  "mime": "image/jpeg", "size": 325000 } ] }
```

- Site her istekte **tarayıcının `Accept` başlığında açıkça saydığı** biçimler
  arasından **en küçük dosyayı** gönderir (orijinal dâhil) ve `Vary: Accept`
  ekler. Yalnız `*/*` gönderen bağlantı önizleyicileri JPEG/PNG alır.
- Satırın kendi `file`/`mime` sütunları en küçük JPEG/PNG kopyasını gösterir;
  `variants`ı bilmeyen eski bir site sürümü de sıkıştırılmış görseli sunar.
- Kopyası diskte olmayan biçim atlanır, sıradaki en küçük gönderilir.
- `variants` boşsa (NULL) satır eskisi gibi orijinali sunar.

### Videolar veritabanında durmaz

Video satırının `bytes` sütunu boştur; `file` sütunu, veritabanının yanındaki
**`content-medya/`** klasöründe duran dosyanın adını taşır (`<sha256>.mp4`).

- **Neden**: SQLite bir BLOB'un parçasını okurken (`substr`) önce değerin
  **tamamını** yükler — ölçüldü: 400 MB'lık videoda oynatıcının istediği her
  4 MB için 470 ms ve 400 MB bellek. Tek bir değer 1 GB'ı da aşamaz. Diskteki
  dosya yalnız istenen aralıkta okunur.
- **Ad, içeriğin özetidir**: dosya asla yerinde değişmez, taslak ve yayın aynı
  dosyayı gösterir; yayınlamak videoyu değil 64 karakterlik adı kopyalar.
- **Site yalnız `^[0-9a-f]{64}\.<izinli uzantı>$` biçimindeki adı** klasörle birleştirir;
  başka bir değer (`../../...`) hiçbir dosya sunmaz. Dosyası olmayan video 404 döner.
- Klasör `CONTENT_MEDIA_DIR` ile değiştirilebilir; boşsa `CONTENT_DB`'nin yanındaki
  `content-medya/`dır. Panel de aynı klasöre yazar (`Site:MediaDir`) — iki taraf
  aynı klasörü görmelidir (Docker'da ikisi de veritabanının klasörünü bağlar).
- Kullanılmayan dosya panel tarafından **yayın ve taslak atma sırasında**,
  hiçbir veritabanı (yayın · taslak · yedek anlık kopyaları) onu göstermiyorsa ve
  bir günden eskiyse silinir. `variants` içinde adı geçen dosyalar (orijinal ve
  kopyalar) da "gösterilen" sayılır.

## Tutarlılık kuralları

Site okuduğu veriye güvenir; düzenleme arayüzünün garanti etmesi gerekenler:

1. Altı `content` satırının hepsi var ve geçerli JSON. Eksik satır sayfayı
   hataya düşürür.
2. `strings.tr` ile `strings.en` aynı anahtarlara sahip.
3. Çift dilli her alanda hem `tr` hem `en` dolu.
4. `projects.slug` ile JSON içindeki `"slug"` aynı.
5. İçerikte geçen her görsel yolunun `assets` tablosunda karşılığı var.
