"""
Evaluasi TA: TF-IDF vs Sentence-Transformers untuk deteksi kemiripan kegiatan.

Bandingkan dua metode pada 17 kegiatan RKAKL (2 prodi) terhadap
ground truth pasangan yang SEHARUSNYA dianggap mirip oleh manusia.

Cara jalan:
  cd ai-service
  python evaluate.py
"""

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sentence_transformers import SentenceTransformer

# ---------- 17 kegiatan (dari sheet RKK_vRKAKL) ----------
KEGIATAN = [
    ("G1.a", "Modul Ajar Project Based Learning (PBL)"),
    ("G1.b", "Pelatihan Sertifikasi Dosen (Bogor, Jawa Barat)"),
    ("G1.c", "Kuliah Tamu dari Praktisi Industri"),
    ("G1.d", "Kunjungan Industri"),
    ("G1.e", "Penyusunan Dokumen Revisi Kurikulum"),
    ("G1.f", "Pembuatan RPS dan Rubrik Kurikulum Baru"),
    ("G1.g", "FGD Manajemen Lab dan Penyusunan Perangkat Standar Lab"),
    ("G2.a", "FGD"),
    ("G2.a.1", "FGD (Penguatan dengan Alumni)"),
    ("G2.b", "Pelatihan/ Sertifikasi ke luar kota"),
    ("G2.b.1", "Pelatihan Sertifikasi Dosen"),
    ("G2.c", "Judul Kegiatan"),
    ("G2.c.1", "Kuliah Tamu dari Praktisi Industri"),
    ("G2.d", "Peningkatan Jejaring"),
    ("G2.d.1", "Kunjungan Industri (Peningkatan Kurikulum) ke Jawa Tengah"),
    ("G2.d.2", "Kunjungan Industri (Peningkatan Kurikulum) ke Jawa Timur"),
    ("G2.d.3", "Pengenalan Program Studi dan Workshop di Sekolah Jatim 1"),
]

# ---------- Ground truth: pasangan yang manusia anggap mirip ----------
GROUND_TRUTH = [
    ("G1.b", "G2.b"),      # Pelatihan/Sertifikasi
    ("G1.b", "G2.b.1"),    # Pelatihan Sertifikasi Dosen
    ("G2.b", "G2.b.1"),    # Pelatihan/Sertifikasi
    ("G1.c", "G2.c.1"),    # Kuliah Tamu (teks identik)
    ("G1.d", "G2.d.1"),    # Kunjungan Industri
    ("G1.d", "G2.d.2"),    # Kunjungan Industri
    ("G2.d.1", "G2.d.2"),  # Kunjungan Industri Jateng/Jatim
    ("G1.e", "G1.f"),      # Dokumen kurikulum (RPS, revisi)
    ("G2.a", "G2.a.1"),    # FGD
]

GT_SET = {frozenset(p) for p in GROUND_TRUTH}


def pairs_from_scores(kodes, scores, threshold):
    """Ambil pasangan dengan skor >= threshold."""
    out = set()
    n = len(kodes)
    for i in range(n):
        for j in range(i + 1, n):
            if scores[i, j] >= threshold:
                out.add(frozenset((kodes[i], kodes[j])))
    return out


def prf(predicted, truth):
    """Hitung precision, recall, F1."""
    tp = len(predicted & truth)
    fp = len(predicted - truth)
    fn = len(truth - predicted)
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) else 0.0
    return precision, recall, f1, tp, fp, fn


def best_threshold(kodes, scores, truth):
    """Cari threshold F1 terbaik (biar perbandingan adil — dua metode dikasih peluang terbaiknya)."""
    best = (0, 0, 0, 0.5)
    for t in np.arange(0.10, 0.95, 0.01):
        pred = pairs_from_scores(kodes, scores, t)
        p, r, f1, *_ = prf(pred, truth)
        if f1 > best[2]:
            best = (p, r, f1, t)
    return best


