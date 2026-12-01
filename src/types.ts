// Tipe data inti e-RKK PENS — selaras proposal Bab 3 + dataset RKK_2026_693472_All.xlsx
// Hierarki: Program -> Kegiatan -> KRO -> RO -> Komponen -> SubKomponen -> Akun -> Item RAB

export type NodeKind =
  | 'program'
  | 'kegiatan'
  | 'kro'
  | 'ro'
  | 'komponen'
  | 'subkomponen'
  | 'akun'
  | 'item';

export interface VolumeDim {
  nilai: number | null;
  satuan: string;
}

export interface RabItem {
  key: string;
  kode: string; // '' untuk item detail, kode akun untuk node akun
  uraian: string;
  vol1?: number | null;
  sat1?: string;
  vol2?: number | null;
  sat2?: string;
  vol3?: number | null;
  sat3?: string;
  volumeTotal: number | null;
  satuanTotal: string;
  hargaSatuan: number | null;
  jumlah?: number | null;
  paguRkakl?: number | null;
  status?: 'DRAFT' | 'DIAJUKAN' | 'SPISETUJU' | 'FINAL' | 'DITOLAK';
  catatan?: string; // catatan koreksi dospem / SPI per node
  jenisBiaya?: string; // komponen: OPERASIONAL / NON OPERASIONAL (ala SAKTI)
  sifatBiaya?: string; // komponen: UTAMA / PENDUKUNG (ala SAKTI)
  // Meta lokasi & identitas (kolom Excel / form SAKTI)
  fungsi?: string;
  subFungsi?: string;
  kewenangan?: string; // KP / KD / DK / TP
  lokasi?: string;
  kodeIb?: string; // Kode IB, cth. A00 (kolom SD di Excel)
  kind: NodeKind;
  children?: RabItem[];
  isSummary?: boolean; // baris rekap jumlah turunan — hasil turunan, bukan data tersimpan
}

export interface LookupRow {
  kode: string;
  deskripsi: string;
  extra?: string;
}

export interface HierarchySelection {
  program: LookupRow | null;
  kegiatan: LookupRow | null;
  kro: LookupRow | null;
  ro: LookupRow | null;
  komponen: LookupRow | null;
  subKomponen: LookupRow | null;
  akun: LookupRow | null;
}

export const KIND_LABEL: Record<NodeKind, string> = {
  program: 'Program',
  kegiatan: 'Kegiatan',
  kro: 'KRO',
  ro: 'RO',
  komponen: 'Komponen',
  subkomponen: 'Sub Komponen',
  akun: 'Akun Belanja',
  item: 'Item RAB',
};

// Urutan hierarki resmi RKK. "Rekam RO" selalu membuat node satu level di bawah induknya.
export const KIND_ORDER: NodeKind[] = [
  'program',
  'kegiatan',
  'kro',
  'ro',
  'komponen',
  'subkomponen',
  'akun',
  'item',
];

/** Level anak dari sebuah node; null bila sudah di titik_leaf (item RAB). */
export function nextKind(kind: NodeKind): NodeKind | null {
  const i = KIND_ORDER.indexOf(kind);
  return i >= 0 && i < KIND_ORDER.length - 1 ? KIND_ORDER[i + 1] : null;
}

/**
 * KODE anak mengikuti pola SAKTI: kode induk + "." + nomor urut 3 digit.
 * 1671.394 -> 1671.394.001 -> 1671.394.002
 * Hanya anak dengan nomor urut hasil Rekam (001, 002, ...) yang dihitung, supaya
 * kode master bebas dipakai — cth. kegiatan 1671 yang sudah punya KRO 1671.394
 * tetap menghasilkan anak 1671.001, bukan 1671.395.
 */
