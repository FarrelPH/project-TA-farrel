<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClusterMember extends Model
{
    protected $table = 'cluster_members';
    protected $fillable = ['cluster_run_id', 'cluster_label', 'kegiatan_id', 'score_to_centroid'];
    protected $casts = ['score_to_centroid' => 'float'];

    public function clusterRun(): BelongsTo
    {
        return $this->belongsTo(ClusterRun::class);
    }

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class);
    }
}
