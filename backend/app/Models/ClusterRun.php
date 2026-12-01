<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ClusterRun extends Model
{
    protected $table = 'cluster_runs';
    public $timestamps = false;
    protected $fillable = ['usulan_id', 'model_name', 'threshold', 'algorithm', 'jumlah_cluster', 'created_at'];

    public function usulan(): BelongsTo
    {
        return $this->belongsTo(Usulan::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(ClusterMember::class);
    }
}
