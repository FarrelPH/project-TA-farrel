import { Alert, Button, Input, InputNumber, Modal, Select } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { RabItem } from '../types';
import { KIND_LABEL, findNode, nextChildKode, nextKind } from '../types';
import { useRkkStore } from '../stores/useRkkStore';
import LookupField from './LookupField';

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'DRAFT' },
  { value: 'DIAJUKAN', label: 'DIAJUKAN' },
  { value: 'FINAL', label: 'FINAL' },
];

const KEWENANGAN_OPTIONS = [
  { value: 'KP - Kantor Pusat', label: 'KP - Kantor Pusat' },
  { value: 'KD - Kantor Daerah', label: 'KD - Kantor Daerah' },
  { value: 'DK - Dekonsentrasi', label: 'DK - Dekonsentrasi' },
  { value: 'TP - Tugas Pembantuan', label: 'TP - Tugas Pembantuan' },
];

// Default volume/satuan per level, mengikuti dataset Excel RKK_2026_693472_All.
const LEVEL_PRESET: Record<string, { vol: number | null; sat: string }> = {
  program: { vol: null, sat: '' },
  kegiatan: { vol: null, sat: '' },
  kro: { vol: 1, sat: 'Lembaga' },
  ro: { vol: 1, sat: 'Lembaga' },
  komponen: { vol: null, sat: '' },
  subkomponen: { vol: null, sat: '' },
  akun: { vol: null, sat: '' },
};

const URAIAN_CONTOH: Record<string, string> = {
  kegiatan: 'cth: 7732 — Peningkatan Kualitas dan Kapasitas PTN Vokasi',
  kro: 'cth: 7732.DBA — Pendidikan Tinggi',
  ro: 'cth: Layanan Pendidikan (PNBP/BLU)',
  subkomponen: 'cth: Honorarium Kelebihan Jam Mengajar [16.51 - KOTA SURABAYA]',
  akun: 'cth: 521211 — Belanja Bahan',
};