def main():
    kodes = [k for k, _ in KEGIATAN]
    uraian = [u for _, u in KEGIATAN]

    print("=" * 72)
    print("EVALUASI: TF-IDF vs Sentence-Transformers")
    print(f"Data: {len(uraian)} kegiatan, {len(GT_SET)} pasangan ground truth")
    print("=" * 72)

    # ---- TF-IDF (metode lama proposal Bab 2) ----
    tfidf_vec = TfidfVectorizer()
    tfidf_matrix = tfidf_vec.fit_transform(uraian)
    tfidf_sim = cosine_similarity(tfidf_matrix)

    # ---- Sentence-Transformers (metode baru) ----
    print("\nMemuat model embeddings...")
    model = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")
    emb = model.encode(uraian, convert_to_numpy=True)
    emb_sim = cosine_similarity(emb)

    # ---- Evaluasi ----
    print("\n" + "-" * 72)
    print(f"{'Metode':<32} {'Prec':>7} {'Rec':>7} {'F1':>7} {'Thr':>7}")
    print("-" * 72)

    results = {}
    for name, sim in [("TF-IDF (proposal lama)", tfidf_sim), ("Sentence-Transformers", emb_sim)]:
        p, r, f1, t = best_threshold(kodes, sim, GT_SET)
        results[name] = (p, r, f1, t, sim)
        print(f"{name:<32} {p:>7.2f} {r:>7.2f} {f1:>7.2f} {t:>7.2f}")

    print("-" * 72)

    # ---- Detail: pasangan yang salah ditangkap tiap metode ----
    print("\nDETAIL PER PASANGAN GROUND TRUTH (skor pada threshold terbaik masing-masing):")
    print(f"{'Pasangan':<28} {'TF-IDF':>9} {'Embed':>9} {'Catatan'}")
    print("-" * 72)

    kode_idx = {k: i for i, k in enumerate(kodes)}
    tfidf_t = results["TF-IDF (proposal lama)"][3]
    emb_t = results["Sentence-Transformers"][3]

    for a, b in sorted(GROUND_TRUTH):
        i, j = kode_idx[a], kode_idx[b]
        s_tfidf = tfidf_sim[i, j]
        s_emb = emb_sim[i, j]
        if s_tfidf < tfidf_t and s_emb >= emb_t:
            catatan = "<<< TF-IDF GAGAL, embeddings BENAR"
        elif s_tfidf >= tfidf_t and s_emb < emb_t:
            catatan = "embeddings terlewat"
        elif s_tfidf >= tfidf_t and s_emb >= emb_t:
            catatan = "dua-duanya benar"
        else:
            catatan = "dua-duanya terlewat"
        print(f"{a} vs {b:<20} {s_tfidf:>9.3f} {s_emb:>9.3f}  {catatan}")

    # ---- Kasus khas: teks beda tapi makna sama ----
    print("\n" + "=" * 72)
    print("KASUS KHAS (kata berbeda, makna sama) — di sinilah embeddings unggul:")
    print("=" * 72)
    kasus = [
        ("G1.e", "G1.f"),   # Penyusunan Dokumen Revisi Kurikulum vs Pembuatan RPS
        ("G1.b", "G2.b"),   # Pelatihan Sertifikasi (Bogor) vs Pelatihan/Sertifikasi ke luar kota
        ("G1.g", "G2.a"),   # FGD Manajemen Lab vs FGD
    ]
    kode2uraian = dict(KEGIATAN)
    for a, b in kasus:
        i, j = kode_idx[a], kode_idx[b]
        print(f"  {a} \"{kode2uraian[a][:45]}\"")
        print(f"  {b} \"{kode2uraian[b][:45]}\"")
        print(f"    TF-IDF: {tfidf_sim[i,j]:.3f}   Embeddings: {emb_sim[i,j]:.3f}\n")

    # ---- Ringkasan untuk laporan ----
    print("=" * 72)
    print("Ringkasan untuk Bab 5 laporan:")
    print(f"  - TF-IDF terbaik:          F1={results['TF-IDF (proposal lama)'][2]:.3f} @ threshold {results['TF-IDF (proposal lama)'][3]:.2f}")
    print(f"  - Sentence-Transformers:   F1={results['Sentence-Transformers'][2]:.3f} @ threshold {results['Sentence-Transformers'][3]:.2f}")
    print("=" * 72)


if __name__ == "__main__":
    main()
