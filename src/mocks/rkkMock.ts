import type { LookupRow, RabItem } from '../types';

// Data contoh minimal — hanya 1 program, 1 kegiatan, 1 RO, 1 komponen, 2 sub komponen, 2 akun, 2 item.
// Dilakukan untuk mempermudah input manual saat revisi dospem.

export const MASTER_PROGRAM: LookupRow[] = [
  { kode: "139.03.DK", deskripsi: "Program Pendidikan Tinggi" },
  { kode: "139.03.WA", deskripsi: "Program Dukungan Manajemen" },
];

export const MASTER_KEGIATAN: LookupRow[] = [
  { kode: "7731", deskripsi: "Penyediaan Dana Bantuan Operasional Perguruan Tinggi Negeri Vokasi" },
  { kode: "7732", deskripsi: "Peningkatan Kualitas dan Kapasitas Perguruan Tinggi Vokasi" },
  { kode: "7734", deskripsi: "Dukungan Manajemen dan Pelaksanaan Tugas Teknis Lainnya Ditjen Pendidikan Tinggi" },
];

export const MASTER_KRO: LookupRow[] = [
  { kode: "7731.BEI", deskripsi: "Bantuan Lembaga" },
  { kode: "7732.CAA", deskripsi: "Sarana Bidang Pendidikan" },
  { kode: "7732.CBJ", deskripsi: "Prasarana Bidang Pendidikan Tinggi" },
  { kode: "7732.DBA", deskripsi: "Pendidikan Tinggi" },
  { kode: "7734.EBA", deskripsi: "Layanan Dukungan Manajemen Internal" },
];

export const MASTER_RO: LookupRow[] = [
  { kode: "7731.BEI.001", deskripsi: "PT Vokasi penerima Dukungan Operasional (BOPTN Vokasi) [Kerangka Pelayanan Umum 9%]" },
  { kode: "7731.BEI.002", deskripsi: "PT Vokasi penerima Dukungan Layanan Pembelajaran (BOPTN Vokasi) [Kerangka Pelayanan Umum 9%]" },
  { kode: "7732.CAA.002", deskripsi: "Sarana Pendukung Perkantoran (PNBP/BLU Vokasi) [Kerangka Investasi Fisik 6%]" },
  { kode: "7732.CBJ.001", deskripsi: "Prasarana Pendukung Pembelajaran (PNBP/BLU Vokasi) [Kerangka Investasi Fisik 6%]" },
  { kode: "7732.DBA.001", deskripsi: "Layanan Pendidikan (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]" },
  { kode: "7732.DBA.002", deskripsi: "Dukungan Operasional Pembelajaran (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]" },
  { kode: "7732.DBA.003", deskripsi: "Penelitian dan Pengabdian Masyarakat (PNBP/BLU) [Kerangka Investasi SDM dan Sosial Ekonomi 9%]" },
  { kode: "7734.EBA.994", deskripsi: "Layanan Perkantoran [Administrasi Pemerintahan Internal K/L 9%]" },
  { kode: "7734.EBA.Z07", deskripsi: "Layanan BMN [Administrasi Pemerintahan Internal K/L 9%]" },
];

export const MASTER_KOMPONEN: LookupRow[] = [
  { kode: "004", deskripsi: "Dukungan Operasional Penyelenggaraan Pendidikan" },
  { kode: "051", deskripsi: "Pengadaan Sarana Pendukung Perkantoran" },
  { kode: "053", deskripsi: "Penyelenggaraan Layanan Pendidikan Perguruan Tinggi" },
  { kode: "054", deskripsi: "Penyelenggaraan Dukungan Layanan Pembelajaran" },
  { kode: "052", deskripsi: "Pengabdian Kepada Masyarakat" },
  { kode: "001", deskripsi: "Gaji dan Tunjangan" },
  { kode: "002", deskripsi: "Operasional dan Pemeliharaan Kantor" },
];

