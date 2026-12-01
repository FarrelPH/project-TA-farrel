// Backend SQLite lokal e-RKK PENS — tanpa dependency tambahan.
// Pakai bawaan Node 22+: node:sqlite (DatabaseSync) + node:http.
// File DB: data/rkk.db (local, cocok untuk demo ke dospem).
// Cara jalan: npm run server  (lalu npm run dev di terminal lain)

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'rkk.db');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec(`PRAGMA foreign_keys = ON;`);

db.exec(`
CREATE TABLE IF NOT EXISTS nodes (
  key TEXT PRIMARY KEY,
  parent_key TEXT REFERENCES nodes(key) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  kode TEXT NOT NULL DEFAULT '',
  uraian TEXT NOT NULL,
  vol1 REAL, sat1 TEXT,
  vol2 REAL, sat2 TEXT,
  vol3 REAL, sat3 TEXT,
  volume_total REAL,
  satuan_total TEXT DEFAULT '',
  harga_satuan REAL,
  jumlah REAL,
  pagu_rkakl REAL,
  status TEXT DEFAULT 'DRAFT',
  catatan TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now','localtime')),
  updated_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  node_key TEXT NOT NULL,
  aksi TEXT NOT NULL,
  dari_status TEXT,
  ke_status TEXT,
  catatan TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS masters (
  type TEXT NOT NULL,
  kode TEXT NOT NULL,
  deskripsi TEXT NOT NULL,
  extra TEXT DEFAULT '',
  PRIMARY KEY (type, kode)
);
`);

