# Awas Emak!

Endless runner 3D ringan bertema gang kampung. Bantu Emak menghindari gerobak; ember dan pembatas rendah bisa dilompati. Skor adalah jarak tempuh dan rekor disimpan di perangkat.

## Main di web

```sh
npm install
npm run dev
```

Buka URL lokal yang dicetak Vite. Gunakan `←` / `→` atau `A` / `D` untuk pindah lajur, `↑` / `Spasi` / `W` untuk lompat, dan `Esc` / `P` untuk jeda. Di layar sentuh, geser kiri/kanan untuk pindah lajur, geser atas atau ketuk arena untuk lompat; tersedia juga tombol di bawah layar.

## Build web

```sh
npm test
npm run build
npm run preview
```

Hasil web berada di `dist/`. Tidak ada aset atau API eksternal yang wajib diunduh saat bermain.

## Android (Capacitor)

Proyek Android sudah tersedia di folder `android/`. Memerlukan Node.js 22+, Android Studio dan Android SDK sesuai [persyaratan Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup) (Android Studio memasang JDK yang sesuai). Untuk membuka dan membangun aplikasi:

```sh
npm install
npm run build
npx cap sync android
npx cap open android
```

Setelah mengubah kode web, jalankan `npm run build && npx cap sync android`, lalu build atau jalankan melalui Android Studio. ID aplikasi sudah didefinisikan di `capacitor.config.json`. Ikon dan splash Android dapat diregenerasi dengan `python3 scripts/generate_android_art.py` (memerlukan Pillow). WebView Android memerlukan dukungan WebGL; uji pada perangkat target sebelum rilis. Kontrol sentuh dan tampilan responsif sudah tersedia, tetapi paket APK/AAB belum diuji dalam repo ini.
