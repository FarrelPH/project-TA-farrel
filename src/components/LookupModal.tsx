import { useMemo, useState } from 'react';
import { Button, Input, Modal, Table } from 'antd';
import type { LookupRow } from '../types';

export default function LookupModal({
  open,
  title,
  rows,
  onPick,
  onClose,
}: {
  open: boolean;
  title: string;
  rows: LookupRow[];
  onPick: (r: LookupRow) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<LookupRow | null>(null);
  const [kodeBaru, setKodeBaru] = useState('');
  const [deskripsiBaru, setDeskripsiBaru] = useState('');
  const pageSize = 8;

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => `${r.kode} ${r.deskripsi}`.toLowerCase().includes(s));
  }, [q, rows]);

  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Modal open={open} title={title} onCancel={onClose} footer={null} width={640} className="sakti-modal">
      <div className="lookup-search">
        <Input
          placeholder="Ketik kode / uraian…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <Button type="primary" size="small">Cari</Button>
      </div>
      <Table
        size="small"
        rowKey="kode"
        pagination={false}
        dataSource={pageRows}
        rowClassName={(r) => (selected?.kode === r.kode ? 'row-selected' : '')}
        onRow={(r) => ({ onClick: () => setSelected(r), onDoubleClick: () => onPick(r) })}
        columns={[
          { title: 'Kode', dataIndex: 'kode', width: 200 },
          { title: 'Deskripsi', dataIndex: 'deskripsi' },
        ]}
      />
      <div className="lookup-pager">
        <Button size="small" disabled={page <= 1} onClick={() => setPage(page - 1)}>«</Button>
        {[1, 2, 3].map((p) => (
          <Button key={p} size="small" type={p === page ? 'primary' : 'default'} onClick={() => setPage(p)}>
            {p}
          </Button>
        ))}
        <Button size="small" onClick={() => setPage(page + 1)}>»</Button>
        <span className="lookup-count">{filtered.length} data</span>
      </div>
      <Button
        type="primary"
        className="lookup-ok"
        disabled={!selected}
        onClick={() => selected && onPick(selected)}
      >
        Ok
      </Button>
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px dashed #ccc' }}>
        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
          Tidak ada yang cocok? Ketik sendiri:
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Input
            placeholder="Kode (cth: 7734)"
            value={kodeBaru}
            onChange={(e) => setKodeBaru(e.target.value)}
            style={{ width: 160 }}
          />
          <Input
            placeholder="Deskripsi / uraian…"
            value={deskripsiBaru}
            onChange={(e) => setDeskripsiBaru(e.target.value)}
            style={{ flex: 1 }}
          />
          <Button
            disabled={!kodeBaru.trim()}
            onClick={() => {
              onPick({ kode: kodeBaru.trim(), deskripsi: deskripsiBaru.trim() || kodeBaru.trim() });
              setKodeBaru('');
              setDeskripsiBaru('');
            }}
          >
            Pakai isian ini
          </Button>
        </div>
      </div>
    </Modal>
  );
}
