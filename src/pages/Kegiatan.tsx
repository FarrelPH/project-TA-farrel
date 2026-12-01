import { Alert, Button, Input, Modal, Table } from 'antd';
import { useCallback, useEffect, useState } from 'react';

// Halaman Kegiatan RKAKL — 17 kegiatan G1/G2 dari sheet RKK_vRKAKL.
// Mendukung: lihat data, ubah uraian/pagu, buat versi revisi (tidak menimpa).

interface Kegiatan {
  id: number;
  kode: string;
  uraian: string;
  pagu: number;
}
interface ProdiData {
  kode: string;
  nama: string;
  versi: number;
  status: string;
  kegiatan: Kegiatan[];
}

function formatRupiah(v: number): string {
  return new Intl.NumberFormat('id-ID').format(v);
}

export default function KegiatanPage() {
  const [data, setData] = useState<ProdiData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revisiOpen, setRevisiOpen] = useState(false);
  const [revisiProdi, setRevisiProdi] = useState('');
  const [revisiCatatan, setRevisiCatatan] = useState('');
  const [editKeg, setEditKeg] = useState<Kegiatan | null>(null);
  const [editUraian, setEditUraian] = useState('');
  const [editPagu, setEditPagu] = useState('');

  const muat = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/kegiatan?tahun=2026');
      const j = await r.json();
      if (j.data) setData(j.data);
    } catch (e) {
      setError('Gagal memuat: ' + String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const buatRevisi = async () => {
    try {
      const r = await fetch('/api/kegiatan/revisi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prodi_kode: revisiProdi, tahun: 2026, catatan_revisi: revisiCatatan }),
      });
      const j = await r.json();
      if (j.error) { setError(j.error); return; }
      setRevisiOpen(false);
      setRevisiCatatan('');
      await muat();
    } catch (e) {
      setError('Gagal membuat revisi: ' + String(e));
    }
  };

  const simpanEdit = async () => {
    if (!editKeg) return;
    const prodiKode = editKeg.kode.split('.')[0];
    try {
      const r = await fetch('/api/kegiatan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prodi_kode: prodiKode,
          kode: editKeg.kode,
          uraian: editUraian,
          pagu: Number(editPagu) || 0,
          tahun: 2026,
        }),
      });
      const j = await r.json();
      if (j.error) { setError(j.error); return; }
      setEditKeg(null);
      await muat();
    } catch (e) {
      setError('Gagal menyimpan: ' + String(e));
    }
  };

  const columns = [
    { title: 'Kode', dataIndex: 'kode', width: 80, render: (v: string) => <b>{v}</b> },
    { title: 'Uraian Kegiatan', dataIndex: 'uraian' },
    {
      title: 'Pagu (Rp)',
      dataIndex: 'pagu',
      width: 140,
      align: 'right' as const,
      render: (v: number) => formatRupiah(v),
    },
    {
      title: '',
      width: 80,
      render: (_: unknown, r: Kegiatan) => (
        <Button size="small" onClick={() => { setEditKeg(r); setEditUraian(r.uraian); setEditPagu(String(r.pagu)); }}>
          Ubah
        </Button>
      ),
    },
  ];

  return (
    <div className="page">
      <h2>Kegiatan RKAKL — Data Sumber Clustering</h2>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message="17 kegiatan dari 2 prodi (sheet RKK_vRKAKL). Data ini yang dikelompokkan oleh AI berdasarkan kemiripan uraian."
      />
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} onClose={() => setError(null)} closable />}

      {data.map((p) => (
        <div className="cluster-card" key={p.kode} style={{ marginBottom: 16 }}>
          <div className="cluster-card-head">
            {p.kode} — {p.nama}
            <span className="cc-count">{p.kegiatan.length} kegiatan</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 400 }}>
              Revisi {p.versi} • {p.status}
            </span>
            <Button
              size="small"
              style={{ marginLeft: 8 }}
              onClick={() => { setRevisiProdi(p.kode); setRevisiOpen(true); }}
            >
              Buat Revisi
            </Button>
          </div>
          <Table
            size="small"
            rowKey="id"
            pagination={false}
            loading={loading}
            dataSource={p.kegiatan}
            columns={columns}
          />
        </div>
      ))}

      {/* Modal Revisi */}
      <Modal
        title={`Buat Revisi Baru — ${revisiProdi}`}
        open={revisiOpen}
        onOk={buatRevisi}
        onCancel={() => setRevisiOpen(false)}
        okText="Buat Revisi"
        cancelText="Batal"
      >
        <p style={{ fontSize: 12, color: '#666' }}>
          Versi baru akan <b>menyalin</b> semua kegiatan dari versi sebelumnya.
          Versi lama tetap tersimpan dan bisa dilihat kembali.
        </p>
        <Input
          placeholder="Catatan revisi (opsional), cth: Revisi setelah rapat senat"
          value={revisiCatatan}
          onChange={(e) => setRevisiCatatan(e.target.value)}
        />
      </Modal>

      {/* Modal Edit Kegiatan */}
      <Modal
        title={`Ubah Kegiatan — ${editKeg?.kode ?? ''}`}
        open={!!editKeg}
        onOk={simpanEdit}
        onCancel={() => setEditKeg(null)}
        okText="Simpan"
        cancelText="Batal"
      >
        <div style={{ marginBottom: 8 }}>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 4 }}>Uraian</label>
          <Input value={editUraian} onChange={(e) => setEditUraian(e.target.value)} />
        </div>
        <div>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 4 }}>Pagu (Rp)</label>
          <Input value={editPagu} onChange={(e) => setEditPagu(e.target.value.replace(/\D/g, ''))} />
        </div>
      </Modal>
    </div>
  );
}
