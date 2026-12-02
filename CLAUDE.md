# atlas-tig: Visibility and Erasure

Yelta Köm'ün doktora araştırmasının (Ilısu Barajı, Hasankeyf, Dicle vadisi) web projesi.
GitHub Pages, `main` dalının kökünden yayınlanır.
Canlı: https://yeltakom.github.io/atlas-tig/

## Ana karar (2 Aralık 2026)
Projenin ana şeyi **küre**. Her şey kürede toplanır, arayüz dili **İngilizce**.
2B atlas (`harita/`) donduruldu: yerinde durur, çalışır, artık geliştirilmez.
Yeni metin, yeni katman, yeni veri yalnız küreye eklenir.

## Yapı
- `index.html` + `globe.js`: küre. Projenin girişi. Three.js. İngilizce.
- `data/`: kürenin verisi. İngilizce json + geojson. `globe.json` (kent, kayıt, göl sınırı), `korpus.json` (235 kayıt).
  Çoğu geojson henüz Türkçe alan adlı; küreye bağlanırken çevrilecek.
- `corpus/`: korpus küçük görselleri, `kara.png` (kara maskesi), `clouds.png` (MODIS bulut maskesi, 19.07.2019, gömülü).
- `images/`: tam boy görsel havuzu. Hem katalog hem korpus kartları kullanır.
- `vendor/three/`: Three.js.
- `catalog/`: eski görsel katalog (Visibility and Erasure). Kök dosyalarını (`app.jsx`, `data.js`, `styles.css`...) olduğu gibi kullanır. Dokunma.
- `harita/`: **dondurulmuş** 2B atlas (TR + `en/`), 3B anlatı (`hikaye.*`), kendi `data/` ve `vendor/` kopyası. Yalnız bozulmasın diye bakılır.
- `harita/_calisma/`: sınama ve çeviri betikleri. Yayının parçası değil.
- `harita/topo/`: depoya alınmamış deneme. Karar verilmedi.

## Değişmez kurallar
- Site arama motorlarına kapalı: her HTML'de `noindex, nofollow, noarchive`.
- `saha_isaretleri.geojson` depoya ve yayına GİRMEZ. Yalnız T7'deki yerel kopyada.
- Görüşmeler, görüşülen kişiler ve görüşme yerleri onay bitene kadar haritalanmaz, adlandırılmaz.
- T7'deki ham veri (`08_Maps_GIS`, `01_Field_Photographs`, `scraped`) salt okunur. Yalnız `09_Atlas_Projesi` içine yaz. Diskte dosya silme.
- Tez metnini Yelta yazar. Burada veri, harita, kısa kayıt metni üretilir; tez paragrafı yazılmaz.
- Metinlerde uzun tire yok. Kısa cümle, kaynaklı. Her kayıtta kaynak alanı zorunlu.
- Hesapla bulunan sonuçlar (73 yerleşim, su modeli, konum atamaları) "computed, unverified" diye etiketlenir. Koordinat ya da kaynak uydurma.
- Görsel dil: Urban Surveillance Bureau çizgisi. Yalnız siyah, beyaz, gri; kalın Helvetica; 1 px çizgi; köşe yuvarlama, gölge, renk yok. Kategori renkle değil biçimle ayrılır (üçgen kazı, çarpı eski yer, kare yeni yer, boş kare yeni yerleşim, elmas kamulaştırma). İstisna: göl sınırı pembe.
- Kullanımı düşük tut, yanıtlar kısa ve Türkçe. Siteye giren metin İngilizce.

## Çalışma düzeni
- Dal: `harita-atlasi`. Yayın için aynı commit `main`'e de itilir:
  `git push origin harita-atlasi && git push origin harita-atlasi:main`
- Yerelde bak: kökte `python3 -m http.server 8000` (ya da `.claude/launch.json` ile "atlas").
  Değişikliği tarayıcıda gerçek altlıkla gör, sonra it.
- JS/CSS değişince HTML'deki `?v=` sayısını artır (önbellek).
- Yayından sonra kökü T7'ye kopyala:
  `/Volumes/T7 Shield/25_TUR_Batman/22_TUR_Hasankeyf/09_Atlas_Projesi/site/` (saha dosyasına dokunmadan).

Güncel durum ve açık işler: `DURUM.md`.