// ---- seed master ----
const MASTERS = [
  ['program', "139.03.DK", "Program Pendidikan Tinggi", ""],
  ['program', "139.03.WA", "Program Dukungan Manajemen", ""],
  ['kegiatan', "7731", "Penyediaan Dana Bantuan Operasional Perguruan Tinggi Negeri Vokasi", ""],
  ['kegiatan', "7732", "Peningkatan Kualitas dan Kapasitas Perguruan Tinggi Vokasi", ""],
  ['kegiatan', "7734", "Dukungan Manajemen dan Pelaksanaan Tugas Teknis Lainnya Ditjen Pendidikan Tinggi", ""],
  ['kro', "7731.BEI", "Bantuan Lembaga", ""],
  ['kro', "7732.CAA", "Sarana Bidang Pendidikan", ""],
  ['kro', "7732.CBJ", "Prasarana Bidang Pendidikan Tinggi", ""],
  ['kro', "7732.DBA", "Pendidikan Tinggi", ""],
  ['kro', "7734.EBA", "Layanan Dukungan Manajemen Internal", ""],
  ['ro', "7731.BEI.001", "PT Vokasi penerima Dukungan Operasional (BOPTN Vokasi) [Kerangka Pelayanan Umum 9%]", ""],
  ['ro', "7731.BEI.002", "PT Vokasi penerima Dukungan Layanan Pembelajaran (BOPTN Vokasi) [Kerangka Pelayanan Umum 9%]", ""],
  ['ro', "7732.CAA.002", "Sarana Pendukung Perkantoran (PNBP/BLU Vokasi) [Kerangka Investasi Fisik 6%]", ""],
  ['ro', "7732.CBJ.001", "Prasarana Pendukung Pembelajaran (PNBP/BLU Vokasi) [Kerangka Investasi Fisik 6%]", ""],
  ['ro', "7732.DBA.001", "Layanan Pendidikan (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]", ""],
  ['ro', "7732.DBA.002", "Dukungan Operasional Pembelajaran (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]", ""],
  ['ro', "7732.DBA.003", "Penelitian dan Pengabdian Masyarakat (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]", ""],
  ['ro', "7734.EBA.994", "Layanan Perkantoran [Administrasi Pemerintahan Internal K/L 9%]", ""],
  ['ro', "7734.EBA.Z07", "Layanan BMN [Administrasi Pemerintahan Internal K/L 9%]", ""],
  ['komponen', "004", "Dukungan Operasional Penyelenggaraan Pendidikan", ""],
  ['komponen', "051", "Pengadaan Sarana Pendukung Perkantoran", ""],
  ['komponen', "053", "Penyelenggaraan Layanan Pendidikan Perguruan Tinggi", ""],
  ['komponen', "054", "Penyelenggaraan Dukungan Layanan Pembelajaran", ""],
  ['komponen', "052", "Pengabdian Kepada Masyarakat", ""],
  ['komponen', "001", "Gaji dan Tunjangan", ""],
  ['komponen', "002", "Operasional dan Pemeliharaan Kantor", ""],
  ['subkomponen', "A", "Tenaga Dasar [0000 - Pusat]", ""],
  ['subkomponen', "B", "Pemeliharaan Sarpras [0000 - Pusat]", ""],
  ['subkomponen', "C", "Langganan Daya dan Jasa BOPT [0000 - Pusat]", ""],
  ['subkomponen', "D", "PSDKU Sumenep [0000 - Pusat]", ""],
  ['subkomponen', "E", "Pengadaan Bahan Praktikum [0000 - Pusat]", ""],
  ['subkomponen', "F", "Pemberian Beasiswa [0000 - Pusat]", ""],
  ['subkomponen', "G", "Wisuda dan Yudisium [0000 - Pusat]", ""],
  ['subkomponen', "H", "Honorarium Kelebihan Jam Mengajar [0000 - Pusat]", ""],
  ['subkomponen', "AA", "Kuliah Umum [0000 - Pusat]", ""],
  ['subkomponen', "AB", "Pengembangan Pembelajaran dan Penjaminan Mutu [0000 - Pusat]", ""],
  ['subkomponen', "AC", "Kegiatan UPT Bahasa [0000 - Pusat]", ""],
  ['subkomponen', "AD", "Pengembangan Mutu SDM Tenaga Pendidik [0000 - Pusat]", ""],
  ['subkomponen', "AE", "Kegiatan Program Studi [0000 - Pusat]", ""],
  ['subkomponen', "BA", "Honorarium Tugas Tambahan [0000 - Pusat]", ""],
  ['subkomponen', "CA", "Kegiatan Kemahasiswaan [0000 - Pusat]", ""],
  ['subkomponen', "CB", "Program Pembinaan Penalaran, Kreatifitas, dan Wirausaha 0000 - Pusat [0000 - Pusat]", ""],
  ['subkomponen', "DA", "Operasional Kerjasama [0000 - Pusat]", ""],
  ['subkomponen', "DB", "Kegiatan Unit Urusan Internasional [0000 - Pusat]", ""],
  ['subkomponen', "I", "LANGANAN DAYA DAN JASA [0000 - Pusat]", ""],
  ['akun', "521111", "Belanja Keperluan Perkantoran", ""],
  ['akun', "523111", "Belanja Pemeliharaan Gedung dan Bangunan", ""],
  ['akun', "523121", "Belanja Pemeliharaan Peralatan dan Mesin", ""],
  ['akun', "522111", "Belanja Langganan Listrik", ""],
  ['akun', "521211", "Belanja Bahan", ""],
  ['akun', "521219", "Belanja Barang Non Operasional Lainnya", ""],
  ['akun', "522151", "Belanja Jasa Profesi", ""],
  ['akun', "524111", "Belanja Perjalanan Dinas Biasa", ""],
  ['akun', "524113", "Belanja Perjalanan Dinas Dalam Kota", ""],
  ['akun', "522141", "Belanja Sewa", ""],
  ['akun', "537112", "Belanja Modal Peralatan dan Mesin - BLU", ""],
  ['akun', "537113", "Belanja Modal Gedung dan Bangunan - BLU", ""],
  ['akun', "525114", "Belanja Pemeliharaan", ""],
  ['akun', "525112", "Belanja Barang", ""],
  ['akun', "525113", "Belanja Jasa", ""],
  ['akun', "525115", "Belanja Perjalanan", ""],
  ['akun', "525121", "Belanja Barang Persediaan Barang Konsumsi - BLU", ""],
  ['akun', "525119", "Belanja Penyediaan Barang dan Jasa BLU Lainnya", ""],
  ['akun', "511111", "Belanja Gaji Pokok PNS", ""],
  ['akun', "511119", "Belanja Pembulatan Gaji PNS", ""],
  ['akun', "511121", "Belanja Tunj. Suami/Istri PNS", ""],
  ['akun', "511122", "Belanja Tunj. Anak PNS", ""],
  ['akun', "511123", "Belanja Tunj. Struktural PNS", ""],
  ['akun', "511124", "Belanja Tunj. Fungsional PNS", ""],
  ['akun', "511125", "Belanja Tunj. PPh PNS", ""],
  ['akun', "511126", "Belanja Tunj. Beras PNS", ""],
  ['akun', "511129", "Belanja Uang Makan PNS", ""],
  ['akun', "511137", "Belanja Tunj. Tugas Belajar Tenaga Pengajar Biasa pada PT untuk mengikuti pendidikan Pasca Sarjana PNS", ""],
  ['akun', "511151", "Belanja Tunjangan Umum PNS", ""],
  ['akun', "511153", "Belanja Tunjangan Profesi Dosen", ""],
  ['akun', "511154", "Belanja Tunjangan Kehormatan Profesor", ""],
  ['akun', "512211", "Belanja Uang Lembur", ""],
  ['akun', "512411", "Belanja Pegawai (Tunjangan Khusus/Kegiatan/Kinerja)", ""],
  ['akun', "511611", "Belanja Gaji Pokok PPPK", ""],
  ['akun', "511619", "Belanja Pembulatan Gaji PPPK", ""],
  ['akun', "511621", "Belanja Tunjangan Suami/Istri PPPK", ""],
  ['akun', "511622", "Belanja Tunjangan Anak PPPK", ""],
  ['akun', "511624", "Belanja Tunjangan Fungsional PPPK", ""],
  ['akun', "511625", "Belanja Tunjangan Beras PPPK", ""],
  ['akun', "511628", "Belanja Uang Makan PPPK", ""],
  ['akun', "512212", "Belanja Uang Lembur PPPK", ""],
  ['akun', "512414", "Belanja Pegawai Tunjangan Khusus/Kegiatan/Kinerja PPPK", ""],
  ['akun', "521115", "Belanja Honor Operasional Satuan Kerja", ""],
  ['akun', "521811", "Belanja Barang Persediaan Barang Konsumsi", ""],
  ['akun', "522112", "Belanja Langganan Telepon", ""],
  ['akun', "522113", "Belanja Langganan Air", ""],
  ['lokasi', "16.51", "KOTA SURABAYA", "Jawa Timur"],
  ['lokasi', "16.78", "KAB. LAMONGAN", "Jawa Timur"],
  ['lokasi', "16.29", "KAB. SUMENEP", "Jawa Timur"],
  ['lokasi', "16.01", "KAB. BANYUWANGI", "Jawa Timur"],
  ['lokasi', "16.73", "KOTA MALANG", "Jawa Timur"],
];

