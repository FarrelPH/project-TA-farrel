<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// similarity_logs juga menjadi lintas prodi — usulan_id dibuat nullable + tambah tahun.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('similarity_logs', function (Blueprint $table) {
            $table->dropForeign(['usulan_id']);
            $table->dropIndex(['usulan_id_score']);
            $table->unsignedBigInteger('usulan_id')->nullable()->change();
            $table->integer('tahun')->default(2026)->after('usulan_id');
            $table->index(['tahun', 'score']);
        });
    }

    public function down(): void
    {
        Schema::table('similarity_logs', function (Blueprint $table) {
            $table->dropIndex(['tahun_score']);
            $table->dropColumn('tahun');
            $table->unsignedBigInteger('usulan_id')->nullable(false)->change();
        });
    }
};
