import { Alert, Button, Card, Table } from 'antd';
import { useRkkStore } from '../stores/useRkkStore';
import { exportRuhExcel } from '../lib/exportExcel';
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

// Gambar 3.13b proposal: Rekapitulasi per unit kerja / node + ekspor.
export default function Rekapitulasi() {
  const { rows, backendOnline } = useRkkStore();
  const flat = flatOf(rows);
  const items = flat.filter((f) => f.kind === 'item');
  const total = items.reduce((a, b) => a + (b.jumlah ?? 0), 0);
  const byAkun = new Map<string, { uraian: string; total: number; count: number }>();
  for (const it of flat.filter((f) => f.kind === 'akun')) {
    const kids = (it.children ?? []).filter((c) => c.kind === 'item' && !c.isSummary);
    const t = kids.reduce((a, b) => a + (b.jumlah ?? 0), 0);
    byAkun.set(it.key, { uraian: `${it.kode} — ${it.uraian}`, total: t || it.jumlah || 0, count: kids.length });
  }

  return (
    <div className="page">
      <h2>Rekapitulasi Usulan (Final)</h2>
      <Alert
        type="success"
        showIcon
        style={{ marginBottom: 12 }}
        message={`Total ${items.length} item ${backendOnline ? '(live SQLite)' : '(contoh)'} • Rp ${formatRupiah(total)}`}
      />
      <Card
        title="Rekap per Akun Belanja"
        extra={
          <>
            <Button size="small" style={{ marginRight: 8 }} onClick={() => exportRuhExcel(rows, 'Rekapitulasi_RKK_2026.xlsx')}>Export Excel</Button>
            <Button size="small" onClick={() => window.print()}>Cetak / PDF</Button>
          </>
        }
      >
        <Table
          size="small"
          rowKey="kode"
          pagination={false}
          dataSource={[...byAkun.entries()].map(([kode, v]) => ({ kode, ...v }))}
          columns={[
            { title: 'Kode Akun', dataIndex: 'kode', width: 140 },
            { title: 'Uraian', dataIndex: 'uraian' },
            { title: 'Jml Item', dataIndex: 'count', width: 90, align: 'right' },
            { title: 'Total (Rp)', dataIndex: 'total', width: 180, align: 'right', render: (v: number) => formatRupiah(v) },
          ]}
        />
      </Card>
    </div>
  );
}