// Seed pohon contoh — sama persis dengan src/mocks/rkkMock.ts supaya tampilan awal tidak berubah.
const SEED_NODES = [
  { key: 'prog-139', parent_key: null, kind: 'program', kode: '139.03.DK', uraian: 'Program Pendidikan Tinggi', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: 122035064000, pagu_rkakl: 122035064000, status: 'DIAJUKAN', catatan: '' },
  { key: 'keg-7731', parent_key: 'prog-139', kind: 'kegiatan', kode: '7731', uraian: 'Penyediaan Dana Bantuan Operasional PTN Vokasi', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DIAJUKAN', catatan: '' },
  { key: 'kro-bei', parent_key: 'keg-7731', kind: 'kro', kode: '7731.BEI', uraian: 'Bantuan Lembaga', vol1: 1, sat1: 'Lembaga', volume_total: 1, satuan_total: 'Lembaga', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DIAJUKAN', catatan: '' },
  { key: 'ro-001', parent_key: 'kro-bei', kind: 'ro', kode: '7731.BEI.001', uraian: 'PT Vokasi penerima Dukungan Operasional (BOPTN Vokasi)', vol1: 1, sat1: 'Lembaga', volume_total: 1, satuan_total: 'Lembaga', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DIAJUKAN', catatan: '' },
  { key: 'kom-004', parent_key: 'ro-001', kind: 'komponen', kode: '004', uraian: 'Dukungan Operasional Penyelenggaraan Pendidikan', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DIAJUKAN', catatan: '' },
  { key: 'sub-A', parent_key: 'kom-004', kind: 'subkomponen', kode: 'A', uraian: 'Tenaga Dasar', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DRAFT', catatan: '' },
  { key: 'akun-521111-a', parent_key: 'sub-A', kind: 'akun', kode: '521111', uraian: 'Belanja Keperluan Perkantoran', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DRAFT', catatan: '' },
  { key: 'item-honor-1', parent_key: 'akun-521111-a', kind: 'item', kode: '', uraian: 'Honorarium Tenaga Dasar (Kebersihan, Taman, Parkir) [120 org x 13 bln] (000028)', vol1: 120, sat1: 'org', vol2: 13, sat2: 'bln', volume_total: 1560, satuan_total: 'OB', harga_satuan: 3862500, jumlah: 6025500000, pagu_rkakl: null, status: 'DRAFT', catatan: '' },
  { key: 'akun-521211-b', parent_key: 'sub-A', kind: 'akun', kode: '521211', uraian: 'Belanja Bahan', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DRAFT', catatan: '' },
  { key: 'item-makan-1', parent_key: 'akun-521211-b', kind: 'item', kode: '', uraian: 'Makan Rapat Biasa [100 org x 20 UKM x 5 Keg] (000001)', vol1: 100, sat1: 'org', vol2: 20, sat2: 'UKM', vol3: 5, sat3: 'Keg', volume_total: 10000, satuan_total: 'OK', harga_satuan: 49000, jumlah: 490000000, pagu_rkakl: null, status: 'DIAJUKAN', catatan: '' },
  { key: 'sub-B', parent_key: 'kom-004', kind: 'subkomponen', kode: 'B', uraian: 'Pemeliharaan Sarpras', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DRAFT', catatan: '' },
  { key: 'akun-523111', parent_key: 'sub-B', kind: 'akun', kode: '523111', uraian: 'Belanja Pemeliharaan Gedung dan Bangunan', volume_total: null, satuan_total: '', harga_satuan: null, jumlah: null, pagu_rkakl: null, status: 'DRAFT', catatan: '' },
  { key: 'item-gedung-1', parent_key: 'akun-523111', kind: 'item', kode: '', uraian: 'Pemeliharaan Gedung Kantor [2626 M2 x 196.000] (000029)', vol1: 2626, sat1: 'M2', volume_total: 2626, satuan_total: 'M2', harga_satuan: 196000, jumlah: 514696000, pagu_rkakl: null, status: 'FINAL', catatan: '' },
];

// Migrasi ringan: tambah kolom meta form Rekam bila DB lama belum punya.
for (const [col, ddl] of [
  ['fungsi', 'TEXT'],
  ['sub_fungsi', 'TEXT'],
  ['kewenangan', 'TEXT'],
  ['lokasi', 'TEXT'],
  ['kode_ib', 'TEXT'],
  ['flag_manual', 'INTEGER DEFAULT 0'],
  ['flag_auto', 'INTEGER DEFAULT 1'],
  ['jenis_biaya', 'TEXT'],
  ['sifat_biaya', 'TEXT'],
]) {
  const cols = db.prepare(`PRAGMA table_info(nodes)`).all().map((c) => c.name);
  if (!cols.includes(col)) db.exec(`ALTER TABLE nodes ADD COLUMN ${col} ${ddl};`);
}

// Master selalu disinkron tiap server nyala — opsi baru masuk, opsi usang
// (mis. dummy lama yang tidak ada di Excel) dihapus, tanpa menyentuh data inputan.
export function ensureMasters() {
  const up = db.prepare('INSERT OR REPLACE INTO masters (type, kode, deskripsi, extra) VALUES (?,?,?,?)');
  for (const m of MASTERS) up.run(m[0], m[1], m[2], m[3]);
  const keys = MASTERS.map((m) => `${m[0]}|${m[1]}`);
  const ph = keys.map(() => '?').join(',');
  db.prepare(`DELETE FROM masters WHERE (type || '|' || kode) NOT IN (${ph})`).run(...keys);
}
ensureMasters();

export function seedIfEmpty() {
  const n = db.prepare('SELECT COUNT(*) AS c FROM nodes').get().c;
  if (n > 0) return false;
  seedAll();
  return true;
}

export function seedAll() {
  const insMaster = db.prepare('INSERT OR REPLACE INTO masters (type, kode, deskripsi, extra) VALUES (?,?,?,?)');
  for (const m of MASTERS) insMaster.run(m[0], m[1], m[2], m[3]);
  db.prepare('DELETE FROM audit_log').run();
  db.prepare('DELETE FROM nodes').run();
  const ins = db.prepare(`INSERT INTO nodes
    (key, parent_key, kind, kode, uraian, vol1, sat1, vol2, sat2, vol3, sat3,
     volume_total, satuan_total, harga_satuan, jumlah, pagu_rkakl, status, catatan)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  for (const s of SEED_NODES) {
    ins.run(s.key, s.parent_key ?? null, s.kind, s.kode ?? '', s.uraian,
      s.vol1 ?? null, s.sat1 ?? null, s.vol2 ?? null, s.sat2 ?? null, s.vol3 ?? null, s.sat3 ?? null,
      s.volume_total ?? null, s.satuan_total ?? '', s.harga_satuan ?? null,
      s.jumlah ?? null, s.pagu_rkakl ?? null, s.status ?? 'DRAFT', s.catatan ?? '');
  }
  db.prepare(`INSERT INTO audit_log (node_key, aksi, dari_status, ke_status, catatan)
    VALUES ('prog-139','SEED',NULL,'DIAJUKAN','Seed awal dari mock FE')`).run();
}

// Konversi baris snake_case DB -> camelCase untuk frontend (selaras src/types.ts + catatan koreksi)
export function toCamel(r) {
  if (!r) return null;
  return {
    key: r.key,
    parentKey: r.parent_key,
    kind: r.kind,
    kode: r.kode ?? '',
    uraian: r.uraian,
    vol1: r.vol1, sat1: r.sat1 ?? '',
    vol2: r.vol2, sat2: r.sat2 ?? '',
    vol3: r.vol3, sat3: r.sat3 ?? '',
    volumeTotal: r.volume_total,
    satuanTotal: r.satuan_total ?? '',
    hargaSatuan: r.harga_satuan,
    jumlah: r.jumlah,
    paguRkakl: r.pagu_rkakl,
    status: r.status,
    catatan: r.catatan ?? '',
    fungsi: r.fungsi ?? '',
    subFungsi: r.sub_fungsi ?? '',
    kewenangan: r.kewenangan ?? '',
    lokasi: r.lokasi ?? '',
    kodeIb: r.kode_ib ?? '',
    flagManual: r.flag_manual ? true : false,
    flagAuto: r.flag_auto == null ? true : !!r.flag_auto,
    jenisBiaya: r.jenis_biaya ?? '',
    sifatBiaya: r.sifat_biaya ?? '',
  };
}

// Alur status resmi untuk koreksi dospem: DRAFT -> DIAJUKAN -> SPISETUJU/FINAL, bisa DITOLAK / dikembalikan.
export const ALLOWED = {
  DRAFT: ['DIAJUKAN', 'DITOLAK'],
  DIAJUKAN: ['SPISETUJU', 'FINAL', 'DITOLAK', 'DRAFT'],
  SPISETUJU: ['FINAL', 'DITOLAK', 'DRAFT'],
  DITOLAK: ['DRAFT'],
  FINAL: ['DRAFT'], // buka kunci untuk revisi (wajib catatan)
};

export function logAudit(node_key, aksi, dari, ke, catatan = '') {
  db.prepare('INSERT INTO audit_log (node_key, aksi, dari_status, ke_status, catatan) VALUES (?,?,?,?,?)')
    .run(node_key, aksi, dari ?? null, ke ?? null, catatan ?? '');
}