export function nextChildKode(parentKode: string, existingKodes: string[]): string {
  const prefix = parentKode ? `${parentKode}.` : '';
  let max = 0;
  for (const k of existingKodes) {
    if (!k.startsWith(prefix)) continue;
    const tail = k.slice(prefix.length);
    if (!/^0\d{1,2}$/.test(tail)) continue; // urut 001-099, abaikan kode master
    const n = Number(tail);
    if (n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

// Nama jamak level anak — untuk baris rekap ala SAKTI.
const SUMMARY_PLURAL: Partial<Record<NodeKind, string>> = {
  kegiatan: 'Kegiatan',
  kro: 'KRO',
  ro: 'RO',
  komponen: 'Komponen',
  subkomponen: 'Sub Komponen',
  akun: 'Akun',
  item: 'Item',
};

export function sumJumlah(nodes: RabItem[]): number {
  return nodes.reduce((a, n) => a + (n.isSummary ? 0 : n.jumlah ?? 0), 0);
}

/**
 * Baris rekap turunan yang muncul otomatis di bawah anak — cf. SAKTI.
 * Level paling dalam (item RAB) tidak diberi rekap supaya detail RAB tetap ringkas.
 */
export function buildSummaryRows(parent: RabItem): RabItem[] {
  const kids = (parent.children ?? []).filter((c) => !c.isSummary);
  if (!kids.length) return [];
  const childKind = kids[0].kind;
  if (childKind === 'item') return [];
  const total = sumJumlah(kids);
  const make = (label: string, suffix: string, value?: number): RabItem => ({
    key: `${parent.key}::jumlah::${suffix}`,
    kode: '',
    uraian: label,
    volumeTotal: null,
    satuanTotal: '',
    hargaSatuan: null,
    jumlah: value ?? total,
    kind: childKind,
    isSummary: true,
  });
  // SAKTI memecah rekap komponen menjadi dua: utama & pendukung,
  // masing-masing menjumlah komponen sesuai Sifat Biaya-nya.
  if (childKind === 'komponen') {
    const utama = kids.filter((c) => (c.sifatBiaya ?? 'UTAMA') === 'UTAMA');
    const pendukung = kids.filter((c) => (c.sifatBiaya ?? 'UTAMA') !== 'UTAMA');
    return [
      make('Jumlah Komponen Utama', 'utama', sumJumlah(utama)),
      make('Jumlah Komponen Pendukung', 'pendukung', sumJumlah(pendukung)),
    ];
  }
  return [make(`Jumlah ${SUMMARY_PLURAL[childKind] ?? 'Total'}`, 'utama')];
}

/**
 * Naikkan nilai Jumlah ke atas dari anak. Node yang sudah punya nilai sendiri
 * (mis. pagu program) tidak ditimpa — jadi angka resmi tetap menang.
 */
export function rollupJumlah(nodes: RabItem[]): RabItem[] {
  return nodes.map((n) => {
    if (!n.children?.length) return n;
    const kids = rollupJumlah(n.children);
    return { ...n, children: kids, jumlah: n.jumlah ?? sumJumlah(kids) };
  });
}

/** Salinan pohon dengan baris rekap disisipkan — aman dipanggil berulang. */
export function withSummary(nodes: RabItem[]): RabItem[] {
  return nodes.map((n) => {
    if (!n.children?.length) return n;
    const dataKids = n.children.filter((c) => !c.isSummary);
    if (!dataKids.length) return n;
    const kids = withSummary(dataKids);
    return { ...n, children: [...kids, ...buildSummaryRows({ ...n, children: kids })] };
  });
}

export function findNode(nodes: RabItem[], key: string): RabItem | null {
  for (const n of nodes) {
    if (n.key === key) return n;
    if (n.children?.length) {
      const f = findNode(n.children, key);
      if (f) return f;
    }
  }
  return null;
}

export function findFirstKind(nodes: RabItem[], kind: NodeKind): RabItem | null {
  for (const n of nodes) {
    if (n.kind === kind) return n;
    if (n.children?.length) {
      const f = findFirstKind(n.children, kind);
      if (f) return f;
    }
  }
  return null;
}

/** Jalur key dari akar menuju node (termasuk node itu sendiri). */
export function pathToKey(nodes: RabItem[], key: string, acc: string[] = []): string[] {
  for (const n of nodes) {
    if (n.key === key) return [...acc, n.key];
    if (n.children?.length) {
      const f = pathToKey(n.children, key, [...acc, n.key]);
      if (f.length) return f;
    }
  }
  return [];
}

export function collectKeys(nodes: RabItem[]): string[] {
  return nodes.flatMap((n) => [n.key, ...(n.children?.length ? collectKeys(n.children) : [])]);
}

export function insertChild(nodes: RabItem[], parentKey: string, child: RabItem): RabItem[] {
  return nodes.map((n) => {
    if (n.key === parentKey) return { ...n, children: [...(n.children ?? []), child] };
    if (n.children?.length) return { ...n, children: insertChild(n.children, parentKey, child) };
    return n;
  });
}

export function calcVolumeTotal(v1?: number | null, v2?: number | null, v3?: number | null): number | null {
  const dims = [v1, v2, v3].filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (dims.length === 0) return null;
  return dims.reduce((a, b) => a * b, 1);
}

export function calcJumlah(volumeTotal: number | null, harga: number | null): number | null {
  if (volumeTotal == null || harga == null) return null;
  return volumeTotal * harga;
}

export function formatRupiah(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '-';
  return new Intl.NumberFormat('id-ID').format(n);
}

export function volumeLabel(it: Pick<RabItem, 'vol1' | 'sat1' | 'vol2' | 'sat2' | 'vol3' | 'sat3'>): string {
  const parts: string[] = [];
  if (it.vol1 != null) parts.push(`${it.vol1} ${it.sat1 ?? ''}`.trim());
  if (it.vol2 != null) parts.push(`${it.vol2} ${it.sat2 ?? ''}`.trim());
  if (it.vol3 != null) parts.push(`${it.vol3} ${it.sat3 ?? ''}`.trim());
  return parts.join(' x ');
}
