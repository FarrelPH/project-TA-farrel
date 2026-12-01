import { Alert, Button, Input, InputNumber, Modal } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { calcJumlah, calcVolumeTotal, findNode, findFirstKind, formatRupiah } from '../types';
import { useRkkStore } from '../stores/useRkkStore';

const schema = z.object({
  uraian: z.string().min(4, 'Uraian minimal 4 karakter'),
  vol1: z.number().positive('Vol1 > 0').nullable().optional(),
  sat1: z.string().optional(),
  vol2: z.number().positive().nullable().optional(),
  sat2: z.string().optional(),
  vol3: z.number().positive().nullable().optional(),
  sat3: z.string().optional(),
  satuanTotal: z.string().min(1, 'Satuan total wajib (OB/OK/OH/…)'),
  hargaSatuan: z.number().positive('Harga > 0'),
});

type FormVal = z.infer<typeof schema>;

export default function RabModal() {
  const { rabOpen, closeRab, editingItem, addItem, updateItem, selection, rows, rabParentKey } = useRkkStore();
  const {
    control,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormVal>({
    resolver: zodResolver(schema),
    defaultValues: {
      uraian: '',
      vol1: 1,
      sat1: 'org',
      vol2: null,
      sat2: 'bln',
      vol3: null,
      sat3: 'keg',
      satuanTotal: 'OK',
      hargaSatuan: 49000,
    },
  });

  useEffect(() => {
    if (rabOpen) {
      if (editingItem) {
        // Pisahkan "(000028)" ala Excel ke field No. SBM tersendiri.
        const m = String(editingItem.uraian).match(/\s*\((\d{4,6})\)\s*$/);
        setSbmNo(m ? m[1] : '');
        reset({
          uraian: m ? editingItem.uraian.slice(0, m.index).trimEnd() : editingItem.uraian,
          vol1: editingItem.vol1 ?? null,
          sat1: editingItem.sat1 ?? '',
          vol2: editingItem.vol2 ?? null,
          sat2: editingItem.sat2 ?? '',
          vol3: editingItem.vol3 ?? null,
          sat3: editingItem.sat3 ?? '',
          satuanTotal: editingItem.satuanTotal,
          hargaSatuan: editingItem.hargaSatuan ?? 0,
        });
      } else {
        setSbmNo('');
        reset({
          uraian: '',
          vol1: 100,
          sat1: 'org',
          vol2: 20,
          sat2: 'UKM',
          vol3: 5,
          sat3: 'Keg',
          satuanTotal: 'OK',
          hargaSatuan: 49000,
        });
      }
    }
  }, [rabOpen, editingItem, reset]);

  const [sbmNo, setSbmNo] = useState('');
  const v1 = watch('vol1');  const v2 = watch('vol2');
  const v3 = watch('vol3');
  const harga = watch('hargaSatuan');
  const volTotal = calcVolumeTotal(v1 ?? null, v2 ?? null, v3 ?? null);
  const jumlah = calcJumlah(volTotal, harga ?? null);

  // Akun tempat item disisipkan: akun terpilih, atau akun pertama di tree.
  const targetAkun = useMemo(() => {
    if (rabParentKey) return findNode(rows, rabParentKey);
    return findFirstKind(rows, 'akun');
  }, [rows, rabParentKey]);

  const onSubmit = (val: FormVal) => {
    const vt = calcVolumeTotal(val.vol1 ?? null, val.vol2 ?? null, val.vol3 ?? null) ?? 0;
    const jm = calcJumlah(vt, val.hargaSatuan) ?? 0;
    const sbm = sbmNo.trim();
    const uraianFull =
      sbm && !val.uraian.trimEnd().endsWith(`(${sbm})`) ? `${val.uraian.trim()} (${sbm})` : val.uraian;
    const base = {
      uraian: uraianFull,
      vol1: val.vol1 ?? null,
      sat1: val.sat1 ?? '',
      vol2: val.vol2 ?? null,
      sat2: val.sat2 ?? '',
      vol3: val.vol3 ?? null,
      sat3: val.sat3 ?? '',
      volumeTotal: vt,
      satuanTotal: val.satuanTotal,
      hargaSatuan: val.hargaSatuan,
      jumlah: jm,
      kind: 'item' as const,
      status: 'DRAFT' as const,
    };
    if (editingItem) {
      updateItem(editingItem.key, { ...base, kode: editingItem.kode });
    } else {
      addItem(
        {
          key: `item-${Date.now().toString(36)}`,
          kode: '',
          paguRkakl: null,
          ...base,
        },
        targetAkun?.key ?? null,
      );
    }
  };

  return (
    <Modal
      open={rabOpen}
      title={editingItem ? 'Ubah Item RAB' : 'Tambah Item RAB (Volume Multi-Dimensi)'}
      onCancel={closeRab}
      footer={null}
      width={620}
      className="sakti-modal"
    >
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 12 }}
        message={
          targetAkun
            ? `Disimpan di bawah akun: ${targetAkun.kode} — ${targetAkun.uraian}`
            : 'Belum ada akun di pohon RUH — buat dulu sampai tingkat Akun Belanja.'
        }
        description={`Hierarki aktif: ${(selection.kro?.kode ?? '7731.BEI') + ' / ' + (selection.ro?.kode ?? '7731.BEI.002') + ' / ' + (selection.akun?.kode ?? '521211')} • Contoh dataset: 120 org x 13 bln = 1560 OB • 100 org x 20 UKM x 5 Keg = 10000 OK`}
      />
      <form onSubmit={handleSubmit(onSubmit)} className="rab-grid">
        <label>Uraian*</label>
        <div>
          <Controller name="uraian" control={control} render={({ field }) => <Input {...field} placeholder="cth: Makan Rapat Biasa JATIM" />} />
          {errors.uraian && <span className="err">{errors.uraian.message}</span>}
        </div>

        <label>No. SBM/SBK</label>
        <div>
          <Input
            value={sbmNo}
            onChange={(e) => setSbmNo(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="opsional, cth: 000028"
            style={{ width: 140 }}
          />
        </div>

        <label>Vol 1 x Sat 1</label>
        <div className="inline">
          <Controller name="vol1" control={control} render={({ field }) => <InputNumber {...field} value={field.value ?? undefined} onChange={field.onChange} style={{ width: 110 }} />} />
          <Controller name="sat1" control={control} render={({ field }) => <Input {...field} value={field.value ?? ''} style={{ width: 90 }} />} />
          {errors.vol1 && <span className="err">{errors.vol1.message}</span>}
        </div>

        <label>Vol 2 x Sat 2</label>
        <div className="inline">
          <Controller name="vol2" control={control} render={({ field }) => <InputNumber {...field} value={field.value ?? undefined} onChange={field.onChange} style={{ width: 110 }} />} />
          <Controller name="sat2" control={control} render={({ field }) => <Input {...field} value={field.value ?? ''} style={{ width: 90 }} />} />
        </div>

        <label>Vol 3 x Sat 3</label>
        <div className="inline">
          <Controller name="vol3" control={control} render={({ field }) => <InputNumber {...field} value={field.value ?? undefined} onChange={field.onChange} style={{ width: 110 }} />} />
          <Controller name="sat3" control={control} render={({ field }) => <Input {...field} value={field.value ?? ''} style={{ width: 90 }} />} />
        </div>

        <label>Satuan Total*</label>
        <div>
          <Controller name="satuanTotal" control={control} render={({ field }) => <Input {...field} placeholder="OB / OK / OH / OJ / M2" style={{ width: 140 }} />} />
          {errors.satuanTotal && <span className="err">{errors.satuanTotal.message}</span>}
        </div>

        <label>Harga Satuan (Rp)*</label>
        <div>
          <Controller name="hargaSatuan" control={control} render={({ field }) => <InputNumber {...field} value={field.value} onChange={field.onChange} style={{ width: 200 }} min={0} />} />
          {errors.hargaSatuan && <span className="err">{errors.hargaSatuan.message}</span>}
        </div>

        <label>Hasil Otomatis</label>
        <div className="hasil">
          Vol total: <b>{volTotal == null ? '-' : new Intl.NumberFormat('id-ID').format(volTotal)}</b>
          {' • '}Jumlah = <b>Rp {formatRupiah(jumlah)}</b>
        </div>

        <div />
        <div className="rab-foot">
          <Button onClick={closeRab}>Batal</Button>
          <Button type="primary" htmlType="submit">Simpan Item</Button>
        </div>
      </form>
    </Modal>
  );
}
