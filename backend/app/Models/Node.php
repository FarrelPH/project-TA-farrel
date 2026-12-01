<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Node extends Model
{
    protected $table = 'nodes';
    public $incrementing = false;
    protected $primaryKey = 'key';
    protected $keyType = 'string';
    protected $fillable = [
        'key', 'parent_key', 'kind', 'kode', 'uraian',
        'vol1', 'sat1', 'vol2', 'sat2', 'vol3', 'sat3',
        'volume_total', 'satuan_total', 'harga_satuan', 'jumlah', 'pagu_rkakl',
        'status', 'catatan',
        'fungsi', 'sub_fungsi', 'kewenangan', 'lokasi', 'kode_ib',
        'flag_manual', 'flag_auto', 'jenis_biaya', 'sifat_biaya',
    ];

    public function children()
    {
        return $this->hasMany(Node::class, 'parent_key', 'key');
    }

    public function parent()
    {
        return $this->belongsTo(Node::class, 'parent_key', 'key');
    }
}
