<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Data sumber clustering: kegiatan RKAKL per prodi (kode G1.a, G2.b, dst).
// `usulan` menyimpan versi revisi — revisi TIDAK menimpa, selalu bikin versi baru.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prodi', function (Blueprint $table) {
            $table->id();
            $table->string('kode')->unique();   // "G1", "G2"
            $table->string('nama');
            $table->timestamps();
        });

        Schema::create('usulan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prodi_id')->constrained('prodi')->cascadeOnDelete();
            $table->integer('tahun')->default(2026);
            $table->integer('versi')->default(1);   // Revisi 1, 2, 3...
            $table->string('status')->default('DRAFT');
            $table->string('catatan_revisi')->default('');
            $table->timestamps();

            $table->unique(['prodi_id', 'tahun', 'versi']);
            $table->index(['tahun', 'versi']);
        });

        Schema::create('kegiatan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usulan_id')->constrained('usulan')->cascadeOnDelete();
            $table->string('kode');                  // "G1.a", "G2.b.1"
            $table->string('uraian');
            $table->double('pagu')->default(0);
            $table->timestamps();

            $table->index('usulan_id');
            $table->index('kode');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kegiatan');
        Schema::dropIfExists('usulan');
        Schema::dropIfExists('prodi');
    }
};
