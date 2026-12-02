# Durum (2 Aralık 2026, sürüm 0.6)

## Ana karar
Küre projenin girişi oldu, kök `index.html`. Arayüz İngilizce. 2B atlas donduruldu.

## Yayında
- Küre (kök): dokuma dünya, gömülü MODIS bulut maskesi, 235 korpus kaydı üreticisinin kenti üzerinde,
  Hasankeyf'e hatlar, bölüm katmanları, yıl sürgüsü, kayıt kartı, uydu parçaları, göl sınırı (525 m modeli),
  yörüngeler, yükseklik göstergesi.
- Derin yakınlaşma: uzaydan vadiye kesintisiz iniş. Karo dörtlü ağacı (`tiles.js`), Sentinel-2 cloudless
  2024 z14'e kadar, altında Esri Wayback 2024-01-18. Arazi yüksekliği terrarium karosundan, abartısız.
  Dünya ölçeği eşyası inerken soluyor. Tekerlek ve sürükleme yer yüksekliğiyle ölçekleniyor.
  Kamera arazinin 250 m üstünde tutuluyor. En aşağı yaklaşık 1,3 km.
- `catalog/`: eski görsel katalog, taşınmadan yeni adresten açılıyor.
- `harita/`: dondurulmuş 2B atlas ve 3B anlatı. 11 dosya, 59 olay, 260 yerleşim, anıtlar, 235 kayıtlık arşiv,
  kütüphane, katmanlar, analiz, gün gün dolum (MODIS), PNG dışa aktarım. TR ve EN.

## Bu oturumda çözülenler
- NASA GIBS bulut dokusu hiç gelmiyormuş: WMS 4096 genişliği reddediyor, servis ayrıca aralıklı yanıt veriyor.
  Doku 2048x1024 indirilip eşiklendi ve `corpus/clouds.png` olarak depoya gömüldü. Artık dış çağrı yok.
- Esri Wayback 41468 (2024-01-18) her karoda 301 ile 44873'e (2023-03-15) yönleniyor. Yönlendirmeyi
  atlayıp 44873'ü doğrudan istemek tarihi her yerde sabitler, o yüzden belgelenmiş sürüm isteniyor.
- Wayback'in olmayan karoları 404 dönüyor ve 404 yanıtında CORS başlığı yok; tarayıcı konsolunda CORS
  hatası görünür. Yedek olarak EOX isteniyor, görüntüde boşluk oluşmuyor.

## Sıradaki iş: her şeyi küreye taşımak
1. ~~Derin yakınlaşma~~ bitti.
2. Vadi katmanları küre üzerinde: yerleşimler (Kürtçe/Ermenice ad, 2007-2024 nüfus), anıtlar, arkeoloji,
   kamulaştırma 2016, göl, boğulan yollar. Atlasın biçim dili (üçgen, çarpı, kare, boş kare, elmas) korunur.
3. Olaylar ve zaman: 59 olay ve gün gün dolum küre üzerinde zaman sürgüsüne bağlanır.
4. Anlatı: `hikaye.html`'in 12 bölümü küre üzerinde yönlendirilmiş kamera yolu olur.
5. `data/` içindeki Türkçe alan adlı geojson dosyaları küreye bağlanırken İngilizceye çevrilir.
6. Görüntü tarihi sürgüsü: aynı yerin 2014, 2018, 2019, 2021, 2024 Wayback sürümleri. Dolum öncesi
   ve sonrası aynı kamerada karşılaştırılır. Sürüm numaraları aşağıda.

## Bilinen veri sorunları
- 73 yerleşim doğrulanmamış hesap. RAP 2005 ve ÇED 2005 köy ekleri bulunamadı.
- Küre kent atamaları anahtar sözcükle; kişi adlarının çoğu İstanbul'a yazıldı, yanlışlar var.
- Korpus 235 kayıt, katalog 237 diyor; bölüm 14 (sergiler) eksik.
- Bazı korpus önizleme görselleri yanlış (ör. 2.03'te reklam görseli).
- `wikidata_yerlesim.json` sorgu çıktısından elle aktarıldı; atıftan önce kontrol.
- Kamulaştırma 2016: 48 köyün 43'ü konumlu, 15'inde ad eşleşmesi belirsiz. Resmî Gazete metni görülmedi.
- Arkeoloji 29 alanın 11'i, barajların 11'de 9'u konumsuz.
- Dosya 04 metni ana yol için 16 km, grafik 19 km diyor; hangisi doğru bakılacak.

## Gözle sınanmayanlar
- Kare hızı ölçülmedi: tarayıcı paneli gizliyken animasyon kısılıyor. Gerçek pencerede bakılacak.
- `harita/hikaye.html`: 12 bölümün kamera açıları koordinattan kuruldu, `?kamera=1` ile bakılmadı.
- `harita/en/`: çeviri gözden geçirilmedi.
- `harita/topo/`: depoya alınmadı, karar verilmedi.

## Açık işler
- Esri Wayback gerçek çekim tarihleri (`wayback_cekim.json`; ek.js hazır, veri yok).
- Sentinel-2 ile ay ay su yüzeyi (NDWI); yükseklik modeliyle köy köy derinlik.
- CORONA / tarihi hava fotoğrafı katmanı.
- Kopan yol bağlantıları ağ analizi.
- Saha fotoğraflarının yer eşleştirmesi (fotoğraflarda GPS yok).

## Dış kaynak adresleri (CORS doğrulandı)
- EOX Sentinel-2: `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-{YIL}_3857/default/g/{z}/{y}/{x}.jpg` (2017-2024)
- Esri Wayback: `.../World_Imagery/WMTS/1.0.0/default028mm/MapServer/tile/{sürüm}/{z}/{y}/{x}` (10=2014, 13045=2018, 12576=2019, 1049=2021, 41468=2024)
- NASA GIBS WMS: aralıklı, en çok 2048 genişlik. Bulut maskesi artık gömülü.
- JRC Global Surface Water `tiles2021`; arazi: `s3.amazonaws.com/elevation-tiles-prod/terrarium`.
