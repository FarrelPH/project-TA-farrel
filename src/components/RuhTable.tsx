import { Button, Input, Modal, Select, Space, Table, Tag, Tooltip } from 'antd';
import type { InputRef, TableProps } from 'antd';
import {
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  PlusOutlined,
  PrinterOutlined,
  QuestionOutlined,
  ReloadOutlined,
  SaveOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { RabItem } from '../types';
import { collectKeys, findNode, formatRupiah, pathToKey, rollupJumlah, withSummary, nextKind, KIND_LABEL } from '../types';
import { useRkkStore } from '../stores/useRkkStore';
import { exportRuhExcel } from '../lib/exportExcel';

const STATUS_CLASS: Record<string, string> = {
  DRAFT: 'st-DRAFT',
  VALID: 'st-VALID',
  ENTRY: 'st-ENTRY',
  DIAJUKAN: 'st-DIAJUKAN',
  FINAL: 'st-FINAL',
  DITOLAK: 'st-DITOLAK',
  SPISETUJU: 'st-SPISETUJU',
};

// Baris rekap jumlah ikut diberi nomor (".1") karena ada di children.
function buildMeta(nodes: RabItem[], prefix: string, map: Map<string, { no: string; depth: number }>) {
  let i = 0;
  for (const n of nodes) {
    if (n.isSummary) continue;
    i += 1;
    const no = prefix ? `${prefix}.${i}` : `${i}`;
    map.set(n.key, { no, depth: no.split('.').length });
    if (n.children?.length) buildMeta(n.children, no, map);
  }
}

function filterTree(nodes: RabItem[], q: string, status: string | null): RabItem[] {
  const out: RabItem[] = [];
  for (const n of nodes) {
    const selfQ = !q || `${n.kode} ${n.uraian}`.toLowerCase().includes(q);
    const selfS = !status || n.status === status;
    if (selfQ && selfS) {
      out.push(n);
      continue;
    }
    const kids = n.children?.length ? filterTree(n.children, q, status) : [];
    if (kids.length) out.push({ ...n, children: kids });
  }
  return out;
}

function pruneToRo(nodes: RabItem[]): RabItem[] {
  return nodes.map((n) =>
    n.kind === 'ro'
      ? { ...n, children: [] }
      : n.children?.length
        ? { ...n, children: pruneToRo(n.children) }
        : n,
  );
}

function countNodes(nodes: RabItem[]): number {
  return nodes.reduce(
    (a, n) => a + (n.isSummary ? 0 : 1) + (n.children?.length ? countNodes(n.children) : 0),
    0,
  );
}

function countItems(nodes: RabItem[]): number {
  return nodes.reduce(
    (a, n) => a + (n.kind === 'item' && !n.isSummary ? 1 : 0) + (n.children?.length ? countItems(n.children) : 0),
    0,
  );
}

export default function RuhTable() {
  const { rows, tahun, selection, openRekam, openRekamRo, openRekamKomponen, openRab, removeItem, focusKey, setFocus,
    backendOnline, loading, loadError, refresh, resetDemo } = useRkkStore();
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [level, setLevel] = useState<string>('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [expandedKeys, setExpandedKeys] = useState<string[]>(() => collectKeys(rows));
  const searchRef = useRef<InputRef>(null);

  const displayed = useMemo(() => {
    const f = filterTree(rows, q.trim().toLowerCase(), statusFilter);
    return withSummary(rollupJumlah(level === 'ro' ? pruneToRo(f) : f));
  }, [rows, q, statusFilter, level]);

  const meta = useMemo(() => {
    const m = new Map<string, { no: string; depth: number }>();
    buildMeta(displayed, '', m);
    return m;
  }, [displayed]);

  // Record/level baru otomatis terbuka supaya langsung terlihat.
  useEffect(() => {
    setExpandedKeys((prev) => Array.from(new Set([...prev, ...collectKeys(rows)])));
  }, [rows]);

  // Setelah "Rekam RO" tersimpan: baris baru diseleksi & jalur induknya dibuka.
  useEffect(() => {
    if (!focusKey) return;
    setSelectedKey(focusKey);
    setExpandedKeys((prev) => Array.from(new Set([...prev, ...pathToKey(rows, focusKey)])));
    setFocus(null);
  }, [focusKey, rows, setFocus]);

  const recordCount = countNodes(displayed);
  const itemCount = countItems(displayed);
  const selectedNode = selectedKey ? findNode(rows, selectedKey) : null;
  const selectedIsItem = selectedNode?.kind === 'item';

  // "+" per baris: tambah satu level di bawah baris itu.
  // Baris akun menambah item RAB, baris RO membuka Form Rekam Komponen ala SAKTI.
  const onAddSub = (node: RabItem) => {
    setSelectedKey(node.key);
    if (node.kind === 'item') {
      Modal.warning({ title: 'Item RAB sudah level paling dalam. Tambahkah induknya, bukan item ini.' });
      return;
    }
    if (node.kind === 'akun') openRab(null, node.key);
    else if (node.kind === 'ro') openRekamKomponen(node.key);
    else openRekamRo(node.key);
  };

  const onRekamRo = () => {
    if (!selectedNode) {
      Modal.warning({ title: 'Pilih dulu satu baris induk pada tabel.' });
      return;
    }
    onAddSub(selectedNode);
  };

  const resetAll = () => {
    setQ('');
    setStatusFilter(null);
    setLevel('all');
    setSelectedKey(null);
  };

  const onEditSelected = () => {
    if (selectedNode && selectedIsItem) openRab(selectedNode, selectedNode.key);
    else Modal.warning({ title: 'Pilih dulu satu baris item (RAB) pada tabel.' });
  };

  const onDeleteSelected = () => {
    if (selectedNode) {
      Modal.confirm({
        title: selectedIsItem ? 'Hapus item ini?' : 'Hapus baris ini beserta turunannya?',
        content: `${selectedNode.kode || '(tanpa kode)'} — ${selectedNode.uraian}`,
        okText: 'Hapus',
        okType: 'danger',
        onOk: () => {
          removeItem(selectedNode.key);
          setSelectedKey(null);
        },
      });
    } else {
      Modal.warning({ title: 'Pilih dulu satu baris pada tabel.' });
    }
  };

  const columns: TableProps<RabItem>['columns'] = [
    {
      title: 'No.',
      width: 60,
      align: 'center',
      render: (_, r) => (r.isSummary ? '' : <span className="no-col">{meta.get(r.key)?.no ?? ''}</span>),
    },
    {
      title: 'Kode',
      dataIndex: 'kode',
      width: 225,
      render: (v, r) => {
        if (r.isSummary) return '';
        const depth = meta.get(r.key)?.depth ?? 1;
        return (
          <span className="kode-node" style={{ paddingLeft: (depth - 1) * 18 }}>
            {depth > 1 && <span className="tree-guide">└</span>}
            {v ? String(v) : '—'}
          </span>
        );
      },
    },
    {
      title: 'Uraian Program / Kegiatan / KRO',
      dataIndex: 'uraian',
      ellipsis: true,
      render: (v, r) => {
        if (r.isSummary) return <span className="uraian-summary">{String(v)}</span>;
        const depth = meta.get(r.key)?.depth ?? 1;
        const bold = r.kind !== 'item';
        return (
          <span
            className={`uraian-${r.kind}`}
            style={{ paddingLeft: (depth - 1) * 18, fontWeight: bold ? 700 : 400 }}
          >
            {depth > 1 && <span className="tree-guide">└</span>}
            {String(v)}
          </span>
        );
      },
    },
    {
      title: 'Vol',
      dataIndex: 'volumeTotal',
      width: 80,
      align: 'right',
      render: (v) => (v == null ? '' : new Intl.NumberFormat('id-ID').format(v as number)),
    },
    { title: 'Sat', dataIndex: 'satuanTotal', width: 80, align: 'center' },
    {
      title: 'Harga Satuan (Rp)',
      dataIndex: 'hargaSatuan',
      width: 150,
      align: 'right',
      render: (v, r) => (r.isSummary ? '' : formatRupiah(v as number | null)),
    },
    {
      title: 'Jumlah (Rp)',
      dataIndex: 'jumlah',
      width: 160,
      align: 'right',
      render: (v, r) => (
        <b className={r.isSummary ? 'jumlah-summary' : undefined}>
          {r.kind === 'item' || r.isSummary || v ? formatRupiah(v as number | null) : ''}
        </b>
      ),
    },
    {
      title: 'Pagu (Rp)',
      dataIndex: 'paguRkakl',
      width: 140,
      align: 'right',
      render: (v, r) => (r.isSummary ? '' : formatRupiah(v as number | null)),
    },
    {
      title: 'Selisih',
      width: 130,
      align: 'right',
      render: (_, r) => {
        if (r.isSummary || r.paguRkakl == null) return '';
        const s = r.paguRkakl - (r.jumlah ?? 0);
        return <span style={{ color: s < 0 ? '#c00' : '#157a3d', fontWeight: 700 }}>{formatRupiah(s)}</span>;
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      width: 90,
      align: 'center',
      render: (v, r) =>
        r.isSummary || !v ? null : (
          <Tag
            className={STATUS_CLASS[String(v)] ?? 'st-ENTRY'}
            onClick={(e) => {
              e.stopPropagation();
              setStatusFilter(String(v));
            }}
          >
            {String(v)}
          </Tag>
        ),
    },
    {
      title: 'Aksi',
      key: 'aksi',
      width: 96,
      align: 'center',
      render: (_, r) => {
        if (r.isSummary) return null;
        return (
          <Space size={2}>
            {r.kind !== 'item' && (
              <Tooltip title="Tambah sub data di bawah baris ini">
                <Button size="small" icon={<PlusOutlined />} onClick={(e) => { e.stopPropagation(); onAddSub(r); }} />
              </Tooltip>
            )}
            {r.kind === 'item' && (
              <Tooltip title="Ubah">
                <Button
                  size="small"
                  icon={<EditOutlined />}
                  onClick={(e) => {
                    e.stopPropagation();
                    openRab(r, r.key);
                  }}
                />
              </Tooltip>
            )}
            <Tooltip title="Hapus beserta seluruh turunannya">
              <Button
                size="small"
                icon={<DeleteOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  Modal.confirm({
                    title: 'Hapus baris ini?',
                    content: `${r.kode || '(tanpa kode)'} — ${r.uraian} beserta seluruh sub datanya.`,
                    okText: 'Hapus',
                    okType: 'danger',
                    onOk: () => removeItem(r.key),
                  });
                }}
              />
            </Tooltip>
          </Space>
        );
      },
    },
  ];

  return (
    <div className="sakti-table-wrap">
      {!backendOnline && (
        <div style={{ marginBottom: 8, padding: '8px 12px', background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 4, fontSize: 12 }}>
          <b>Mode MOCK (backend mati).</b> Input masih bisa dicoba tapi tidak tersimpan permanen.
          Jalankan backend: <code>npm run server</code> di terminal lain, lalu klik Segarkan.
          {loadError && <> <br />Detail: {loadError}</>}
        </div>
      )}
      {backendOnline && (
        <div style={{ marginBottom: 8, padding: '6px 12px', background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 4, fontSize: 12 }}>
          ● Tersambung ke <b>SQLite lokal (data/rkk.db)</b> — semua Rekam / Tambah / Ubah / Hapus tersimpan permanen.
          {loading && ' • menyinkron…'}
        </div>
      )}
      <div className="sakti-actionbar">
        <Button type="primary" size="small" className="btn-rekam" onClick={openRekam}>
          1. Rekam KRO
        </Button>
        {/* Tombol cascading: mengikuti level baris yang diklik.
            KRO terpilih → [2. Rekam RO], RO terpilih → [2. Rekam Komponen], dst. */}
        {selectedNode && nextKind(selectedNode.kind) && (
          <Tooltip title={`Menambah satu ${KIND_LABEL[nextKind(selectedNode.kind)!]} tepat di bawah baris terpilih`}>
            <Button
              size="small"
              className="btn-rekam-ro"
              icon={<PlusOutlined />}
              onClick={onRekamRo}
            >
              2. Rekam {KIND_LABEL[nextKind(selectedNode.kind)!]}
            </Button>
          </Tooltip>
        )}
        <span className="icon-btns">
          <Tooltip title="Fokus ke pencarian">
            <Button size="small" icon={<SearchOutlined />} onClick={() => searchRef.current?.focus()} />
          </Tooltip>
          <Tooltip title="Tambah item RAB (di bawah akun terpilih / akun pertama)">
            <Button
              size="small"
              icon={<PlusOutlined />}
              onClick={() => (selectedNode?.kind === 'akun' ? openRab(null, selectedNode.key) : openRab(null))}
            />
          </Tooltip>
          <Tooltip title="Ubah baris terpilih">
            <Button size="small" icon={<EditOutlined />} onClick={onEditSelected} />
          </Tooltip>
          <Tooltip title="Hapus baris terpilih">
            <Button size="small" icon={<DeleteOutlined />} onClick={onDeleteSelected} />
          </Tooltip>
          <Tooltip title="Segarkan dari database">
            <Button size="small" icon={<ReloadOutlined />} onClick={() => refresh()} loading={loading} />
          </Tooltip>
          <Tooltip title="Kembalikan ke data contoh awal (untuk demo ke dospem)">
            <Button
              size="small"
              onClick={() =>
                Modal.confirm({
                  title: 'Reset ke data contoh awal?',
                  content: 'Seluruh input percobaan akan dihapus dan dikembalikan seperti semula.',
                  okText: 'Reset',
                  okType: 'danger',
                  onOk: () => resetDemo().catch((e) => Modal.error({ title: 'Reset gagal', content: String(e.message || e) })),
                })
              }
            >
              Reset demo
            </Button>
          </Tooltip>
          <Tooltip title="Simpan (mock)">
            <Button size="small" icon={<SaveOutlined />} onClick={() => Modal.success({ title: backendOnline ? 'Semua perubahan sudah tersimpan otomatis di SQLite.' : 'Tersimpan (mock FE).' })} />
          </Tooltip>
          <Tooltip title="Cetak">
            <Button size="small" icon={<PrinterOutlined />} onClick={() => window.print()} />
          </Tooltip>
          <Tooltip title="Export Excel (format kolom persis dataset RKK)">
            <Button size="small" icon={<DownloadOutlined />} onClick={() => exportRuhExcel(rows)} />
          </Tooltip>
          <Tooltip title="Reset filter">
            <Button size="small" icon={<ReloadOutlined />} onClick={resetAll} />
          </Tooltip>
        </span>
        <span className="spacer" />
        <Input
          ref={searchRef}
          className="search-box"
          size="small"
          prefix={<SearchOutlined />}
          placeholder="Cari kode / uraian..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          allowClear
        />
        <Select
          className="level-select"
          size="small"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'all', label: 'Tampilan: Semua Level' },
            { value: 'ro', label: 'Tampilan: s.d. RO' },
          ]}
        />
      </div>

      <div className="filter-chips">
        <span>Filter Aktif:</span>
        <Tag className="chip-amber">Program: {selection.program?.kode ?? 'Semua'}</Tag>
        {statusFilter && (
          <Tag className="chip-green" closable onClose={() => setStatusFilter(null)}>
            Status: {statusFilter}
          </Tag>
        )}
        <Tag className="chip-blue">TA: {tahun}</Tag>
        {selectedNode && (
          <Tag className="chip-violet" closable onClose={() => setSelectedKey(null)}>
            Induk Rekam RO: {selectedNode.kode || '(item)'} — {selectedNode.uraian}
          </Tag>
        )}
        <Button type="link" size="small" className="link-btn" onClick={resetAll}>
          Hapus Semua Filter
        </Button>
      </div>

      <Table
        size="small"
        rowKey="key"
        columns={columns}
        dataSource={displayed}
        pagination={false}
        scroll={{ y: 'calc(100vh - 360px)' }}
        expandable={{
          expandedRowKeys: expandedKeys,
          onExpandedRowsChange: (keys) => setExpandedKeys(keys.map(String)),
        }}
        bordered
        className="sakti-table"
        rowClassName={(r) => {
          const cls: string[] = [];
          if (r.isSummary) cls.push('row-summary');
          else cls.push(`lvl-${Math.min(meta.get(r.key)?.depth ?? 1, 6)}`);
          if (r.key === selectedKey) cls.push('row-selected');
          return cls.join(' ');
        }}
        onRow={(r) => (r.isSummary ? {} : { onClick: () => setSelectedKey(r.key) })}
      />

      {itemCount === 0 && (
        <div className="empty-hint">— Klik <b>1. Rekam KRO</b> atau <b>2. Rekam RO</b> untuk menambahkan data baru —</div>
      )}

      <div className="ruh-statusbar">
        <span>Jumlah Record: <b>{recordCount}</b></span>
        <span>Terpilih: <b>{selectedKey ? 1 : 0}</b></span>
        <span>Total Halaman: <b>1</b></span>
        <span className="spacer" />
        <span>Baris per halaman:</span>
        <Select size="small" defaultValue="25" options={[{ value: '25', label: '25' }, { value: '50', label: '50' }]} style={{ width: 70 }} />
        <span className="page-btns">
          <Button size="small">«</Button>
          <Button size="small">‹</Button>
          <Button size="small" type="primary">1</Button>
          <Button size="small">›</Button>
          <Button size="small">»</Button>
        </span>
        <span>Halaman 1</span>
      </div>

      <Button
        className="help-fab"
        shape="circle"
        icon={<QuestionOutlined />}
        onClick={() =>
          Modal.info({
            title: 'Bantuan singkat',
            content:
              'Klik baris untuk memilih — tombol [2. Rekam …] di atas tabel mengikuti level baris itu (KRO → Rekam RO, RO → Rekam Komponen, dst). Tombol + di kolom Aksi melakukan hal yang sama. KODE anak otomatis = kode induk + nomor urut 3 digit. Baris jumlah dihitungkan otomatis. Klik badge STATUS untuk memfilter.',
          })
        }
      />
    </div>
  );
}
