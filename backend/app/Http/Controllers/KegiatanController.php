<?php

namespace App\Http\Controllers;

use App\Models\Kegiatan;
use App\Models\Prodi;
use App\Models\Usulan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

// CRUD kegiatan RKAKL + versioning revisi (Revisi 1, 2, 3... tidak menimpa).
class KegiatanController extends Controller
{
    // Daftar semua prodi + usulan versi terakhir + kegiatannya
    public function index(Request $request): JsonResponse
    {
        $tahun = $request->integer('tahun', 2026);
        $prodi = Prodi::with(['usulan' => fn ($q) => $q->where('tahun', $tahun)->orderByDesc('versi')])
            ->with('usulan.kegiatan')
            ->orderBy('kode')
            ->get();

        $out = $prodi->map(function ($p) use ($tahun) {
            $usulanTerakhir = $p->usulan->first();
            return [
                'kode' => $p->kode,
                'nama' => $p->nama,
                'versi' => $usulanTerakhir?->versi ?? 1,
                'status' => $usulanTerakhir?->status ?? 'DRAFT',
                'kegiatan' => $usulanTerakhir?->kegiatan->map(fn ($k) => [
                    'id' => $k->id,
                    'kode' => $k->kode,
                    'uraian' => $k->uraian,
                    'pagu' => $k->pagu,
                ])->values() ?? [],
            ];
        });

        return response()->json(['data' => $out, 'tahun' => $tahun]);
    }

    // Riwayat versi suatu prodi
    public function versi(string $prodiKode): JsonResponse
    {
        $prodi = Prodi::where('kode', $prodiKode)->firstOrFail();
        $usulan = Usulan::with('kegiatan')
            ->where('prodi_id', $prodi->id)
            ->orderBy('versi')
            ->get()
            ->map(fn ($u) => [
                'versi' => $u->versi,
                'status' => $u->status,
                'catatan_revisi' => $u->catatan_revisi,
                'created_at' => $u->created_at,
                'kegiatan_count' => $u->kegiatan->count(),
            ]);

        return response()->json(['data' => $usulan]);
    }

    // Tambah / ubah kegiatan di versi aktif
    public function store(Request $request): JsonResponse
    {
        $b = $request->validate([
            'prodi_kode' => 'required|string',
            'kode' => 'required|string|max:20',
            'uraian' => 'required|string|min:4',
            'pagu' => 'nullable|numeric|min:0',
            'tahun' => 'nullable|integer',
            'versi' => 'nullable|integer|min:1',
        ]);

        $prodi = Prodi::firstOrCreate(['kode' => $b['prodi_kode']], ['nama' => $b['prodi_kode']]);
        $tahun = $b['tahun'] ?? 2026;
        $versi = $b['versi'] ?? Usulan::where('prodi_id', $prodi->id)->where('tahun', $tahun)->max('versi') ?? 1;

        $usulan = Usulan::firstOrCreate(
            ['prodi_id' => $prodi->id, 'tahun' => $tahun, 'versi' => $versi],
            ['status' => 'DRAFT']
        );

        $keg = Kegiatan::updateOrCreate(
            ['usulan_id' => $usulan->id, 'kode' => $b['kode']],
            ['uraian' => $b['uraian'], 'pagu' => $b['pagu'] ?? 0]
        );

        return response()->json(['data' => $keg], 201);
    }

    // Buat versi revisi baru — SALIN kegiatan versi sebelumnya (tidak menimpa!)
    public function buatRevisi(Request $request): JsonResponse
    {
        $b = $request->validate([
            'prodi_kode' => 'required|string',
            'tahun' => 'nullable|integer',
            'catatan_revisi' => 'nullable|string|max:255',
        ]);

        $prodi = Prodi::where('kode', $b['prodi_kode'])->firstOrFail();
        $tahun = $b['tahun'] ?? 2026;
        $versiSekarang = Usulan::where('prodi_id', $prodi->id)->where('tahun', $tahun)->max('versi') ?? 0;
        $versiBaru = $versiSekarang + 1;

        $usulanBaru = Usulan::create([
            'prodi_id' => $prodi->id,
            'tahun' => $tahun,
            'versi' => $versiBaru,
            'status' => 'DRAFT',
            'catatan_revisi' => $b['catatan_revisi'] ?? "Revisi {$versiBaru}",
        ]);

        // Salin semua kegiatan dari versi sebelumnya
        if ($versiSekarang > 0) {
            $usulanLama = Usulan::where('prodi_id', $prodi->id)->where('tahun', $tahun)->where('versi', $versiSekarang)->first();
            if ($usulanLama) {
                foreach ($usulanLama->kegiatan as $k) {
                    Kegiatan::create([
                        'usulan_id' => $usulanBaru->id,
                        'kode' => $k->kode,
                        'uraian' => $k->uraian,
                        'pagu' => $k->pagu,
                    ]);
                }
            }
        }

        return response()->json(['data' => $usulanBaru->load('kegiatan')], 201);
    }

    // Hapus kegiatan
    public function destroy(int $id): JsonResponse
    {
        $k = Kegiatan::findOrFail($id);
        $k->delete();
        return response()->json(['ok' => true]);
    }
}
