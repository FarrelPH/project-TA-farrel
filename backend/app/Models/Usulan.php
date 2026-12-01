<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Usulan extends Model
{
    protected $table = 'usulan';
    protected $fillable = ['prodi_id', 'tahun', 'versi', 'status', 'catatan_revisi'];

    public function prodi(): BelongsTo
    {
        return $this->belongsTo(Prodi::class);
    }

    public function kegiatan(): HasMany
    {
        return $this->hasMany(Kegiatan::class);
    }

    public function clusterRuns(): HasMany
    {
        return $this->hasMany(ClusterRun::class);
    }
}
