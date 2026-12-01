import { Alert, Button, Input, Modal, Select } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { findNode, formatRupiah, rollupJumlah, sumJumlah } from '../types';
import { useRkkStore } from '../stores/useRkkStore';
import LookupField from './LookupField';

const JENIS_BIAYA = [
  { value: 'OPERASIONAL', label: 'OPERASIONAL' },
  { value: 'NON OPERASIONAL', label: 'NON OPERASIONAL' },
];

const SIFAT_BIAYA = [
  { value: 'UTAMA', label: 'UTAMA' },
  { value: 'PENDUKUNG', label: 'PENDUKUNG' },
];

// "Form Rekam Komponen" ala SAKTI (Gambar 1): Komponen [...], Uraian komponen,
// Jenis Biaya, Sifat Biaya, Hitung Gaji, Ok / Batal.
export default function RekamKomponenModal() {
  const {
    rows, selection, openLookup,
    rekamKomponenOpen, closeRekamKomponen, rekamKomponenParentKey, saveKomponen,
  } = useRkkStore();
  const [uraian, setUraian] = useState('');
  const [jenis, setJenis] = useState('OPERASIONAL');
  const [sifat, setSifat] = useState('UTAMA');
  const [saving, setSaving] = useState(false);

  const parent = useMemo(
    () => (rekamKomponenParentKey ? findNode(rows, rekamKomponenParentKey) : null),
    [rows, rekamKomponenParentKey],
  );

  useEffect(() => {
    if (!rekamKomponenOpen) return;
    setUraian(selection.komponen?.deskripsi ?? '');
    setJenis('OPERASIONAL');
    setSifat('UTAMA');
    setSaving(false);
  }, [rekamKomponenOpen, selection.komponen]);

  const onOk = async () => {
    if (!rekamKomponenParentKey) return;
    if (!selection.komponen) {
      Modal.warning({ title: 'Pilih dulu Komponen via tombol [...].' });
      return;
    }
    setSaving(true);
    try {
      await saveKomponen(rekamKomponenParentKey, {
        kode: selection.komponen.kode,
        uraian: uraian.trim() || selection.komponen.deskripsi,
        jenisBiaya: jenis,
        sifatBiaya: sifat,
      });
    } catch (e) {
      Modal.warning({ title: 'Belum bisa disimpan', content: String((e as Error).message || e) });
      setSaving(false);
    }
  };

  // "Hitung Gaji": tampilkan total yang sudah terhimpun di bawah RO induk
  // (komponen 001 Gaji dan Tunjangan dihitung dari item di bawahnya).
  const onHitungGaji = () => {
    if (!parent) return;
    const rolled = rollupJumlah(rows);
    const node = findNode(rolled, parent.key);
    const total = sumJumlah(node?.children ?? []);
    Modal.info({
      title: 'Hitung Gaji',
      content: `Total terhimpun di bawah ${parent.kode || '(RO)'} — ${parent.uraian}: Rp ${formatRupiah(total)}. Nilai komponen mengikuti rollup otomatis dari item RAB.`,
    });
  };

  return (
    <Modal
      open={rekamKomponenOpen}
      title="Form Rekam Komponen"
      onCancel={closeRekamKomponen}
      footer={[
        <Button key="ok" type="primary" loading={saving} onClick={onOk}>Ok</Button>,
        <Button key="batal" onClick={closeRekamKomponen}>Batal</Button>,
      ]}
      width={560}
      className="sakti-modal"
    >
      {parent && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 12 }}
          message={`Induk: ${parent.kode} — ${parent.uraian}`}
          description="Komponen baru disimpan tepat di bawah RO ini."
        />
      )}
      <div className="rekam-grid">
        <div className="rrow"><label>Komponen</label>
          <LookupField
            value={[selection.komponen?.kode, selection.komponen?.deskripsi].filter(Boolean).join(' — ')}
            lookupLabel="Komponen"
            width={300}
            onLookup={() => openLookup('komponen', 'Form Pencarian Komponen')}
          />
        </div>
        <div className="rrow"><label>Uraian komponen</label>
          <Input
            value={uraian}
            onChange={(e) => setUraian(e.target.value)}
            placeholder="otomatis dari lookup, bisa diubah"
            style={{ width: 340 }}
          />
        </div>
        <div className="rrow"><label>Jenis Biaya</label>
          <Select value={jenis} onChange={setJenis} options={JENIS_BIAYA} style={{ width: 200 }} />
        </div>
        <div className="rrow"><label>Sifat Biaya</label>
          <Select value={sifat} onChange={setSifat} options={SIFAT_BIAYA} style={{ width: 200 }} />
        </div>
        <div className="rrow"><label />
          <Button onClick={onHitungGaji}>Hitung Gaji</Button>
        </div>
        <div className="rrow hint">
          Sifat PENDUKUNG masuk ke baris “Jumlah Komponen Pendukung”, sisanya ke “Jumlah Komponen Utama”.
        </div>
      </div>
    </Modal>
  );
}
