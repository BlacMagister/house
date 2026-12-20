# Villa Sora — Dream House 3D

[Buka tur 3D di GitHub Pages](https://blacmagister.github.io/house/). Setiap push ke main memicu build dan publikasi otomatis.

Tur rumah tropis dua lantai untuk browser WebGL 2. Bahasa antarmuka Indonesia. Semua aset disajikan secara lokal. Orientasi denah mengikuti gambar acuan dengan jalan di bawah, gazebo di kanan atas, dan carport di depan.

## Menjalankan tur

**Tanpa instalasi** — Buka Villa-Sora.html di Chrome atau Edge pada komputer. File berisi seluruh aset, termasuk pencahayaan dan model 3D. Untuk membuat ulang file, gunakan `npm run portable` setelah instalasi dependensi. Hasilnya ada di dist.

Gunakan Node.js 22 atau 24. Jalankan `npm ci` lalu `npm run dev` dari folder proyek dan buka http://localhost:5173. Untuk produksi, jalankan `npm run build` lalu sajikan folder dist di root situs melalui HTTP. Gunakan `npm run preview` untuk memeriksa build lokal. Aktifkan akselerasi grafis di browser. Render perangkat lunak bisa sangat lambat.

## Navigasi

- **Orbit** untuk memutar dengan seretan, menggeser dengan klik kanan, dan memperbesar dengan roda mouse atau dua jari.
- **Jalan** dan **Karakter** untuk bergerak menggunakan WASD atau joystick. Seret untuk menoleh. Tombol panah kiri dan kanan juga memutar arah pandang.
- Dekati pintu dan tekan **E** atau tombol buka. Tangga berbentuk L berada di sisi kiri ruang keluarga. Dari titik Tangga di lantai dasar, berjalan lurus ke bordes lalu belok kanan untuk naik. Dari lantai atas, berjalan turun ke bordes lalu belok kiri.
- Ketuk nama lokasi di atas atau denah kecil. Pilih lantai lalu nomor atau nama ruangan untuk langsung berpindah.
- **Diorama** menampilkan potongan lantai. Tombol 1 dan 2 di kanan memilih lantai atau memindahkan pemain saat berjalan. Ikon tumpukan mengembalikan tampilan seluruh rumah. Ikon rumah mengatur atap.
- Ikon matahari beralih ke malam. Panel pengaturan mengubah lampu, warna kayu dan kain. Kamera mengunduh PNG tanpa antarmuka. Perubahan berlaku selama sesi.

## Model dan kode

Satu unit sama dengan satu meter. Lahan berukuran 14 × 24 m. Titik (0,0) pada bidang XZ adalah sudut kiri belakang. Elevasi lantai 0 dan 3,55 m. Ukuran ruang, ketinggian, bukaan, struktur dan detail interior merupakan perkiraan visual dari gambar, bukan gambar kerja konstruksi.

- src/scene.ts memuat geometri, material PBR, titik kunjungan, batas Rapier dan objek animasi. Geometri statis digabung per material dan lantai. Bayangan matahari diperbarui saat tampilan berubah. Bayangan kontak menggunakan tekstur radial.
- src/main.tsx mengatur tampilan React Three Fiber, kamera, kontrol, animasi, dan antarmuka. Rapier memeriksa ruang gerak horizontal. Elevasi mengikuti kemiringan tangga. Air dan ikan memakai animasi prosedural.
- public berisi GLB siap pakai. Jalankan `blender -b -P assets.py` dengan Blender 4.3 untuk membuat ulang palem dan sofa.
- Dengan server dev aktif dan Chromium di /usr/bin/chromium, jalankan `node routes.mjs` untuk memeriksa akses dari tangga pada kisi 10 cm dengan pintu terbuka. Jalankan `node check.mjs` untuk mengambil gambar uji di /tmp.

## Aset

HDRI [Kiara 1 Dawn](https://polyhaven.com/a/kiara_1_dawn) dan tekstur [marmer](https://polyhaven.com/a/marble_01), [kayu](https://polyhaven.com/a/oak_veneer_01), [papan](https://polyhaven.com/a/brown_planks_03), [plester](https://polyhaven.com/a/plastered_wall_02), [dinding](https://polyhaven.com/a/beige_wall_001), [rumput](https://polyhaven.com/a/grass_path_2) berasal dari Poly Haven, lisensi CC0.

## Pengujian versi mandiri

Setelah build portabel, jalankan `node offline.mjs` untuk memuat HTML pada viewport 390 × 844 menggunakan Chromium dan memblokir seluruh permintaan HTTP lain. File uji disajikan oleh Playwright. Akses langsung lewat file lokal bergantung pada aturan browser. Uji ini tidak mengukur kecepatan perangkat seluler fisik.

Simulasi memakai batas tabrakan sederhana untuk dinding, pintu tertutup dan furnitur utama. Daun pintu terbuka, tanaman kecil, dan dekorasi bukan penghalang. Kamera orang ketiga mendekat di area sempit. Kolam hanya bisa dilihat dari luar. Kustomisasi mengubah warna material kayu dan kain, tanpa memindahkan perabot.

## Penyesuaian denah

Arah utara berada di atas pada tampilan awal Diorama. Kolam renang 3,5 × 10 m berada di timur. Di utara terdapat studio seni 3,5 × 4 m, laundry 3,5 × 2,2 m, kolam koi 4 × 2,6 m dan gazebo 2,5 × 2,5 m. Carport menggunakan bidang 7,5 × 5 m. Tangga L menghubungkan ruang keluarga ke sisi gym di lantai atas. Perpustakaan dan area anak berbagi akses ke koridor selebar 1,5 m. Kamar mandi utama tersambung melalui ruang pakaian.

Sejumlah ukuran ruang dan rantai dimensi pada kedua gambar berbeda. Contohnya, total segmen vertikal lantai atas melebihi 24 m. Model mempertahankan tapak dan urutan ruang. Ukuran bersih kamar, balkon dan teras disesuaikan dengan dinding, sirkulasi dan pertemuan antarlantai.

Modul src/lighting.ts menghitung bayangan sekitar serta sebaran cahaya lampu pada kisi tiga dimensi berjarak 10 cm saat tur dimuat. Pencahayaan ini melengkapi HDRI dan lampu dinamis. Gunakan node views.mjs dengan server dev untuk memeriksa fasad, ruang keluarga, kamar putri, ruang tamu, dan kamar utama.

## Pencahayaan dan material

Langit dan pantulan menggunakan [Kloppenheim 06 Pure Sky](https://polyhaven.com/a/kloppenheim_06_puresky). Tekstur tambahan meliputi [aspal](https://polyhaven.com/a/asphalt_02), [granit](https://polyhaven.com/a/granite_tile_04), [linen](https://polyhaven.com/a/rough_linen) dan peta normal kayu ek. Semua aset ini berasal dari Poly Haven dengan lisensi CC0.

Tekstur `public/irradiance.jpg` menyimpan hasil perhitungan bayangan dan cahaya lampu pada permukaan statis. Build produksi langsung menggunakan berkas ini. Setelah mengubah geometri atau tata lampu, jalankan server Vite di port 5173 lalu jalankan `node tools/bake.mjs` di terminal kedua. Proses ini memerlukan Playwright, Chromium, g++ dengan OpenMP, Embree 4 dan ImageMagick dengan perintah convert. Sertakan tekstur hasil perhitungan dalam commit yang sama dengan perubahan model.

Pantulan marmer dan carport memakai kamera cermin pada lantai aktif dengan tekstur 512 × 384 piksel dan mipmap untuk memperhalus pantulan. Efek ini dimatikan saat membuka denah, ketika dukungan render tekstur floating point tidak tersedia, atau saat aplikasi menurunkan resolusi pada perangkat lambat. Area pantulan mengikuti batas pelat lantai dan menyisakan bukaan tangga. Jika pelat dipindahkan, sesuaikan juga bidang di `src/polish.ts`.
