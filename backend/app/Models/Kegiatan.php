<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Kegiatan extends Model
{
    protected $table = 'kegiatan';
    protected $fillable = ['usulan_id', 'kode', 'uraian', 'pagu'];

    public function usulan(): BelongsTo
    {
        return $this->belongsTo(Usulan::class);
    }

    public function embeddings()
    {
        return $this->hasMany(Embedding::class);
    }
}