export const MASTER_SUB_KOMPONEN: LookupRow[] = [
  { kode: "A", deskripsi: "Tenaga Dasar [0000 - Pusat]" },
  { kode: "B", deskripsi: "Pemeliharaan Sarpras [0000 - Pusat]" },
  { kode: "C", deskripsi: "Langganan Daya dan Jasa BOPT [0000 - Pusat]" },
  { kode: "D", deskripsi: "PSDKU Sumenep [0000 - Pusat]" },
  { kode: "E", deskripsi: "Pengadaan Bahan Praktikum [0000 - Pusat]" },
  { kode: "F", deskripsi: "Pemberian Beasiswa [0000 - Pusat]" },
  { kode: "G", deskripsi: "Wisuda dan Yudisium [0000 - Pusat]" },
  { kode: "H", deskripsi: "Honorarium Kelebihan Jam Mengajar [0000 - Pusat]" },
  { kode: "AA", deskripsi: "Kuliah Umum [0000 - Pusat]" },
  { kode: "AB", deskripsi: "Pengembangan Pembelajaran dan Penjaminan Mutu [0000 - Pusat]" },
  { kode: "AC", deskripsi: "Kegiatan UPT Bahasa [0000 - Pusat]" },
  { kode: "AD", deskripsi: "Pengembangan Mutu SDM Tenaga Pendidik [0000 - Pusat]" },
  { kode: "AE", deskripsi: "Kegiatan Program Studi [0000 - Pusat]" },
  { kode: "BA", deskripsi: "Honorarium Tugas Tambahan [0000 - Pusat]" },
  { kode: "CA", deskripsi: "Kegiatan Kemahasiswaan [0000 - Pusat]" },
  { kode: "CB", deskripsi: "Program Pembinaan Penalaran, Kreatifitas, dan Wirausaha 0000 - Pusat [0000 - Pusat]" },
  { kode: "DA", deskripsi: "Operasional Kerjasama [0000 - Pusat]" },
  { kode: "DB", deskripsi: "Kegiatan Unit Urusan Internasional [0000 - Pusat]" },
  { kode: "I", deskripsi: "LANGANAN DAYA DAN JASA [0000 - Pusat]" },
];

