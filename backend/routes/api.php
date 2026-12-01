<?php

use App\Http\Controllers\ClusteringController;
use App\Http\Controllers\KegiatanController;
use App\Http\Controllers\NodeController;
use Illuminate\Support\Facades\Route;

// API e-RKK — kontrak identik dengan server/index.js (Node) supaya frontend tidak berubah.
Route::get('/health', [NodeController::class, 'health']);

Route::get('/nodes', [NodeController::class, 'index']);
Route::post('/nodes', [NodeController::class, 'store']);
Route::put('/nodes/{key}', [NodeController::class, 'update']);
Route::delete('/nodes/{key}', [NodeController::class, 'destroy']);
Route::post('/nodes/{key}/status', [NodeController::class, 'updateStatus']);

Route::get('/audit', [NodeController::class, 'audit']);
Route::get('/masters', [NodeController::class, 'masters']);
Route::post('/reset', [NodeController::class, 'reset']);

// Kegiatan RKAKL + versioning revisi
Route::get('/kegiatan', [KegiatanController::class, 'index']);
Route::get('/kegiatan/versi/{prodiKode}', [KegiatanController::class, 'versi']);
Route::post('/kegiatan', [KegiatanController::class, 'store']);
Route::post('/kegiatan/revisi', [KegiatanController::class, 'buatRevisi']);
Route::delete('/kegiatan/{id}', [KegiatanController::class, 'destroy']);

// Klasterisasi kemiripan (memanggil Python AI service)
Route::post('/clustering/run', [ClusteringController::class, 'run']);
Route::get('/clustering/hasil', [ClusteringController::class, 'hasil']);
Route::get('/clustering/similarity', [ClusteringController::class, 'similarity']);
Route::get('/clustering/riwayat', [ClusteringController::class, 'riwayat']);
