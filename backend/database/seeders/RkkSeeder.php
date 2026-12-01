<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\Master;
use App\Models\Node;
use Illuminate\Database\Seeder;

// Menyalin masters + pohon RUH contoh dari SQLite lama (server/db.js).
class RkkSeeder extends Seeder
{
    // [type, kode, deskripsi, extra] — identik dengan MASTERS di server/db.js
    private const MASTERS = [
        ['program', '139.03.DK', 'Program Pendidikan Tinggi', ''],
        ['program', '139.03.WA', 'Program Dukungan Manajemen', ''],
        ['kegiatan', '7731', 'Penyediaan Dana Bantuan Operasional Perguruan Tinggi Negeri Vokasi', ''],
        ['kegiatan', '7732', 'Peningkatan Kualitas dan Kapasitas Perguruan Tinggi Vokasi', ''],
        ['kegiatan', '7734', 'Dukungan Manajemen dan Pelaksanaan Tugas Teknis Lainnya Ditjen Pendidikan Tinggi', ''],
        ['kro', '7731.BEI', 'Bantuan Lembaga', ''],
        ['kro', '7732.CAA', 'Sarana Bidang Pendidikan', ''],
        ['kro', '7732.CBJ', 'Prasarana Bidang Pendidikan Tinggi', ''],
        ['kro', '7732.DBA', 'Pendidikan Tinggi', ''],
        ['kro', '7734.EBA', 'Layanan Dukungan Manajemen Internal', ''],
        ['ro', '7731.BEI.001', 'PT Vokasi penerima Dukungan Operasional (BOPTN Vokasi) [Kerangka Pelayanan Umum 9%]', ''],
        ['ro', '7731.BEI.002', 'PT Vokasi penerima Dukungan Layanan Pembelajaran (BOPTN Vokasi) [Kerangka Pelayanan Umum 9%]', ''],
        ['ro', '7732.CAA.002', 'Sarana Pendukung Perkantoran (PNBP/BLU Vokasi) [Kerangka Investasi Fisik 6%]', ''],
        ['ro', '7732.CBJ.001', 'Prasarana Pendukung Pembelajaran (PNBP/BLU Vokasi) [Kerangka Investasi Fisik 6%]', ''],
        ['ro', '7732.DBA.001', 'Layanan Pendidikan (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]', ''],
        ['ro', '7732.DBA.002', 'Dukungan Operasional Pembelajaran (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]', ''],
        ['ro', '7732.DBA.003', 'Penelitian dan Pengabdian Masyarakat (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]', ''],
        ['ro', '7734.EBA.994', 'Layanan Perkantoran [Administrasi Pemerintahan Internal K/L 9%]', ''],
        ['ro', '7734.EBA.Z07', 'Layanan BMN [Administrasi Pemerintahan Internal K/L 9%]', ''],
        ['komponen', '004', 'Dukungan Operasional Penyelenggaraan Pendidikan', ''],
        ['komponen', '051', 'Pengadaan Sarana Pendukung Perkantoran', ''],
        ['komponen', '053', 'Penyelenggaraan Layanan Pendidikan Perguruan Tinggi', ''],
        ['komponen', '054', 'Penyelenggaraan Dukungan Layanan Pembelajaran', ''],
        ['komponen', '052', 'Pengabdian Kepada Masyarakat', ''],
        ['komponen', '001', 'Gaji dan Tunjangan', ''],
        ['komponen', '002', 'Operasional dan Pemeliharaan Kantor', ''],
        ['subkomponen', 'A', 'Tenaga Dasar [0000 - Pusat]', ''],
        ['subkomponen', 'B', 'Pemeliharaan Sarpras [0000 - Pusat]', ''],
        ['subkomponen', 'C', 'Langganan Daya dan Jasa BOPT [0000 - Pusat]', ''],
        ['subkomponen', 'D', 'PSDKU Sumenep [0000 - Pusat]', ''],
        ['subkomponen', 'E', 'Pengadaan Bahan Praktikum [0000 - Pusat]', ''],
        ['subkomponen', 'F', 'Pemberian Beasiswa [0000 - Pusat]', ''],
        ['subkomponen', 'G', 'Wisuda dan Yudisium [0000 - Pusat]', ''],
        ['subkomponen', 'H', 'Honorarium Kelebihan Jam Mengajar [0000 - Pusat]', ''],
        ['subkomponen', 'AA', 'Kuliah Umum [0000 - Pusat]', ''],
        ['subkomponen', 'AB', 'Pengembangan Pembelajaran dan Penjaminan Mutu [0000 - Pusat]', ''],
        ['subkomponen', 'AC', 'Kegiatan UPT Bahasa [0000 - Pusat]', ''],
        ['subkomponen', 'AD', 'Pengembangan Mutu SDM Tenaga Pendidik [0000 - Pusat]', ''],
        ['subkomponen', 'AE', 'Kegiatan Program Studi [0000 - Pusat]', ''],
        ['subkomponen', 'BA', 'Honorarium Tugas Tambahan [0000 - Pusat]', ''],
        ['subkomponen', 'CA', 'Kegiatan Kemahasiswaan [0000 - Pusat]', ''],
        ['subkomponen', 'CB', 'Program Pembinaan Penalaran, Kreatifitas, dan Wirausaha 0000 - Pusat [0000 - Pusat]', ''],
        ['subkomponen', 'DA', 'Operasional Kerjasama [0000 - Pusat]', ''],
        ['subkomponen', 'DB', 'Kegiatan Unit Urusan Internasional [0000 - Pusat]', ''],
        ['subkomponen', 'I', 'LANGANAN DAYA DAN JASA [0000 - Pusat]', ''],
        ['akun', '521111', 'Belanja Keperluan Perkantoran', ''],
        ['akun', '523111', 'Belanja Pemeliharaan Gedung dan Bangunan', ''],
        ['akun', '523121', 'Belanja Pemeliharaan Peralatan dan Mesin', ''],
        ['akun', '522111', 'Belanja Langganan Listrik', ''],
        ['akun', '521211', 'Belanja Bahan', ''],
        ['akun', '521219', 'Belanja Barang Non Operasional Lainnya', ''],
        ['akun', '522151', 'Belanja Jasa Profesi', ''],
        ['akun', '524111', 'Belanja Perjalanan Dinas Biasa', ''],
        ['akun', '524113', 'Belanja Perjalanan Dinas Dalam Kota', ''],
        ['akun', '522141', 'Belanja Sewa', ''],
        ['akun', '537112', 'Belanja Modal Peralatan dan Mesin - BLU', ''],
        ['akun', '537113', 'Belanja Modal Gedung dan Bangunan - BLU', ''],
        ['akun', '525114', 'Belanja Pemeliharaan', ''],
        ['akun', '525112', 'Belanja Barang', ''],
        ['akun', '525113', 'Belanja Jasa', ''],
        ['akun', '525115', 'Belanja Perjalanan', ''],
        ['akun', '525121', 'Belanja Barang Persediaan Barang Konsumsi - BLU', ''],
        ['akun', '525119', 'Belanja Penyediaan Barang dan Jasa BLU Lainnya', ''],
        ['akun', '511111', 'Belanja Gaji Pokok PNS', ''],
        ['akun', '511119', 'Belanja Pembulatan Gaji PNS', ''],
        ['akun', '511121', 'Belanja Tunj. Suami/Istri PNS', ''],
        ['akun', '511122', 'Belanja Tunj. Anak PNS', ''],
        ['akun', '511123', 'Belanja Tunj. Struktural PNS', ''],
        ['akun', '511124', 'Belanja Tunj. Fungsional PNS', ''],
        ['akun', '511125', 'Belanja Tunj. PPh PNS', ''],
        ['akun', '511126', 'Belanja Tunj. Beras PNS', ''],
        ['akun', '511129', 'Belanja Uang Makan PNS', ''],
        ['akun', '511137', 'Belanja Tunj. Tugas Belajar Tenaga Pengajar Biasa pada PT untuk mengikuti pendidikan Pasca Sarjana PNS', ''],
        ['akun', '511151', 'Belanja Tunjangan Umum PNS', ''],
        ['akun', '511153', 'Belanja Tunjangan Profesi Dosen', ''],
        ['akun', '511154', 'Belanja Tunjangan Kehormatan Profesor', ''],
        ['akun', '512211', 'Belanja Uang Lembur', ''],
        ['akun', '512411', 'Belanja Pegawai (Tunjangan Khusus/Kegiatan/Kinerja)', ''],
        ['akun', '511611', 'Belanja Gaji Pokok PPPK', ''],
        ['akun', '511619', 'Belanja Pembulatan Gaji PPPK', ''],
        ['akun', '511621', 'Belanja Tunjangan Suami/Istri PPPK', ''],
        ['akun', '511622', 'Belanja Tunjangan Anak PPPK', ''],
        ['akun', '511624', 'Belanja Tunjangan Fungsional PPPK', ''],
        ['akun', '511625', 'Belanja Tunjangan Beras PPPK', ''],
        ['akun', '511628', 'Belanja Uang Makan PPPK', ''],
        ['akun', '512212', 'Belanja Uang Lembur PPPK', ''],
        ['akun', '512414', 'Belanja Pegawai Tunjangan Khusus/Kegiatan/Kinerja PPPK', ''],
        ['akun', '521115', 'Belanja Honor Operasional Satuan Kerja', ''],
        ['akun', '521811', 'Belanja Barang Persediaan Barang Konsumsi', ''],
        ['akun', '522112', 'Belanja Langganan Telepon', ''],
        ['akun', '522113', 'Belanja Langganan Air', ''],
        ['lokasi', '16.51', 'KOTA SURABAYA', 'Jawa Timur'],
        ['lokasi', '16.78', 'KAB. LAMONGAN', 'Jawa Timur'],
        ['lokasi', '16.29', 'KAB. SUMENEP', 'Jawa Timur'],
        ['lokasi', '16.01', 'KAB. BANYUWANGI', 'Jawa Timur'],
        ['lokasi', '16.73', 'KOTA MALANG', 'Jawa Timur'],
    ];

