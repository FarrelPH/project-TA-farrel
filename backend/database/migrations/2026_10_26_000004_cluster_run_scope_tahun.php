<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// cluster_run tidak lagi terikat satu usulan — lingkup klasterisasi adalah
// SELURUH kegiatan lintas prodi untuk suatu tahun anggaran.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('cluster_runs', function (Blueprint $table) {
            $table->dropForeign(['usulan_id']);
            $table->dropIndex(['usulan_id']);
            $table->unsignedBigInteger('usulan_id')->nullable()->change();
            $table->integer('tahun')->default(2026)->after('usulan_id');
        });
    }

    public function down(): void
    {
        Schema::table('cluster_runs', function (Blueprint $table) {
            $table->dropColumn('tahun');
            $table->unsignedBigInteger('usulan_id')->nullable(false)->change();
        });
    }
};
