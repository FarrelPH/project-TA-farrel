<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Master extends Model
{
    protected $table = 'masters';
    public $incrementing = false;
    protected $primaryKey = null;
    public $timestamps = false;
    protected $fillable = ['type', 'kode', 'deskripsi', 'extra'];
}
