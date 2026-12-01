<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Prodi extends Model
{
    protected $table = 'prodi';
    protected $fillable = ['kode', 'nama'];

    public function usulan(): HasMany
    {
        return $this->hasMany(Usulan::class);
    }
}
