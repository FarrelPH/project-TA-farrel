import { Button, Checkbox, Input, InputNumber, Modal } from 'antd';
import { useEffect, useState } from 'react';
import { useRkkStore } from '../stores/useRkkStore';
import LookupField from './LookupField';

// Form "1. Rekam KRO" (Gambar 1 & 2): Program, Kegiatan, Fungsi, Sub Fungsi,
// KRO (lookup "Pilih KRO"), KodeIB, Lokasi, Kewenangan, Volume + 2 checkbox.
export default function RekamModal() {
  const { rekamOpen, closeRekam, selection, lokasi, openLookup, rekamHierarchy } = useRkkStore();
  const [manualSub, setManualSub] = useState(false);
  const [otomatis, setOtomatis] = useState(true);
  const [fungsi, setFungsi] = useState('09 - Pendidikan');
  const [subFungsi, setSubFungsi] = useState('03 - Pendidikan Tinggi');
  const [kodeIb, setKodeIb] = useState('A00');
  const [kewenangan, setKewenangan] = useState('KD - Kantor Daerah');
  const [volume, setVolume] = useState<number | null>(2);
  const [satuan, setSatuan] = useState('Lembaga');
  const [pagu, setPagu] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (rekamOpen) setSaving(false);
  }, [rekamOpen]);

  const onOk = async () => {
    setSaving(true);
    try {
      await rekamHierarchy({
        fungsi: fungsi.trim(),
        subFungsi: subFungsi.trim(),
        kewenangan: kewenangan.trim(),
        volume,
        satuan: satuan.trim(),
        kodeIb: kodeIb.trim(),
        manualSub,
        autoValue: otomatis,
        paguRkakl: pagu,
      });
    } catch (e) {
      Modal.warning({ title: 'Belum bisa disimpan', content: String((e as Error).message || e) });
      setSaving(false);
    }
  };

  return (
    <Modal
      open={rekamOpen}
      title="1. Rekam KRO"
      onCancel={closeRekam}
      footer={[
        <Button key="batal" onClick={closeRekam}>Batal</Button>,
        <Button key="ok" type="primary" loading={saving} onClick={onOk}>
          Ok
        </Button>,
      ]}
      width={640}
      className="sakti-modal"
    >
      <div className="rekam-grid">
        <div className="rrow"><label>Program</label>
          <LookupField
            value={[selection.program?.kode, selection.program?.deskripsi].filter(Boolean).join(' — ')}
            lookupLabel="Program"
            width={320}
            onLookup={() => openLookup('program', 'Pilih Program')}
          />
        </div>
        <div className="rrow"><label>Kegiatan</label>
          <LookupField
            value={[selection.kegiatan?.kode, selection.kegiatan?.deskripsi].filter(Boolean).join(' — ')}
            lookupLabel="Kegiatan"
            width={320}
            onLookup={() => openLookup('kegiatan', 'Pilih Kegiatan')}
          />
        </div>
        <div className="rrow"><label>Fungsi</label>
          <Input value={fungsi} onChange={(e) => setFungsi(e.target.value)} placeholder="cth: 09 - Pendidikan" style={{ width: 320 }} />
        </div>
        <div className="rrow"><label>Sub Fungsi</label>
          <Input value={subFungsi} onChange={(e) => setSubFungsi(e.target.value)} placeholder="cth: 03 - Pendidikan Tinggi" style={{ width: 320 }} />
        </div>
        <div className="rrow"><label>KRO</label>
          <LookupField
            value={[selection.kro?.kode, selection.kro?.deskripsi].filter(Boolean).join(' — ')}
            lookupLabel="KRO"
            width={320}
            onLookup={() => openLookup('kro', 'Pilih KRO')}
          />
        </div>
        <div className="rrow"><label>KodeIB</label>
          <Input value={kodeIb} onChange={(e) => setKodeIb(e.target.value)} placeholder="cth: A00" style={{ width: 120 }} />
        </div>
        <div className="rrow"><label>Lokasi</label>
          <LookupField value={lokasi} lookupLabel="Lokasi" width={320} onLookup={() => openLookup('lokasi', 'Pilih Lokasi')} />
        </div>
        <div className="rrow"><label>Kewenangan</label>
          <Input value={kewenangan} onChange={(e) => setKewenangan(e.target.value)} placeholder="cth: KD - Kantor Daerah" style={{ width: 320 }} />
        </div>
        <div className="rrow"><label>Volume*</label>
          <InputNumber value={volume ?? undefined} onChange={setVolume} min={0} style={{ width: 140 }} placeholder="cth: 2" />
          <Input value={satuan} onChange={(e) => setSatuan(e.target.value)} placeholder="Satuan (Lembaga/…)" style={{ width: 168 }} />
        </div>
        <div className="rrow"><label>Pagu (Rp)</label>
          <InputNumber
            value={pagu ?? undefined}
            onChange={setPagu}
            min={0}
            style={{ width: 200 }}
            placeholder="opsional — batas atas (kolom RKAKL)"
            formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
          />
        </div>
        <div className="rrow"><label />
          <Checkbox checked={manualSub} onChange={(e) => setManualSub(e.target.checked)}>
            diisi manual di sub-output atau
          </Checkbox>
        </div>
        <div className="rrow"><label />
          <Checkbox checked={otomatis} onChange={(e) => setOtomatis(e.target.checked)}>
            hitung otomatis value dari item
          </Checkbox>
        </div>
        <div className="rrow hint">
          Ok menyimpan KRO ke database dan menyeleksinya — tombol [2. Rekam RO] akan muncul di tabel.
          Pilihan [...] kurang? Di jendela lookup ada kolom “Ketik sendiri” di bagian bawah.
        </div>
      </div>
    </Modal>
  );
}
