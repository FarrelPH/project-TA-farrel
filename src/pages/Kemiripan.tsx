import { Alert, Button, Card, Slider, Table, Tag } from 'antd';
import { useCallback, useEffect, useState } from 'react';

// Halaman Klaster Kegiatan — data asli dari Python AI (sentence-transformers + cosine).
// Endpoint: POST /api/clustering/run, GET /api/clustering/hasil, GET /api/clustering/similarity

interface ClusterMember {
  kegiatan_id: number;
  kode: string;
  uraian: string;
  score_to_centroid: number;
}
interface Cluster {
  cluster_label: number;
  members: ClusterMember[];
}
interface ClusterResult {
  run_id: number;
  tahun: number;
  model: string;
  threshold: number;
  algorithm: string;
  jumlah_cluster: number;
  created_at: string;
  clusters: Cluster[];
}
interface SimRow {
  a_kode: string;
  a_uraian: string;
  b_kode: string;
  b_uraian: string;
  score: number;
}

export default function Kemiripan() {
  const [threshold, setThreshold] = useState(0.55);
  const [result, setResult] = useState<ClusterResult | null>(null);
  const [simRows, setSimRows] = useState<SimRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTopPairs, setShowTopPairs] = useState(false);

  const loadHasil = useCallback(async () => {
    try {
      const r = await fetch('/api/clustering/hasil?tahun=2026');
      const j = await r.json();
      if (j.data) setResult(j.data);
    } catch { /* biarkan kosong */ }
  }, []);

  const loadSimilarity = useCallback(async () => {
    try {
      const r = await fetch('/api/clustering/similarity?tahun=2026&limit=15');
      const j = await r.json();
      if (j.data) setSimRows(j.data);
    } catch { /* biarkan kosong */ }
  }, []);

  useEffect(() => { loadHasil(); loadSimilarity(); }, [loadHasil, loadSimilarity]);

  const jalankan = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch('/api/clustering/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tahun: 2026, threshold }),
      });
      const j = await r.json();
      if (j.error) { setError(j.error); return; }
      // ambil hasil tersimpan (dengan skor centroid)
      await loadHasil();
      await loadSimilarity();
    } catch (e) {
      setError('Gagal menghubungi server: ' + String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h2>Pengelompokan Kegiatan Mirip (Clustering)</h2>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={
          result
            ? `Model ${result.model} • Ambang ${Math.round(result.threshold * 100)}% • ${result.jumlah_cluster} klaster • Dihitung ${new Date(result.created_at).toLocaleString('id-ID')}`
            : 'Belum ada klaster. Klik "Jalankan Klasterisasi" untuk mengelompokkan 17 kegiatan lintas prodi.'
        }
      />

      <div className="cluster-summary">
        <div className="cs-item">
          <span className="cs-label">Kegiatan</span>
          <span className="cs-value">17</span>
        </div>
        <div className="cs-item">
          <span className="cs-label">Prodi</span>
          <span className="cs-value">2</span>
        </div>
        <div className="cs-item">
          <span className="cs-label">Klaster</span>
          <span className="cs-value">{result?.jumlah_cluster ?? '—'}</span>
        </div>
        <div className="cs-item">
          <span className="cs-label">Ambang Kemiripan</span>
          <span className="cs-value">{Math.round(threshold * 100)}%</span>
        </div>
        <div className="cs-item" style={{ flex: 1, minWidth: 220 }}>
          <span className="cs-label">Geser ambang, lalu jalankan ulang</span>
          <Slider min={0.3} max={0.9} step={0.05} value={threshold} onChange={setThreshold} />
        </div>
        <div className="cs-item" style={{ justifyContent: 'flex-end' }}>
          <Button type="primary" loading={loading} onClick={jalankan}>
            Jalankan Klasterisasi
          </Button>
        </div>
      </div>

      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}

      {result && (
        <>
          <h3>Hasil Klaster ({result.jumlah_cluster} grup)</h3>
          {result.clusters.map((c) => (
            <div className="cluster-card" key={c.cluster_label}>
              <div className="cluster-card-head">
                Klaster {c.cluster_label}
                <span className="cc-count">{c.members.length} kegiatan</span>
              </div>
              <div className="cluster-card-body">
                {c.members.map((m) => (
                  <div
                    className={'cluster-member' + (c.members.length === 1 ? ' lone' : '')}
                    key={m.kegiatan_id}
                  >
                    <span className="cm-kode">{m.kode}</span>
                    <span className="cm-uraian">{m.uraian}</span>
                    <span className="cm-score">{(m.score_to_centroid * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      <Card
        title="Pasangan Kemiripan Tertinggi"
        style={{ marginTop: 16 }}
        extra={
          <Button size="small" onClick={() => setShowTopPairs(!showTopPairs)}>
            {showTopPairs ? 'Sembunyikan' : 'Tampilkan'}
          </Button>
        }
      >
        {showTopPairs ? (
          <Table
            size="small"
            rowKey={(r) => r.a_kode + r.b_kode}
            pagination={false}
            dataSource={simRows}
            columns={[
              { title: 'Kegiatan A', dataIndex: 'a_kode', width: 70 },
              { title: 'Uraian A', dataIndex: 'a_uraian', ellipsis: true },
              { title: 'Kegiatan B', dataIndex: 'b_kode', width: 70 },
              { title: 'Uraian B', dataIndex: 'b_uraian', ellipsis: true },
              {
                title: 'Skor',
                dataIndex: 'score',
                width: 80,
                align: 'right',
                render: (v: number) => (
                  <Tag color={v >= 0.7 ? 'green' : v >= 0.5 ? 'blue' : 'default'}>
                    {(v * 100).toFixed(0)}%
                  </Tag>
                ),
              },
            ]}
          />
        ) : (
          <div className="empty-hint">Klik "Tampilkan" untuk melihat 15 pasangan kemiripan tertinggi.</div>
        )}
      </Card>
    </div>
  );
}
