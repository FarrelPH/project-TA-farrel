<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AuditLog extends Model
{
    protected $table = 'audit_logs';
    public $timestamps = false;
    protected $fillable = ['node_key', 'aksi', 'dari_status', 'ke_status', 'catatan', 'created_at'];
}
