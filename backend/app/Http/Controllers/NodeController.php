<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Master;
use App\Models\Node;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NodeController extends Controller
{
    // Urutan level hierarki RKK
    private const KIND_ORDER = ['program', 'kegiatan', 'kro', 'ro', 'komponen', 'subkomponen', 'akun', 'item'];

    // Alur status resmi (sama dengan ALLOWED di server/db.js)
    private const ALLOWED = [
        'DRAFT' => ['DIAJUKAN', 'DITOLAK'],
        'DIAJUKAN' => ['SPISETUJU', 'FINAL', 'DITOLAK', 'DRAFT'],
        'SPISETUJU' => ['FINAL', 'DITOLAK', 'DRAFT'],
        'DITOLAK' => ['DRAFT'],
        'FINAL' => ['DRAFT'],
    ];

    public function index(): JsonResponse
    {
        $rows = Node::all()->map(fn ($n) => $this->toCamel($n))->values();
        return response()->json(['data' => $rows]);
    }

    public function store(Request $request): JsonResponse
    {
        $b = $request->all();
        if (!isset($b['uraian']) || strlen(trim($b['uraian'])) < 4) {
            return response()->json(['error' => 'Uraian minimal 4 karakter.'], 400);
        }

        $parent = null;
        $kind = $b['kind'] ?? null;
        $kode = $b['kode'] ?? '';

        if (!empty($b['parentKey'])) {
            $parent = Node::find($b['parentKey']);
            if (!$parent) return response()->json(['error' => 'Induk tidak ditemukan.'], 404);
            $kind = $kind ?: $this->nextKind($parent->kind);
            if (!$kind) return response()->json(['error' => 'Item RAB sudah level paling dalam.'], 400);
            if (!$kode && $kind !== 'item') {
                $kode = $this->nextChildKode($parent->kode, $parent->children()->pluck('kode')->all());
            }
        } elseif (!$kind) {
            return response()->json(['error' => 'parentKey / kind wajib diisi.'], 400);
        }

        $key = $b['key'] ?? $kind . '-' . dechex(time() . mt_rand(1000, 9999));

        $node = Node::create([
            'key' => $key,
            'parent_key' => $parent?->key,
            'kind' => $kind,
            'kode' => $kode,
            'uraian' => trim($b['uraian']),
            'vol1' => $b['vol1'] ?? $b['volumeTotal'] ?? null,
            'sat1' => $b['sat1'] ?? null,
            'vol2' => $b['vol2'] ?? null,
            'sat2' => $b['sat2'] ?? null,
            'vol3' => $b['vol3'] ?? null,
            'sat3' => $b['sat3'] ?? null,
            'volume_total' => $b['volumeTotal'] ?? $b['vol1'] ?? null,
            'satuan_total' => $b['satuanTotal'] ?? $b['sat1'] ?? '',
            'harga_satuan' => $b['hargaSatuan'] ?? null,
            'jumlah' => $b['jumlah'] ?? 0,
            'pagu_rkakl' => $b['paguRkakl'] ?? null,
            'status' => $b['status'] ?? 'DRAFT',
            'catatan' => $b['catatan'] ?? '',
            'fungsi' => $b['fungsi'] ?? null,
            'sub_fungsi' => $b['subFungsi'] ?? null,
            'kewenangan' => $b['kewenangan'] ?? null,
            'lokasi' => $b['lokasi'] ?? null,
            'kode_ib' => $b['kodeIb'] ?? null,
            'flag_manual' => !empty($b['flagManual']),
            'flag_auto' => ($b['flagAuto'] ?? true) !== false,
            'jenis_biaya' => $b['jenisBiaya'] ?? null,
            'sifat_biaya' => $b['sifatBiaya'] ?? null,
        ]);

        $this->logAudit($key, 'CREATE', null, $node->status, $b['catatan'] ?? '');
        return response()->json(['data' => $this->toCamel($node)], 201);
    }

    public function update(Request $request, string $key): JsonResponse
    {
        $key = urldecode($key);
        $cur = Node::find($key);
        if (!$cur) return response()->json(['error' => 'Data tidak ditemukan.'], 404);

        $b = $request->all();
        $dari = $cur->status;
        $ke = $b['status'] ?? $dari;

        if ($ke !== $dari) {
            $ok = in_array($ke, self::ALLOWED[$dari] ?? []);
            if (!$ok) {
                $boleh = implode(', ', self::ALLOWED[$dari] ?? []) ?: '-';
                return response()->json(['error' => "Alur {$dari} -> {$ke} tidak diizinkan. Boleh: {$boleh}"], 400);
            }
            if (($ke === 'DITOLAK' || $ke === 'DRAFT') && !($b['catatan'] ?? $cur->catatan)) {
                return response()->json(['error' => 'Catatan koreksi wajib diisi saat menolak / mengembalikan ke DRAFT.'], 400);
            }
        }

        $cur->update([
            'uraian' => $b['uraian'] ?? $cur->uraian,
            'kode' => $b['kode'] ?? $cur->kode,
            'vol1' => $b['vol1'] ?? $cur->vol1,
            'sat1' => $b['sat1'] ?? $cur->sat1,
            'vol2' => $b['vol2'] ?? $cur->vol2,
            'sat2' => $b['sat2'] ?? $cur->sat2,
            'vol3' => $b['vol3'] ?? $cur->vol3,
            'sat3' => $b['sat3'] ?? $cur->sat3,
            'volume_total' => $b['volumeTotal'] ?? $cur->volume_total,
            'satuan_total' => $b['satuanTotal'] ?? $cur->satuan_total,
            'harga_satuan' => $b['hargaSatuan'] ?? $cur->harga_satuan,
            'jumlah' => $b['jumlah'] ?? $cur->jumlah,
            'pagu_rkakl' => $b['paguRkakl'] ?? $cur->pagu_rkakl,
            'status' => $ke,
            'catatan' => $b['catatan'] ?? $cur->catatan,
            'fungsi' => $b['fungsi'] ?? $cur->fungsi,
            'sub_fungsi' => $b['subFungsi'] ?? $cur->sub_fungsi,
            'kewenangan' => $b['kewenangan'] ?? $cur->kewenangan,
            'lokasi' => $b['lokasi'] ?? $cur->lokasi,
            'kode_ib' => $b['kodeIb'] ?? $cur->kode_ib,
            'flag_manual' => array_key_exists('flagManual', $b) ? (bool) $b['flagManual'] : $cur->flag_manual,
            'flag_auto' => array_key_exists('flagAuto', $b) ? (bool) $b['flagAuto'] : $cur->flag_auto,
            'jenis_biaya' => $b['jenisBiaya'] ?? $cur->jenis_biaya,
            'sifat_biaya' => $b['sifatBiaya'] ?? $cur->sifat_biaya,
        ]);

        $this->logAudit($key, $ke !== $dari ? 'STATUS' : 'UPDATE', $ke !== $dari ? $dari : null, $ke !== $dari ? $ke : null, $b['catatan'] ?? '');
        return response()->json(['data' => $this->toCamel($cur->fresh())]);
    }

    public function updateStatus(Request $request, string $key): JsonResponse
    {
        $key = urldecode($key);
        $cur = Node::find($key);
        if (!$cur) return response()->json(['error' => 'Data tidak ditemukan.'], 404);

        $b = $request->all();
        $ke = $b['status'] ?? null;
        if (!$ke) return response()->json(['error' => 'Field status wajib.'], 400);

        $ok = in_array($ke, self::ALLOWED[$cur->status] ?? []);
        if (!$ok) {
            $boleh = implode(', ', self::ALLOWED[$cur->status] ?? []) ?: '-';
            return response()->json(['error' => "Alur {$cur->status} -> {$ke} tidak diizinkan. Boleh: {$boleh}"], 400);
        }
        if (($ke === 'DITOLAK' || ($ke === 'DRAFT' && $cur->status !== 'DRAFT')) && !trim($b['catatan'] ?? '')) {
            return response()->json(['error' => 'Catatan koreksi wajib diisi.'], 400);
        }

        $catatan = trim($b['catatan'] ?? '');
        $cur->update(['status' => $ke, 'catatan' => $catatan]);
        $this->logAudit($key, 'KOREKSI', $cur->getOriginal('status'), $ke, $catatan);
        return response()->json(['data' => $this->toCamel($cur->fresh())]);
    }

    public function destroy(string $key): JsonResponse
    {
        $key = urldecode($key);
        $cur = Node::find($key);
        if (!$cur) return response()->json(['error' => 'Data tidak ditemukan.'], 404);

        $keys = $this->descKeys($key);
        $count = count($keys);
        // Hapus dari daun ke akar supaya FK cascade tidak bermasalah
        foreach (array_reverse($keys) as $k) {
            Node::where('key', $k)->delete();
        }
        $this->logAudit($key, 'DELETE', $cur->status, null, "{$cur->kode} — {$cur->uraian} (+" . ($count - 1) . " turunan)");
        return response()->json(['ok' => true, 'deleted' => $count]);
    }

    public function audit(Request $request): JsonResponse
    {
        $q = AuditLog::query()->orderByDesc('id')->limit(200);
        if ($request->filled('nodeKey')) $q->where('node_key', $request->nodeKey);
        return response()->json(['data' => $q->get()]);
    }

    public function masters(Request $request): JsonResponse
    {
        $q = Master::query()->orderBy('type')->orderBy('kode');
        if ($request->filled('type')) $q->where('type', $request->type);
        $rows = $request->filled('type')
            ? $q->get(['kode', 'deskripsi', 'extra'])
            : $q->get(['type', 'kode', 'deskripsi', 'extra']);
        return response()->json(['data' => $rows]);
    }

    public function health(): JsonResponse
    {
        return response()->json(['ok' => true, 'nodes' => Node::count(), 'db' => 'pgsql']);
    }

    public function reset(): JsonResponse
    {
        DB::transaction(function () {
            AuditLog::truncate();
            Node::truncate();
            // Panggil seeder ulang
            (new \Database\Seeders\RkkSeeder())->run();
        });
        return response()->json(['ok' => true]);
    }

    // ---- helper ----

    private function nextKind(string $kind): ?string
    {
        $i = array_search($kind, self::KIND_ORDER);
        return ($i !== false && $i < count(self::KIND_ORDER) - 1) ? self::KIND_ORDER[$i + 1] : null;
    }

    private function nextChildKode(string $parentKode, array $existing): string
    {
        $prefix = $parentKode ? $parentKode . '.' : '';
        $max = 0;
        foreach ($existing as $k) {
            if (!str_starts_with($k, $prefix)) continue;
            $tail = substr($k, strlen($prefix));
            if (!preg_match('/^0\d{1,2}$/', $tail)) continue;
            $n = (int) $tail;
            if ($n > $max) $max = $n;
        }
        return $prefix . str_pad((string) ($max + 1), 3, '0', STR_PAD_LEFT);
    }

    private function descKeys(string $rootKey): array
    {
        $out = [$rootKey];
        $queue = [$rootKey];
        while ($queue) {
            $p = array_pop($queue);
            $kids = Node::where('parent_key', $p)->pluck('key')->all();
            foreach ($kids as $k) {
                $out[] = $k;
                $queue[] = $k;
            }
        }
        return $out;
    }

    private function logAudit(string $nodeKey, string $aksi, ?string $dari, ?string $ke, string $catatan = ''): void
    {
        AuditLog::create([
            'node_key' => $nodeKey,
            'aksi' => $aksi,
            'dari_status' => $dari,
            'ke_status' => $ke,
            'catatan' => $catatan,
            'created_at' => now(),
        ]);
    }

    // Konversi model -> camelCase untuk frontend (selaras src/types.ts)
    private function toCamel(Node $r): array
    {
        return [
            'key' => $r->key,
            'parentKey' => $r->parent_key,
            'kind' => $r->kind,
            'kode' => $r->kode ?? '',
            'uraian' => $r->uraian,
            'vol1' => $r->vol1, 'sat1' => $r->sat1 ?? '',
            'vol2' => $r->vol2, 'sat2' => $r->sat2 ?? '',
            'vol3' => $r->vol3, 'sat3' => $r->sat3 ?? '',
            'volumeTotal' => $r->volume_total,
            'satuanTotal' => $r->satuan_total ?? '',
            'hargaSatuan' => $r->harga_satuan,
            'jumlah' => $r->jumlah,
            'paguRkakl' => $r->pagu_rkakl,
            'status' => $r->status,
            'catatan' => $r->catatan ?? '',
            'fungsi' => $r->fungsi ?? '',
            'subFungsi' => $r->sub_fungsi ?? '',
            'kewenangan' => $r->kewenangan ?? '',
            'lokasi' => $r->lokasi ?? '',
            'kodeIb' => $r->kode_ib ?? '',
            'flagManual' => (bool) $r->flag_manual,
            'flagAuto' => $r->flag_auto == null ? true : (bool) $r->flag_auto,
            'jenisBiaya' => $r->jenis_biaya ?? '',
            'sifatBiaya' => $r->sifat_biaya ?? '',
        ];
    }
}
