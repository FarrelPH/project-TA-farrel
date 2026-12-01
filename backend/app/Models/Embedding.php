<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Embedding extends Model
{
    protected $table = 'embeddings';
    protected $fillable = ['kegiatan_id', 'model_name', 'vector'];
    protected $casts = ['vector' => 'array'];

    public function kegiatan(): BelongsTo
    {
        return $this->belongsTo(Kegiatan::class);
    }
}
