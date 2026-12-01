<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Tabel AI: vektor embedding (pgvector), log kemiripan, dan hasil klasterisasi.
// Kolom `vector` harus dibuat via SQL mentah — Laravel tidak kenal tipe `vector`.
return new class extends Migration
{
    public function up(): void
    {
        DB::statement('CREATE EXTENSION IF NOT EXISTS vector');

        Schema::create('embeddings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kegiatan_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->string('model_name');
            $table->timestamps();

            $table->unique(['kegiatan_id', 'model_name']);
        });
        // vector(384) — 384 dimensi hasil model paraphrase-multilingual-MiniLM-L12-v2
        DB::statement('ALTER TABLE embeddings ADD COLUMN vector vector(384)');

        Schema::create('similarity_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usulan_id')->constrained('usulan')->cascadeOnDelete();
            $table->foreignId('kegiatan_a_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->foreignId('kegiatan_b_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->double('score');
            $table->string('model_name');
            $table->timestamp('created_at')->useCurrent();

            $table->index(['usulan_id', 'score']);
        });

        Schema::create('cluster_runs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('usulan_id')->constrained('usulan')->cascadeOnDelete();
            $table->string('model_name');
            $table->double('threshold');
            $table->string('algorithm')->default('agglomerative-cosine');
            $table->integer('jumlah_cluster')->default(0);
            $table->timestamp('created_at')->useCurrent();

            $table->index('usulan_id');
        });

        Schema::create('cluster_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cluster_run_id')->constrained('cluster_runs')->cascadeOnDelete();
            $table->integer('cluster_label');          // nomor klaster 1,2,3...
            $table->foreignId('kegiatan_id')->constrained('kegiatan')->cascadeOnDelete();
            $table->double('score_to_centroid')->nullable();
            $table->timestamps();

            $table->index(['cluster_run_id', 'cluster_label']);
            $table->unique(['cluster_run_id', 'kegiatan_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('cluster_members');
        Schema::dropIfExists('cluster_runs');
        Schema::dropIfExists('similarity_logs');
        Schema::dropIfExists('embeddings');
        DB::statement('DROP EXTENSION IF EXISTS vector');
    }
};