    // Pohon contoh — identik dengan SEED_NODES di server/db.js
    private const SEED_NODES = [
        ['prog-139', null, 'program', '139.03.DK', 'Program Pendidikan Tinggi', null, null, null, null, null, null, null, '', null, 122035064000, 122035064000, 'DIAJUKAN', ''],
        ['keg-7731', 'prog-139', 'kegiatan', '7731', 'Penyediaan Dana Bantuan Operasional PTN Vokasi', null, null, null, null, null, null, null, '', null, null, null, 'DIAJUKAN', ''],
        ['kro-bei', 'keg-7731', 'kro', '7731.BEI', 'Bantuan Lembaga', 1, 'Lembaga', null, null, null, null, 1, 'Lembaga', null, null, null, 'DIAJUKAN', ''],
        ['ro-001', 'kro-bei', 'ro', '7731.BEI.001', 'PT Vokasi penerima Dukungan Operasional (BOPTN Vokasi)', 1, 'Lembaga', null, null, null, null, 1, 'Lembaga', null, null, null, 'DIAJUKAN', ''],
        ['kom-004', 'ro-001', 'komponen', '004', 'Dukungan Operasional Penyelenggaraan Pendidikan', null, null, null, null, null, null, null, '', null, null, null, 'DIAJUKAN', ''],
        ['sub-A', 'kom-004', 'subkomponen', 'A', 'Tenaga Dasar', null, null, null, null, null, null, null, '', null, null, null, 'DRAFT', ''],
        ['akun-521111-a', 'sub-A', 'akun', '521111', 'Belanja Keperluan Perkantoran', null, null, null, null, null, null, null, '', null, null, null, 'DRAFT', ''],
        ['item-honor-1', 'akun-521111-a', 'item', '', 'Honorarium Tenaga Dasar (Kebersihan, Taman, Parkir) [120 org x 13 bln] (000028)', 120, 'org', 13, 'bln', null, null, 1560, 'OB', 3862500, 6025500000, null, 'DRAFT', ''],
        ['akun-521211-b', 'sub-A', 'akun', '521211', 'Belanja Bahan', null, null, null, null, null, null, null, '', null, null, null, 'DRAFT', ''],
        ['item-makan-1', 'akun-521211-b', 'item', '', 'Makan Rapat Biasa [100 org x 20 UKM x 5 Keg] (000001)', 100, 'org', 20, 'UKM', 5, 'Keg', 10000, 'OK', 49000, 490000000, null, 'DIAJUKAN', ''],
        ['sub-B', 'kom-004', 'subkomponen', 'B', 'Pemeliharaan Sarpras', null, null, null, null, null, null, null, '', null, null, null, 'DRAFT', ''],
        ['akun-523111', 'sub-B', 'akun', '523111', 'Belanja Pemeliharaan Gedung dan Bangunan', null, null, null, null, null, null, null, '', null, null, null, 'DRAFT', ''],
        ['item-gedung-1', 'akun-523111', 'item', '', 'Pemeliharaan Gedung Kantor [2626 M2 x 196.000] (000029)', 2626, 'M2', null, null, null, null, 2626, 'M2', 196000, 514696000, null, 'FINAL', ''],
    ];

    public function run(): void
    {
        foreach (self::MASTERS as $m) {
            Master::updateOrCreate(['type' => $m[0], 'kode' => $m[1]], ['deskripsi' => $m[2], 'extra' => $m[3]]);
        }

        if (Node::count() > 0) return;

        foreach (self::SEED_NODES as $n) {
            Node::create([
                'key' => $n[0], 'parent_key' => $n[1], 'kind' => $n[2], 'kode' => $n[3], 'uraian' => $n[4],
                'vol1' => $n[5], 'sat1' => $n[6], 'vol2' => $n[7], 'sat2' => $n[8], 'vol3' => $n[9], 'sat3' => $n[10],
                'volume_total' => $n[11], 'satuan_total' => $n[12], 'harga_satuan' => $n[13],
                'jumlah' => $n[14], 'pagu_rkakl' => $n[15], 'status' => $n[16], 'catatan' => $n[17],
            ]);
        }

        AuditLog::create(['node_key' => 'prog-139', 'aksi' => 'SEED', 'dari_status' => null, 'ke_status' => 'DIAJUKAN', 'catatan' => 'Seed awal dari mock FE']);
    }
}