export const MASTER_AKUN: LookupRow[] = [
  { kode: "521111", deskripsi: "Belanja Keperluan Perkantoran" },
  { kode: "523111", deskripsi: "Belanja Pemeliharaan Gedung dan Bangunan" },
  { kode: "523121", deskripsi: "Belanja Pemeliharaan Peralatan dan Mesin" },
  { kode: "522111", deskripsi: "Belanja Langganan Listrik" },
  { kode: "521211", deskripsi: "Belanja Bahan" },
  { kode: "521219", deskripsi: "Belanja Barang Non Operasional Lainnya" },
  { kode: "522151", deskripsi: "Belanja Jasa Profesi" },
  { kode: "524111", deskripsi: "Belanja Perjalanan Dinas Biasa" },
  { kode: "524113", deskripsi: "Belanja Perjalanan Dinas Dalam Kota" },
  { kode: "522141", deskripsi: "Belanja Sewa" },
  { kode: "537112", deskripsi: "Belanja Modal Peralatan dan Mesin - BLU" },
  { kode: "537113", deskripsi: "Belanja Modal Gedung dan Bangunan - BLU" },
  { kode: "525114", deskripsi: "Belanja Pemeliharaan" },
  { kode: "525112", deskripsi: "Belanja Barang" },
  { kode: "525113", deskripsi: "Belanja Jasa" },
  { kode: "525115", deskripsi: "Belanja Perjalanan" },
  { kode: "525121", deskripsi: "Belanja Barang Persediaan Barang Konsumsi - BLU" },
  { kode: "525119", deskripsi: "Belanja Penyediaan Barang dan Jasa BLU Lainnya" },
  { kode: "511111", deskripsi: "Belanja Gaji Pokok PNS" },
  { kode: "511119", deskripsi: "Belanja Pembulatan Gaji PNS" },
  { kode: "511121", deskripsi: "Belanja Tunj. Suami/Istri PNS" },
  { kode: "511122", deskripsi: "Belanja Tunj. Anak PNS" },
  { kode: "511123", deskripsi: "Belanja Tunj. Struktural PNS" },
  { kode: "511124", deskripsi: "Belanja Tunj. Fungsional PNS" },
  { kode: "511125", deskripsi: "Belanja Tunj. PPh PNS" },
  { kode: "511126", deskripsi: "Belanja Tunj. Beras PNS" },
  { kode: "511129", deskripsi: "Belanja Uang Makan PNS" },
  { kode: "511137", deskripsi: "Belanja Tunj. Tugas Belajar Tenaga Pengajar Biasa pada PT untuk mengikuti pendidikan Pasca Sarjana PNS" },
  { kode: "511151", deskripsi: "Belanja Tunjangan Umum PNS" },
  { kode: "511153", deskripsi: "Belanja Tunjangan Profesi Dosen" },
  { kode: "511154", deskripsi: "Belanja Tunjangan Kehormatan Profesor" },
  { kode: "512211", deskripsi: "Belanja Uang Lembur" },
  { kode: "512411", deskripsi: "Belanja Pegawai (Tunjangan Khusus/Kegiatan/Kinerja)" },
  { kode: "511611", deskripsi: "Belanja Gaji Pokok PPPK" },
  { kode: "511619", deskripsi: "Belanja Pembulatan Gaji PPPK" },
  { kode: "511621", deskripsi: "Belanja Tunjangan Suami/Istri PPPK" },
  { kode: "511622", deskripsi: "Belanja Tunjangan Anak PPPK" },
  { kode: "511624", deskripsi: "Belanja Tunjangan Fungsional PPPK" },
  { kode: "511625", deskripsi: "Belanja Tunjangan Beras PPPK" },
  { kode: "511628", deskripsi: "Belanja Uang Makan PPPK" },
  { kode: "512212", deskripsi: "Belanja Uang Lembur PPPK" },
  { kode: "512414", deskripsi: "Belanja Pegawai Tunjangan Khusus/Kegiatan/Kinerja PPPK" },
  { kode: "521115", deskripsi: "Belanja Honor Operasional Satuan Kerja" },
  { kode: "521811", deskripsi: "Belanja Barang Persediaan Barang Konsumsi" },
  { kode: "522112", deskripsi: "Belanja Langganan Telepon" },
  { kode: "522113", deskripsi: "Belanja Langganan Air" },
];

export const MASTER_LOKASI: LookupRow[] = [
  { kode: '16.51', deskripsi: 'KOTA SURABAYA', extra: 'Jawa Timur' },
  { kode: '16.78', deskripsi: 'KAB. LAMONGAN', extra: 'Jawa Timur' },
  { kode: '16.29', deskripsi: 'KAB. SUMENEP', extra: 'Jawa Timur' },
  { kode: '16.01', deskripsi: 'KAB. BANYUWANGI', extra: 'Jawa Timur' },
  { kode: '16.73', deskripsi: 'KOTA MALANG', extra: 'Jawa Timur' },
];

