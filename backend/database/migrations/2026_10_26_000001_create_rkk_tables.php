<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Pemindahan skema RUH dari SQLite (server/db.js) ke PostgreSQL.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('masters', function (Blueprint $table) {
            $table->string('type');
            $table->string('kode');
            $table->string('deskripsi');
            $table->string('extra')->default('');
            $table->primary(['type', 'kode']);
        });

        Schema::create('nodes', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->string('parent_key')->nullable();
            $table->string('kind');
            $table->string('kode')->default('');
            $table->string('uraian');
            $table->double('vol1')->nullable();
            $table->string('sat1')->nullable();
            $table->double('vol2')->nullable();
            $table->string('sat2')->nullable();
            $table->double('vol3')->nullable();
            $table->string('sat3')->nullable();
            $table->double('volume_total')->nullable();
            $table->string('satuan_total')->default('');
            $table->double('harga_satuan')->nullable();
            $table->double('jumlah')->nullable();
            $table->double('pagu_rkakl')->nullable();
            $table->string('status')->default('DRAFT');
            $table->string('catatan')->default('');
            $table->string('fungsi')->nullable();
            $table->string('sub_fungsi')->nullable();
            $table->string('kewenangan')->nullable();
            $table->string('lokasi')->nullable();
            $table->string('kode_ib')->nullable();
            $table->boolean('flag_manual')->default(false);
            $table->boolean('flag_auto')->default(true);
            $table->string('jenis_biaya')->nullable();
            $table->string('sifat_biaya')->nullable();
            $table->timestamps();

            $table->index('parent_key');
            $table->index('kind');
            $table->index('status');
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->string('node_key');
            $table->string('aksi');
            $table->string('dari_status')->nullable();
            $table->string('ke_status')->nullable();
            $table->string('catatan')->default('');
            $table->timestamp('created_at')->useCurrent();

            $table->index('node_key');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('nodes');
        Schema::dropIfExists('masters');
    }
};
