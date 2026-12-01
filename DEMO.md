# Skrip Demo 5 Menit — e-RKK PENS + Clustering Kegiatan

Persiapan sebelum demo (jalankan di 3 terminal):

```bash
# Terminal 1 — Docker PostgreSQL
docker start rkk-pg

# Terminal 2 — Laravel backend (port 3001)
cd backend
php artisan serve --port=3001

# Terminal 3 — Python AI service (port 8001)
cd ai-service
python -m uvicorn main:app --port 8001

# Terminal 4 — React frontend
npm run dev
```

Buka browser: `http://localhost:5173`

---

## Demo (5 menit)

### 0:30 — Buka Dashboard
> "Ini dashboard pimpinan. Data live dari PostgreSQL. Ada 13 item belanja dan 17 kegiatan dari 2 prodi."

### 1:00 — Buka menu PENGGARANAN → Kegiatan RKAKL
> "Ini data sumber dari dosen: 17 kegiatan dari Prodi Mekatronika (G1) dan Prodi Sistem Pembangkit Energi (G2). Tiap kegiatan punya kode unik seperti G1.d, G2.b.1."

Tunjukkan: tabel 17 kegiatan, tombol "Ubah" dan "Buat Revisi".

### 2:00 — Buka menu MONITORING → Klaster Kegiatan
> "Ini inti TA saya. Tombol 'Jalankan Klasterisasi' mengirim 17 uraian ke Python AI, diubah jadi vektor numerik (embedding), lalu dihitung kemiripannya pakai cosine similarity, dan dikelompokkan otomatis."

Klik **Jalankan Klasterisasi**. Tunggu 2-3 detik.

> "Hasilnya: 8 klaster. Lihat Klaster 1 — ada 'Kuliah Tamu dari Praktisi Industri' dari Mekatronika DAN dari Sistem Pembangkit Energi. Kegiatannya sama, cuma ditulis di prodi berbeda. Sistem mendeteksi ini otomatis."

Tunjukkan Klaster 5 (3 pelatihan sertifikasi dengan penulisan berbeda) dan Klaster 3 (kegiatan kurikulum).

### 3:30 — Geser threshold, jalankan ulang
> "Kalau ambang kemiripan dinaikkan ke 70%, klaster jadi lebih ketat — hanya yang benar-benar mirip yang tergabung. Kalau diturunkan ke 40%, lebih banyak yang masuk. Ini yang bisa disetel sesuai kebutuhan."

Geser slider ke 0.70 → Jalankan → tunjukkan klaster berkurang.

### 4:00 — Buka menu Kegiatan RKAKL → Buat Revisi
> "Kalau prodi mengubah kegiatannya — misalnya Revisi 1 — sistem tidak menimpa data lama. Versi baru dibuat, data lama tetap tersimpan. Lalu klasterisasi dijalankan ulang untuk versi revisi itu."

Klik "Buat Revisi" pada G1, beri catatan, ok. Tunjukkan versi berubah.

### 4:30 — Tunjukkan evaluasi (buka terminal)
```bash
cd ai-service
python evaluate.py
```
> "Saya bandingkan metode lama (TF-IDF, sesuai proposal awal) dengan metode baru (Sentence-Transformers). Untuk kasus 'Penyusunan Dokumen Revisi Kurikulum' vs 'Pembuatan RPS dan Rubrik Kurikulum Baru' — kata-katanya beda tapi makna sama. TF-IDF gagal (skor 0.12), embeddings berhasil (skor 0.62). Ini bukti embeddings menangkap makna, bukan cuma kata."

### 5:00 — Selesai
> "Arsitektur: React → Laravel (PHP) → Python FastAPI (AI) → PostgreSQL + pgvector. Semua data vektor disimpan di pgvector, jadi bisa di-query langsung di database."

---

## Jawaban untuk pertanyaan dosen yang mungkin

**"Kenapa bukan Laravel saja untuk AI-nya?"**
Python punya ekosistem NLP yang jauh lebih matang (sentence-transformers, scikit-learn). Laravel memanggil Python sebagai microservice — pola umum di industri.

**"Kenapa PostgreSQL, bukan SQLite?"**
pgvector menyimpan vektor 384 dimensi dan menghitung cosine similarity langsung di database. SQLite tidak punya ekstensi vektor.

**"Berapa datasetnya?"**
17 kegiatan dari 2 prodi (sheet RKK_vRKAKL). Untuk skala penuh (501 baris + semua prodi), pipeline yang sama tinggal dijalankan dengan data lebih banyak.

**"Metrik evaluasinya apa?"**
Precision, Recall, F1 terhadap ground truth 9 pasangan yang manusia anggap mirip. Ditambah analisis kasus khas (kata beda makna sama).