// Data contoh minimal item RAB (hanya 2 item, user bisa input manual via form di bawah)
export const RUH_TREE: RabItem[] = [
  {
    key: 'prog-139',
    kode: '139.03.DK',
    uraian: 'Program Pendidikan Tinggi',
    volumeTotal: null,
    satuanTotal: '',
    hargaSatuan: null,
    jumlah: 122035064000,
    paguRkakl: 122035064000,
    status: 'DIAJUKAN',
    kind: 'program',
    children: [
      {
        key: 'keg-7731',
        kode: '7731',
        uraian: 'Penyediaan Dana Bantuan Operasional PTN Vokasi',
        volumeTotal: null,
        satuanTotal: '',
        hargaSatuan: null,
        status: 'DIAJUKAN',
        kind: 'kegiatan',
        children: [
          {
            key: 'kro-bei',
            kode: '7731.BEI',
            uraian: 'Bantuan Lembaga',
            vol1: 1,
            sat1: 'Lembaga',
            volumeTotal: 1,
            satuanTotal: 'Lembaga',
            hargaSatuan: null,
            status: 'DIAJUKAN',
            kind: 'kro',
            children: [
              {
                key: 'ro-001',
                kode: '7731.BEI.001',
                uraian: 'PT Vokasi penerima Dukungan Operasional (BOPTN Vokasi)',
                vol1: 1,
                sat1: 'Lembaga',
                volumeTotal: 1,
                satuanTotal: 'Lembaga',
                hargaSatuan: null,
                status: 'DIAJUKAN',
                kind: 'ro',
                children: [
                  {
                    key: 'kom-004',
                    kode: '004',
                    uraian: 'Dukungan Operasional Penyelenggaraan Pendidikan',
                    volumeTotal: null,
                    satuanTotal: '',
                    hargaSatuan: null,
                    status: 'DIAJUKAN',
                    kind: 'komponen',
                    children: [
                      {
                        key: 'sub-A',
                        kode: 'A',
                        uraian: 'Tenaga Dasar',
                        volumeTotal: null,
                        satuanTotal: '',
                        hargaSatuan: null,
                        kind: 'subkomponen',
                        children: [
                          {
                            key: 'akun-521111-a',
                            kode: '521111',
                            uraian: 'Belanja Keperluan Perkantoran',
                            volumeTotal: null,
                            satuanTotal: '',
                            hargaSatuan: null,
                            kind: 'akun',
                            children: [
                              {
                                key: 'item-honor-1',
                                kode: '',
                                uraian: 'Honorarium Tenaga Dasar (Kebersihan, Taman, Parkir) [120 org x 13 bln] (000028)',
                                vol1: 120,
                                sat1: 'org',
                                vol2: 13,
                                sat2: 'bln',
                                volumeTotal: 1560,
                                satuanTotal: 'OB',
                                hargaSatuan: 3862500,
                                jumlah: 6025500000,
                                status: 'DRAFT',
                                kind: 'item',
                              },
                            ],
                          },
                          {
                            key: 'akun-521211-b',
                            kode: '521211',
                            uraian: 'Belanja Bahan',
                            volumeTotal: null,
                            satuanTotal: '',
                            hargaSatuan: null,
                            kind: 'akun',
                            children: [
                              {
                                key: 'item-makan-1',
                                kode: '',
                                uraian: 'Makan Rapat Biasa [100 org x 20 UKM x 5 Keg] (000001)',
                                vol1: 100,
                                sat1: 'org',
                                vol2: 20,
                                sat2: 'UKM',
                                vol3: 5,
                                sat3: 'Keg',
                                volumeTotal: 10000,
                                satuanTotal: 'OK',
                                hargaSatuan: 49000,
                                jumlah: 490000000,
                                status: 'DIAJUKAN',
                                kind: 'item',
                              },
                            ],
                          },
                        ],
                      },
                      {
                        key: 'sub-B',
                        kode: 'B',
                        uraian: 'Pemeliharaan Sarpras',
                        volumeTotal: null,
                        satuanTotal: '',
                        hargaSatuan: null,
                        kind: 'subkomponen',
                        children: [
                          {
                            key: 'akun-523111',
                            kode: '523111',
                            uraian: 'Belanja Pemeliharaan Gedung dan Bangunan',
                            volumeTotal: null,
                            satuanTotal: '',
                            hargaSatuan: null,
                            kind: 'akun',
                            children: [
                              {
                                key: 'item-gedung-1',
                                kode: '',
                                uraian: 'Pemeliharaan Gedung Kantor [2626 M2 x 196.000] (000029)',
                                vol1: 2626,
                                sat1: 'M2',
                                volumeTotal: 2626,
                                satuanTotal: 'M2',
                                hargaSatuan: 196000,
                                jumlah: 514696000,
                                status: 'FINAL',
                                kind: 'item',
                              },
                            ],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export function flattenItems(tree: RabItem[]): RabItem[] {
  const out: RabItem[] = [];
  const walk = (nodes: RabItem[]) => {
    for (const n of nodes) {
      out.push(n);
      if (n.children) walk(n.children);
    }
  };
  walk(tree);
  return out;
}