<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SimilarityLog extends Model
{
    protected $table = 'similarity_logs';
    public $timestamps = false;
    protected $fillable = ['usulan_id', 'kegiatan_a_id', 'kegiatan_b_id', 'score', 'model_name', 'created_at'];
    protected $casts = ['score' => 'float'];

    public function kegiatanA(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class, 'kegiatan_a_id');
    }

    public function kegiatanB(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class, 'kegiatan_b_id');
    }
}
