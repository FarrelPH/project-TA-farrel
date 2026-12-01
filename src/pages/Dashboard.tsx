import { Alert, Table, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { useRkkStore } from '../stores/useRkkStore';
import { formatRupiah, type RabItem } from '../types';

function flatOf(rows: RabItem[]): RabItem[] {
  const out: RabItem[] = [];
  const walk = (ns: RabItem[]) => {
    for (const n of ns) {
      if (!n.isSummary) out.push(n);
      if (n.children) walk(n.children);
    }
  };
  walk(rows);
  return out;
}

// Dashboard Pimpinan — ringkasan padat ala aplikasi kantor, bukan kartu warna-warni.
export default function Dashboard() {
  const { rows, backendOnline } = useRkkStore();
  const [clusterCount, setClusterCount] = useState<number | null>(null);

  const flat = flatOf(rows);
  const items = flat.filter((f) => f.kind === 'item');
  const total = items.reduce((a, b) => a + (b.jumlah ?? 0), 0);
  const draft = flat.filter((i) => i.status === 'DRAFT').length;
  const diajukan = flat.filter((i) => i.status === 'DIAJUKAN').length;
  const final = flat.filter((i) => i.status === 'FINAL').length;

  useEffect(() => {
    fetch('/api/clustering/hasil?tahun=2026')
      .then((r) => r.json())
      .then((j) => { if (j.data) setClusterCount(j.data.jumlah_cluster); })
      .catch(() => {});
  }, []);

  return (
    <div className="page">
      <h2>Dashboard Pimpinan — e-RKK PENS</h2>
      <Alert
        type={backendOnline ? 'success' : 'info'}
        showIcon
        style={{ marginBottom: 12 }}
        message={
          backendOnline
            ? `Data live dari PostgreSQL — ${items.length} item belanja • Rp ${formatRupiah(total)}`
            : 'Backend mati. Jalankan: php artisan serve --port=3001 (folder backend) + docker start rkk-pg'
        }
      />

      {/* Strip ringkas — satu baris, tanpa kartu warna-warni */}
      <div className="cluster-summary">
        <div className="cs-item">
          <span className="cs-label">Total Item Belanja</span>
          <span className="cs-value">{items.length}</span>
        </div>
        <div className="cs-item">
          <span className="cs-label">Total Anggaran</span>
          <span className="cs-value" style={{ fontSize: 15 }}>Rp {formatRupiah(total)}</span>
        </div>
        <div className="cs-item">
          <span className="cs-label">Status</span>
          <span className="cs-value" style={{ fontSize: 14 }}>
            {draft} DRAFT / {diajukan} DIAJUKAN / {final} FINAL
          </span>
        </div>
        <div className="cs-item">
          <span className="cs-label">Klaster Kegiatan</span>
          <span className="cs-value">{clusterCount ?? '—'}</span>
        </div>
      </div>

      <h3>Daftar Item Belanja</h3>
      <Table
        size="small"
        rowKey="key"
        pagination={false}
        dataSource={items.slice(0, 10)}
        columns={[
          { title: 'Uraian', dataIndex: 'uraian', ellipsis: true },
          { title: 'Vol', dataIndex: 'volumeTotal', width: 90, align: 'right' },
          { title: 'Jumlah', dataIndex: 'jumlah', width: 160, align: 'right', render: (v: number) => formatRupiah(v) },
          { title: 'Status', dataIndex: 'status', width: 110, render: (v: string) => <Tag>{v}</Tag> },
        ]}
      />
    </div>
  );
}
