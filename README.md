# Penjana Badan SUV 3D (CAD Berparameter)

Aplikasi web interaktif berasaskan **Vite + React + Tailwind CSS + Three.js** untuk membantu pelajar kejuruteraan automotif merekabentuk badan SUV 3D secara berparameter, menilai metrik aerodinamik & *off-road* secara masa nyata, serta mengeksport model dalam format kejuruteraan **.STEP (ISO 10303-21 AP214)** dan **.STL**.

## Ciri Utama
- **4 Pratetap Rujukan Industri:** Off-Roader / Boxy, Urban Crossover, SUV-Coupe / Sport, dan Full-Size Family SUV.
- **Kawalan Proporsi & Off-Road:** Dimensi kotak ($L, W, H, h_g$), nisbah jarak roda, *approach angle*, dan *departure angle*.
- **Ukiran Permukaan (*Styling*):** *Beltline rake*, *tumblehome*, *shoulder shelf*, *rear haunch*, *rocker tuck-in*, *door scallop*, *roof crown*, *hood power dome*, dan *edge sharpness*.
- **Perincian Modular:** Potongan ruang tayar (Bulat / Trapezoid), *fender flare*, gril hadapan, lekukan kaca, *roof rails*, *spoiler*, *diffuser* bersirip, dan bekas tayar simpanan belakang.
- **Paparan Studio & Rajah 2D:** Bar kamera pantas (`Isometrik`, `Depan`, `Sisi`, `Atas`), rajah profil 2D SVG masa nyata, dan kad metrik aerodinamik.
- **Eksport Skala 1:1 (mm):** Muat turun terus ke `.STEP` dan `.STL`.

## Cara Terbitkan ke GitHub & Vercel
1. Nyahmampat (*unzip*) folder projek ini.
2. Muat naik semua fail ke repositori GitHub baharu.
3. Log masuk ke [Vercel](https://vercel.com), klik **Add New Project**, dan pilih repositori GitHub tersebut.
4. Klik **Deploy** (Vercel akan mengesan Vite secara automatik tanpa konfigurasi tambahan).

## Pembangunan Tempatan (Local)
```bash
npm install
npm run dev
```
