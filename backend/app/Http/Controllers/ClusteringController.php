<?php

namespace App\Http\Controllers;

use App\Models\ClusterMember;
use App\Models\ClusterRun;
use App\Models\Kegiatan;
use App\Models\SimilarityLog;
use App\Models\Usulan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

// Menjalankan klasterisasi dengan memanggil Python AI service,
// lalu membaca hasil dari PostgreSQL untuk frontend.
class ClusteringController extends Controller
{
    private const PYTHON_URL = 'http://127.0.0.1:8001';

    // Jalankan klasterisasi LINTAS PRODI untuk suatu tahun anggaran.
    // Mengambil kegiatan dari versi terakhir tiap prodi, lalu memanggil Python.
    public function run(Request $request): JsonResponse
    {
        $b = $request->validate([
            'tahun' => 'nullable|integer',
            'threshold' => 'nullable|numeric|min:0|max:1',
        ]);

        $tahun = $b['tahun'] ?? 2026;
        $threshold = $b['threshold'] ?? 0.55;

        // Kumpulkan kegiatan dari versi terakhir tiap prodi untuk tahun ini
        $kegiatan = Kegiatan::whereHas('usulan', function ($q) use ($tahun) {
            $q->where('tahun', $tahun)
              ->whereIn('versi', function ($q2) use ($tahun) {
                  $q2->selectRaw('MAX(versi)')->from('usulan as u2')
                     ->whereColumn('u2.prodi_id', 'usulan.prodi_id')
                     ->where('u2.tahun', $tahun);
              });
        })->get()->map(fn ($k) => [
            'id' => $k->id,
            'kode' => $k->kode,
            'uraian' => $k->uraian,
        ])->values();

        if ($kegiatan->count() < 2) {
            return response()->json(['error' => 'Minimal 2 kegiatan untuk dikelompokkan.'], 400);
        }

        $payload = [
            'usulan_id' => 0,  // lingkup lintas prodi, bukan satu usulan
            'tahun' => $tahun,
            'threshold' => $threshold,
            'kegiatan' => $kegiatan,
        ];

        try {
            $res = Http::timeout(120)->post(self::PYTHON_URL . '/cluster', $payload);
        } catch (\Exception $e) {
            return response()->json([
                'error' => 'AI service tidak terjangkau. Jalankan: cd ai-service && python -m uvicorn main:app --port 8001',
                'detail' => $e->getMessage(),
            ], 502);
        }

        if ($res->failed()) {
            return response()->json(['error' => 'AI service error.', 'detail' => $res->body()], 502);
        }

        return response()->json($res->json());
    }

    // Ambil hasil klaster terakhir (atau run tertentu)
    public function hasil(Request $request): JsonResponse
    {
        $tahun = $request->integer('tahun', 2026);
        $runId = $request->integer('run_id');

        $run = $runId
            ? ClusterRun::find($runId)
            : ClusterRun::where('tahun', $tahun)->orderByDesc('id')->first();

        if (!$run) {
            return response()->json(['data' => null, 'message' => 'Belum ada klaster. Jalankan dulu.']);
        }

        $members = ClusterMember::with('kegiatan')
            ->where('cluster_run_id', $run->id)
            ->get()
            ->groupBy('cluster_label')
            ->map(fn ($group, $label) => [
                'cluster_label' => (int) $label,
                'members' => $group->map(fn ($m) => [
                    'kegiatan_id' => $m->kegiatan_id,
                    'kode' => $m->kegiatan?->kode,
                    'uraian' => $m->kegiatan?->uraian,
                    'score_to_centroid' => round($m->score_to_centroid ?? 0, 4),
                ])->values(),
            ])->values();

        return response()->json(['data' => [
            'run_id' => $run->id,
            'tahun' => $run->tahun,
            'model' => $run->model_name,
            'threshold' => $run->threshold,
            'algorithm' => $run->algorithm,
            'jumlah_cluster' => $run->jumlah_cluster,
            'created_at' => $run->created_at,
            'clusters' => $members,
        ]]);
    }

    // Matriks kemiripan (heatmap) — pasangan dengan skor tertinggi
    public function similarity(Request $request): JsonResponse
    {
        $tahun = $request->integer('tahun', 2026);
        $limit = $request->integer('limit', 20);

        $rows = SimilarityLog::with(['kegiatanA', 'kegiatanB'])
            ->whereHas('usulan', fn ($q) => $q->where('tahun', $tahun))
            ->orderByDesc('score')
            ->limit($limit)
            ->get()
            ->map(fn ($r) => [
                'a_kode' => $r->kegiatanA?->kode,
                'a_uraian' => $r->kegiatanA?->uraian,
                'b_kode' => $r->kegiatanB?->kode,
                'b_uraian' => $r->kegiatanB?->uraian,
                'score' => round($r->score, 4),
            ]);

        return response()->json(['data' => $rows]);
    }

    // Riwayat semua run (untuk bandingkan versi)
    public function riwayat(Request $request): JsonResponse
    {
        $tahun = $request->integer('tahun', 2026);
        $runs = ClusterRun::where('tahun', $tahun)
            ->orderByDesc('id')
            ->get()
            ->map(fn ($r) => [
                'run_id' => $r->id,
                'threshold' => $r->threshold,
                'jumlah_cluster' => $r->jumlah_cluster,
                'model' => $r->model_name,
                'created_at' => $r->created_at,
            ]);

        return response()->json(['data' => $runs]);
    }
}
