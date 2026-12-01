"""
AI Service e-RKK — FastAPI + sentence-transformers.

Tiga endpoint inti:
  POST /embed      — teks kegiatan -> vektor 384 dimensi
  POST /similarity — hitung cosine similarity antar teks
  POST /cluster    — agglomerative clustering berdasarkan ambang kemiripan

Menyimpan hasil langsung ke PostgreSQL (pgvector) supaya Laravel tinggal membaca.

Cara jalan:
  cd ai-service
  python -m uvicorn main:app --port 8001
"""

import os
from contextlib import asynccontextmanager

import numpy as np
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from sklearn.cluster import AgglomerativeClustering
from sklearn.metrics.pairwise import cosine_similarity
import psycopg2
from pgvector.psycopg2 import register_vector

# ---------- konfigurasi ----------
MODEL_NAME = "paraphrase-multilingual-MiniLM-L12-v2"
DB = {
    "host": os.getenv("DB_HOST", "127.0.0.1"),
    "port": os.getenv("DB_PORT", "5432"),
    "dbname": os.getenv("DB_NAME", "rkk"),
    "user": os.getenv("DB_USER", "rkk"),
    "password": os.getenv("DB_PASSWORD", "rkk123"),
}


# ---------- model dimuat sekali di awal ----------
class State:
    model: SentenceTransformer | None = None
    conn = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"[ai] memuat model {MODEL_NAME} ...")
    State.model = SentenceTransformer(MODEL_NAME)
    print(f"[ai] model siap ({State.model.get_sentence_embedding_dimension()} dim)")
    State.conn = psycopg2.connect(**DB)
    register_vector(State.conn)
    print(f"[ai] terhubung PostgreSQL {DB['dbname']}@{DB['host']}:{DB['port']}")
    yield
    if State.conn:
        State.conn.close()


app = FastAPI(title="e-RKK AI Service", lifespan=lifespan)


# ---------- skema request ----------
class EmbedRequest(BaseModel):
    texts: list[str]
    model: str | None = None


class SimilarityRequest(BaseModel):
    texts: list[str]
    model: str | None = None


class ClusterRequest(BaseModel):
    usulan_id: int | None = None   # opsional — lingkup lintas prodi pakai tahun
    tahun: int = 2026
    kegiatan: list[dict]          # [{id, kode, uraian}, ...]
    threshold: float = 0.55       # cosine >= threshold -> satu klaster
    model: str | None = None


# ---------- endpoint ----------
@app.get("/health")
def health():
    return {"ok": True, "model": MODEL_NAME}


@app.post("/embed")
def embed(req: EmbedRequest):
    """Ubah daftar teks menjadi vektor numerik."""
    if not State.model:
        raise HTTPException(503, "Model belum dimuat")
    vectors = State.model.encode(req.texts, convert_to_numpy=True)
    return {
        "model": MODEL_NAME,
        "dim": int(vectors.shape[1]),
        "vectors": vectors.tolist(),
    }


@app.post("/similarity")
def similarity(req: SimilarityRequest):
    """Hitung matriks cosine similarity antar semua pasangan teks."""
    if not State.model:
        raise HTTPException(503, "Model belum dimuat")
    vectors = State.model.encode(req.texts, convert_to_numpy=True)
    sim = cosine_similarity(vectors)
    return {
        "model": MODEL_NAME,
        "n": len(req.texts),
        "matrix": sim.round(4).tolist(),
    }


@app.post("/cluster")
def cluster(req: ClusterRequest):
    """
    Klasterisasi kegiatan:
      1. embed semua uraian
      2. agglomerative clustering (cosine, average linkage)
      3. simpan embedding + similarity_log + cluster_run + cluster_member ke PG
    """
    if not State.model:
        raise HTTPException(503, "Model belum dimuat")
    if len(req.kegiatan) < 2:
        raise HTTPException(400, "Minimal 2 kegiatan untuk dikelompokkan")

    uraian = [k["uraian"] for k in req.kegiatan]
    vectors = State.model.encode(uraian, convert_to_numpy=True)
    sim = cosine_similarity(vectors)

    # Agglomerative: jarak = 1 - cosine. Ambang jarak = 1 - threshold.
    distance_threshold = 1.0 - req.threshold
    n = len(uraian)
    labels = AgglomerativeClustering(
        n_clusters=None,
        metric="cosine",
        linkage="average",
        distance_threshold=distance_threshold,
    ).fit_predict(vectors)

    jumlah_cluster = len(set(labels))

    # ---- simpan ke PostgreSQL ----
    cur = State.conn.cursor()
    model_name = MODEL_NAME

    # 1. embeddings
    for i, k in enumerate(req.kegiatan):
        cur.execute(
            """
            INSERT INTO embeddings (kegiatan_id, model_name, vector, created_at, updated_at)
            VALUES (%s, %s, %s, now(), now())
            ON CONFLICT (kegiatan_id, model_name)
            DO UPDATE SET vector = EXCLUDED.vector, updated_at = now()
            """,
            (k["id"], model_name, vectors[i].tolist()),
        )

    # 2. similarity_logs (hanya pasangan dengan skor > 0)
    cur.execute("DELETE FROM similarity_logs WHERE tahun = %s AND model_name = %s", (req.tahun, model_name))
    for i in range(n):
        for j in range(i + 1, n):
            score = float(sim[i, j])
            if score > 0.01:
                cur.execute(
                    """
                    INSERT INTO similarity_logs (usulan_id, tahun, kegiatan_a_id, kegiatan_b_id, score, model_name, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, now())
                    """,
                    (req.usulan_id, req.tahun, req.kegiatan[i]["id"], req.kegiatan[j]["id"], score, model_name),
                )

    # 3. cluster_run + cluster_members
    cur.execute(
        """
        INSERT INTO cluster_runs (usulan_id, tahun, model_name, threshold, algorithm, jumlah_cluster, created_at)
        VALUES (%s, %s, %s, %s, %s, %s, now()) RETURNING id
        """,
        (req.usulan_id, req.tahun, model_name, req.threshold, "agglomerative-cosine", jumlah_cluster),
    )
    run_id = cur.fetchone()[0]

    # centroid per klaster untuk skor keanggotaan
    for label in sorted(set(labels)):
        idxs = [i for i in range(n) if labels[i] == label]
        centroid = vectors[idxs].mean(axis=0)
        centroid = centroid / (np.linalg.norm(centroid) + 1e-9)
        for i in idxs:
            score_to_centroid = float(np.dot(vectors[i], centroid))
            cur.execute(
                """
                INSERT INTO cluster_members (cluster_run_id, cluster_label, kegiatan_id, score_to_centroid, created_at, updated_at)
                VALUES (%s, %s, %s, %s, now(), now())
                """,
                (run_id, int(label) + 1, req.kegiatan[i]["id"], score_to_centroid),
            )

    State.conn.commit()

    # ---- siapkan hasil untuk respons ----
    clusters = {}
    for i in range(n):
        label = int(labels[i]) + 1
        clusters.setdefault(label, []).append(
            {
                "kegiatan_id": req.kegiatan[i]["id"],
                "kode": req.kegiatan[i]["kode"],
                "uraian": req.kegiatan[i]["uraian"],
            }
        )

    return {
        "ok": True,
        "cluster_run_id": run_id,
        "model": model_name,
        "threshold": req.threshold,
        "jumlah_cluster": jumlah_cluster,
        "clusters": [{"cluster_label": k, "members": v} for k, v in sorted(clusters.items())],
    }
