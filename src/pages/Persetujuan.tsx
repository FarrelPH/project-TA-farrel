import { Alert, Button, Card, Input, Modal, Select, Space, Table, Tag } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useRkkStore } from '../stores/useRkkStore';
import { formatRupiah, type RabItem } from '../types';

// Halaman koreksi dospem: review per item/node, ganti status sesuai alur,
// wajibkan catatan saat menolak / mengembalikan — semua tercatat di audit_log SQLite.
const NEXT: Record<string, string[]> = {
  DRAFT: ['DIAJUKAN', 'DITOLAK'],
  DIAJUKAN: ['SPISETUJU', 'FINAL', 'DITOLAK', 'DRAFT'],
  SPISETUJU: ['FINAL', 'DITOLAK', 'DRAFT'],
  DITOLAK: ['DRAFT'],
  FINAL: ['DRAFT'],
};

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

export default function Persetujuan() {
  const { rows, backendOnline, audit, loadAudit, setNodeStatus, refresh } = useRkkStore();
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [kindFilter, setKindFilter] = useState<string>('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [targetStatus, setTargetStatus] = useState<string>('DIAJUKAN');
  const [catatan, setCatatan] = useState('');
  const [busy, setBusy] = useState(false);

  const live = flatOf(rows);
  const items = useMemo(
    () =>
      live.filter(
        (f) =>
          (!statusFilter || f.status === statusFilter) &&
          (!kindFilter || f.kind === kindFilter),
      ),
    [live, statusFilter, kindFilter],
  );

  const selected = selectedKey ? live.find((f) => f.key === selectedKey) ?? null : null;
  const allowed = selected?.status ? NEXT[selected.status] ?? [] : [];

  useEffect(() => {
    loadAudit(selectedKey ?? undefined).catch(() => undefined);
  }, [selectedKey, loadAudit]);

  useEffect(() => {
    if (selected?.status) {
      const nx = NEXT[selected.status] ?? [];
      if (nx.length && !nx.includes(targetStatus)) setTargetStatus(nx[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);

  const submit = async () => {
    if (!selected) return Modal.warning({ title: 'Pilih dulu satu baris.' });
    if ((targetStatus === 'DITOLAK' || targetStatus === 'DRAFT') && !catatan.trim())
      return Modal.warning({ title: 'Catatan koreksi wajib diisi saat menolak / mengembalikan ke DRAFT.' });
    setBusy(true);
    try {
      await setNodeStatus(selected.key, targetStatus as RabItem['status'], catatan.trim());
      setCatatan('');
      Modal.success({ title: `Status ${selected.kode || '(item)'} diubah ke ${targetStatus}.` });
    } catch (e) {
      Modal.error({ title: 'Gagal mengubah status', content: String((e as Error).message || e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <h2>Persetujuan & Koreksi (SPI → Keuangan → Wakil Direktur)</h2>
      {!backendOnline ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 12 }}
          message="Backend mati — keputusan hanya di memori. Jalankan npm run server supaya koreksi tersimpan + tercatat di audit log."
        />
      ) : (
        <Alert
          type="success"
          showIcon
          style={{ marginBottom: 12 }}
          message="Tersambung ke SQLite lokal — setiap koreksi (status + catatan) tersimpan permanen dan tercatat di riwayat."
        />
      )}

      <Card
        title={`Antrian review — ${items.length} baris`}
        extra={
          <Space>
            <Select
              size="small"
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 150 }}
              options={[
                { value: '', label: 'Semua status' },
                { value: 'DRAFT', label: 'DRAFT' },
                { value: 'DIAJUKAN', label: 'DIAJUKAN' },
                { value: 'SPISETUJU', label: 'SPISETUJU' },
                { value: 'FINAL', label: 'FINAL' },
                { value: 'DITOLAK', label: 'DITOLAK' },
              ]}
            />
            <Select
              size="small"
              value={kindFilter}
              onChange={setKindFilter}
              style={{ width: 150 }}
              options={[
                { value: '', label: 'Semua tingkat' },
                { value: 'kro', label: 'KRO' },
                { value: 'ro', label: 'RO' },
                { value: 'komponen', label: 'Komponen' },
                { value: 'subkomponen', label: 'Sub Komponen' },
                { value: 'akun', label: 'Akun' },
                { value: 'item', label: 'Item RAB' },
              ]}
            />
            <Button size="small" onClick={() => refresh().catch(() => undefined)}>Segarkan</Button>
          </Space>
        }
      >
        <Table
          size="small"
          rowKey="key"
          pagination={{ pageSize: 10 }}
          dataSource={items}
          rowClassName={(r) => (r.key === selectedKey ? 'row-selected' : '')}
          onRow={(r) => ({ onClick: () => setSelectedKey(r.key) })}
          columns={[
            { title: 'Kode', dataIndex: 'kode', width: 130, render: (v: string) => v || '—' },
            { title: 'Uraian', dataIndex: 'uraian', ellipsis: true },
            { title: 'Tingkat', dataIndex: 'kind', width: 110 },
            {
              title: 'Jumlah', dataIndex: 'jumlah', width: 150, align: 'right',
              render: (v: number) => formatRupiah(v),
            },
            {
              title: 'Status', dataIndex: 'status', width: 110,
              render: (v: string) => <Tag>{v || '-'}</Tag>,
            },
            {
              title: 'Catatan koreksi', dataIndex: 'catatan', width: 200, ellipsis: true,
              render: (v: string) => v || <span style={{ color: '#999' }}>—</span>,
            },
          ]}
        />
      </Card>

      <Card title="Koreksi baris terpilih" style={{ marginTop: 12 }}>
        {!selected ? (
          <span style={{ color: '#666' }}>Klik salah satu baris di tabel atas untuk memberi koreksi.</span>
        ) : (
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <div>
              <b>{selected.kode || '(tanpa kode)'}</b> — {selected.uraian}
              <br />
              <span style={{ fontSize: 12, color: '#666' }}>
                Status sekarang: <Tag>{selected.status}</Tag>
                {selected.catatan && <> • Catatan terakhir: <i>{selected.catatan}</i></>}
              </span>
            </div>
            <Space wrap>
              <span>Ubah ke:</span>
              <Select
                value={targetStatus}
                onChange={setTargetStatus}
                style={{ width: 160 }}
                options={allowed.map((s) => ({ value: s, label: s }))}
              />
              <span style={{ fontSize: 11, color: '#888' }}>
                Alur yang diizinkan dari {selected.status}: {allowed.join(', ') || '-'}
              </span>
            </Space>
            <Input.TextArea
              rows={3}
              placeholder="Tulis catatan koreksi di sini — misal: volume tidak wajar, harga melebihi SBM, uraian kurang jelas… (wajib saat Tolak / kembalikan ke DRAFT)"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
            />
            <Space>
              <Button type="primary" loading={busy} onClick={submit} disabled={!backendOnline}>
                Simpan koreksi
              </Button>
              <Button onClick={() => { setSelectedKey(null); setCatatan(''); }}>Batal</Button>
            </Space>
          </Space>
        )}
      </Card>

      <Card title="Riwayat koreksi (audit log)" style={{ marginTop: 12 }}>
        <Table
          size="small"
          rowKey="id"
          pagination={{ pageSize: 8 }}
          dataSource={audit}
          columns={[
            { title: 'Waktu', dataIndex: 'created_at', width: 160 },
            { title: 'Node', dataIndex: 'node_key', width: 160 },
            { title: 'Aksi', dataIndex: 'aksi', width: 100 },
            { title: 'Dari', dataIndex: 'dari_status', width: 100, render: (v: string) => v || '—' },
            { title: 'Ke', dataIndex: 'ke_status', width: 100, render: (v: string) => v || '—' },
            { title: 'Catatan', dataIndex: 'catatan', ellipsis: true },
          ]}
        />
      </Card>
    </div>
  );
}
