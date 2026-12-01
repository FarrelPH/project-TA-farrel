<?php

namespace Database\Seeders;

use App\Models\Kegiatan;
use App\Models\Prodi;
use App\Models\Usulan;
use Illuminate\Database\Seeder;

// 17 kegiatan RKAKL dari sheet RKK_vRKAKL — bahan uji clustering TA.
class KegiatanSeeder extends Seeder
{
    private const DATA = [
        // [prodi_kode, prodi_nama, tahun, versi, kegiatan_kode, uraian, pagu]
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.a', 'Modul Ajar Project Based Learning (PBL)', 0],
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.b', 'Pelatihan Sertifikasi Dosen (Bogor, Jawa Barat)', 23057000],
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.c', 'Kuliah Tamu dari Praktisi Industri', 3550000],
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.d', 'Kunjungan Industri', 28776000],
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.e', 'Penyusunan Dokumen Revisi Kurikulum', 5000000],
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.f', 'Pembuatan RPS dan Rubrik Kurikulum Baru', 11400000],
        ['G1', 'Program Studi Teknik Mekatronika', 2026, 1, 'G1.g', 'FGD Manajemen Lab dan Penyusunan Perangkat Standar Lab', 5320000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.a', 'FGD', 4450000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.a.1', 'FGD (Penguatan dengan Alumni)', 4450000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.b', 'Pelatihan/ Sertifikasi ke luar kota', 28270000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.b.1', 'Pelatihan Sertifikasi Dosen', 28270000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.c', 'Judul Kegiatan', 6590000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.c.1', 'Kuliah Tamu dari Praktisi Industri', 6590000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.d', 'Peningkatan Jejaring', 32255000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.d.1', 'Kunjungan Industri (Peningkatan Kurikulum) ke Jawa Tengah', 13342000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.d.2', 'Kunjungan Industri (Peningkatan Kurikulum) ke Jawa Timur', 13534000],
        ['G2', 'Program Studi Sarjana Terapan Sistem Pembangkit Energi', 2026, 1, 'G2.d.3', 'Pengenalan Program Studi dan Workshop di Sekolah Jatim 1', 5379000],
    ];

    public function run(): void
    {
        if (Kegiatan::count() > 0) return;

        $usulanCache = [];

        foreach (self::DATA as $row) {
            [$prodiKode, $prodiNama, $tahun, $versi, $kegKode, $uraian, $pagu] = $row;

            $prodi = Prodi::firstOrCreate(['kode' => $prodiKode], ['nama' => $prodiNama]);

            $usulanKey = "{$prodi->id}-{$tahun}-{$versi}";
            if (!isset($usulanCache[$usulanKey])) {
                $usulanCache[$usulanKey] = Usulan::firstOrCreate(
                    ['prodi_id' => $prodi->id, 'tahun' => $tahun, 'versi' => $versi],
                    ['status' => 'DRAFT', 'catatan_revisi' => '']
                );
            }

            Kegiatan::create([
                'usulan_id' => $usulanCache[$usulanKey]->id,
                'kode' => $kegKode,
                'uraian' => $uraian,
                'pagu' => $pagu,
            ]);
        }
    }
}