// Form generik "2. Rekam …" — field menyesuaikan level anak, meniru kolom Excel:
// RO & Sub Komponen: Lokasi + Kewenangan • Akun: KodeIB (tanpa volume) • semua: Pagu opsional.
export default function RekamRoModal() {
  const { rows, rekamRoOpen, closeRekamRo, rekamRoParentKey, addChild, lokasi, openLookup } = useRkkStore();
  const [uraian, setUraian] = useState('');
  const [vol, setVol] = useState<number | null>(null);
  const [sat, setSat] = useState('');
  const [status, setStatus] = useState<string>('DRAFT');
  const [kewenangan, setKewenangan] = useState('KD - Kantor Daerah');
  const [kodeIb, setKodeIb] = useState('A00');
  const [pagu, setPagu] = useState<number | null>(null);
  const [error, setError] = useState('');

  const parent = useMemo(
    () => (rekamRoParentKey ? findNode(rows, rekamRoParentKey) : null),
    [rows, rekamRoParentKey],
  );
  const childKind = parent ? nextKind(parent.kind) : null;
  const needLokasi = childKind === 'ro' || childKind === 'subkomponen';
  const isAkun = childKind === 'akun';

  // Pratinjau KODE: persis yang akan tersimpan saat Ok ditekan.
  const previewKode = useMemo(() => {
    if (!parent) return '';
    return nextChildKode(
      parent.kode,
      (parent.children ?? []).map((c: RabItem) => c.kode),
    );
  }, [parent]);

  useEffect(() => {
    if (!rekamRoOpen) return;
    const preset = (childKind && LEVEL_PRESET[childKind]) || { vol: 1, sat: 'Lembaga' };
    setUraian('');
    setVol(preset.vol);
    setSat(preset.sat);
    setStatus('DRAFT');
    setKewenangan('KD - Kantor Daerah');
    setKodeIb('A00');
    setPagu(null);
    setError('');
  }, [rekamRoOpen, rekamRoParentKey, childKind]);

  const onOk = () => {
    if (uraian.trim().length < 4) {
      setError('Uraian minimal 4 karakter.');
      return;
    }
    if (!parent) return;
    addChild(parent.key, {
      uraian: uraian.trim(),
      volumeTotal: isAkun ? null : vol,
      satuanTotal: isAkun ? '' : sat.trim(),
      status: status as RabItem['status'],
      lokasi: needLokasi ? lokasi : undefined,
      kewenangan: needLokasi ? kewenangan : undefined,
      kodeIb: isAkun ? kodeIb.trim() : undefined,
      paguRkakl: pagu,
    });
  };

  return (
    <Modal
      open={rekamRoOpen}
      title={childKind ? `2. Rekam ${KIND_LABEL[childKind]} — Tambah Sub Data di Bawah Baris Terpilih` : '2. Rekam'}
      onCancel={closeRekamRo}
      onOk={onOk}
      okText="Simpan"
      width={620}
      className="sakti-modal"
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={
          parent
            ? `Induk: ${parent.kode} — ${parent.uraian}  ›  anak baru bertingkat ${childKind ? KIND_LABEL[childKind] : '-'}`
            : 'Baris induk tidak ditemukan.'
        }
        description="Record baru disimpan tepat di bawah baris induk. Baris itu otomatis terseleksi & terbuka, jadi bisa langsung ditambahkan turunannya lagi (sub → sub sub → dst)."
      />

      <div className="rekam-grid">
        <div className="rrow">
          <label>Kode Induk</label>
          <Input value={parent?.kode ?? ''} readOnly style={{ width: 180 }} />
          <Input value={parent?.uraian ?? ''} readOnly style={{ width: 260 }} />
        </div>
        <div className="rrow">
          <label>Tingkat Baru</label>
          <Input value={childKind ? KIND_LABEL[childKind] : ''} readOnly style={{ width: 180 }} />
          <span style={{ fontSize: 11, color: '#5a6b8c' }}>otomatis mengikuti urutan hierarki RKK</span>
        </div>
        <div className="rrow">
          <label>Kode Otomatis</label>
          <Input value={previewKode} readOnly className="kode-node" style={{ width: 180 }} />
          <span style={{ fontSize: 11, color: '#5a6b8c' }}>
            {parent?.kode ? `${parent.kode} + nomor urut 3 digit` : 'nomor urut 3 digit'}
          </span>
        </div>

        <div className="rrow">
          <label>Uraian*</label>
          <Input
            value={uraian}
            onChange={(e) => {
              setUraian(e.target.value);
              if (error) setError('');
            }}
            placeholder={URAIAN_CONTOH[childKind ?? ''] ?? 'Tulis uraian…'}
            style={{ width: 440 }}
          />
        </div>
        {error && (
          <div className="rrow hint" style={{ color: '#c00' }}>
            {error}
          </div>
        )}

        {!isAkun && (
          <div className="rrow">
            <label>Volume</label>
            <InputNumber value={vol ?? undefined} onChange={setVol} min={0} style={{ width: 120 }} />
            <Input value={sat} onChange={(e) => setSat(e.target.value)} placeholder="Satuan (Lembaga/…)" style={{ width: 160 }} />
          </div>
        )}

        {isAkun && (
          <div className="rrow">
            <label>KodeIB</label>
            <Input value={kodeIb} onChange={(e) => setKodeIb(e.target.value)} placeholder="A00 / F00 (kolom SD di Excel)" style={{ width: 200 }} />
            <span style={{ fontSize: 11, color: '#5a6b8c' }}>akun tidak punya volume — jumlah dijumlah dari item</span>
          </div>
        )}

        {needLokasi && (
          <>
            <div className="rrow">
              <label>Lokasi</label>
              <LookupField value={lokasi} lookupLabel="Lokasi" width={320} onLookup={() => openLookup('lokasi', 'Pilih Lokasi')} />
            </div>
            <div className="rrow">
              <label>Kewenangan</label>
              <Select value={kewenangan} onChange={setKewenangan} options={KEWENANGAN_OPTIONS} style={{ width: 240 }} />
            </div>
          </>
        )}

        <div className="rrow">
          <label>Pagu (Rp)</label>
          <InputNumber
            value={pagu ?? undefined}
            onChange={setPagu}
            min={0}
            style={{ width: 200 }}
            placeholder="opsional — batas atas (kolom RKAKL)"
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
          />
        </div>

        <div className="rrow">
          <label>Status</label>
          <Select value={status} onChange={setStatus} options={STATUS_OPTIONS} style={{ width: 160 }} />
        </div>

        <div className="rrow hint">
          Jumlah (Rp) masih 0 — diisi otomatis begitu ada item RAB di bawah node ini.
        </div>

        <div className="rrow" style={{ justifyContent: 'flex-end' }}>
          <Button onClick={closeRekamRo}>Batal</Button>
          <Button type="primary" onClick={onOk}>Simpan</Button>
        </div>
      </div>
    </Modal>
  );
}
