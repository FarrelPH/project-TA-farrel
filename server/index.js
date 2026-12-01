// REST API lokal e-RKK — node:http + node:sqlite, tanpa npm install tambahan.
// Endpoint:
//   GET  /api/health
//   GET  /api/nodes            -> flat list (frontend merakit jadi tree)
//   POST /api/nodes            -> tambah node di bawah parentKey
//   PUT  /api/nodes/:key       -> ubah field / status (dicatat di audit_log)
//   POST /api/nodes/:key/status -> koreksi dospem {status, catatan}
//   DELETE /api/nodes/:key     -> hapus + seluruh turunan
//   GET  /api/audit?nodeKey=   -> riwayat koreksi
//   GET  /api/masters?type=    -> master lookup
//   POST /api/reset            -> kembalikan ke seed awal (untuk demo)

import http from 'node:http';
import { db, seedIfEmpty, seedAll, toCamel, ALLOWED, logAudit } from './db.js';

const PORT = process.env.PORT || 3001;
seedIfEmpty();

const KIND_ORDER = ['program', 'kegiatan', 'kro', 'ro', 'komponen', 'subkomponen', 'akun', 'item'];
const nextKind = (k) => {
  const i = KIND_ORDER.indexOf(k);
  return i >= 0 && i < KIND_ORDER.length - 1 ? KIND_ORDER[i + 1] : null;
};
function nextChildKode(parentKode, existing) {
  const prefix = parentKode ? `${parentKode}.` : '';
  let max = 0;
  for (const k of existing) {
    if (!k.startsWith(prefix)) continue;
    const tail = k.slice(prefix.length);
    if (!/^0\d{1,2}$/.test(tail)) continue;
    const n = Number(tail);
    if (n > max) max = n;
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 2_000_000) reject(new Error('body too large')); });
    req.on('end', () => {
      if (!s) return resolve({});
      try { resolve(JSON.parse(s)); } catch { reject(new Error('JSON tidak valid')); }
    });
    req.on('error', reject);
  });
}

function rowByKey(key) {
  return db.prepare('SELECT * FROM nodes WHERE key = ?').get(key);
}
function childrenKodes(parentKey) {
  return db.prepare('SELECT kode FROM nodes WHERE parent_key = ?').all(parentKey).map((r) => r.kode);
}
function descKeys(rootKey) {
  // kumpulkan root + semua turunan (untuk hapus cascade manual)
  const out = [rootKey];
  const q = [rootKey];
  while (q.length) {
    const p = q.pop();
    const kids = db.prepare('SELECT key FROM nodes WHERE parent_key = ?').all(p);
    for (const k of kids) { out.push(k.key); q.push(k.key); }
  }
  return out;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;

  try {
    // ---------- health ----------
    if (p === '/api/health' && req.method === 'GET') {
      const c = db.prepare('SELECT COUNT(*) AS c FROM nodes').get().c;
      return send(res, 200, { ok: true, nodes: c, db: 'data/rkk.db' });
    }

    // ---------- list nodes (flat) ----------
    if (p === '/api/nodes' && req.method === 'GET') {
      const rows = db.prepare('SELECT * FROM nodes').all().map(toCamel);
      return send(res, 200, { data: rows });
    }

    // ---------- create ----------
    if (p === '/api/nodes' && req.method === 'POST') {
      const b = await readBody(req);
      if (!b.uraian || String(b.uraian).trim().length < 4)
        return send(res, 400, { error: 'Uraian minimal 4 karakter.' });
      let parent = null, kind = b.kind || null, kode = b.kode || '';
      if (b.parentKey) {
        parent = rowByKey(b.parentKey);
        if (!parent) return send(res, 404, { error: 'Induk tidak ditemukan.' });
        kind = kind || nextKind(parent.kind);
        if (!kind) return send(res, 400, { error: 'Item RAB sudah level paling dalam.' });
        // Item RAB memang tanpa kode (kolom Kode tampil '—'); level lain ikut pola SAKTI.
        if (!kode && kind !== 'item') kode = nextChildKode(parent.kode, childrenKodes(parent.key));
      } else if (!kind) {
        return send(res, 400, { error: 'parentKey / kind wajib diisi.' });
      }
      const key = b.key || `${kind}-${Date.now().toString(36)}`;
      db.prepare(`INSERT INTO nodes
        (key, parent_key, kind, kode, uraian, vol1, sat1, vol2, sat2, vol3, sat3,
         volume_total, satuan_total, harga_satuan, jumlah, pagu_rkakl, status, catatan,
         fungsi, sub_fungsi, kewenangan, lokasi, kode_ib, flag_manual, flag_auto,
         jenis_biaya, sifat_biaya)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        key, parent ? parent.key : null, kind, kode, String(b.uraian).trim(),
        b.vol1 ?? b.volumeTotal ?? null, b.sat1 ?? null, b.vol2 ?? null, b.sat2 ?? null,
        b.vol3 ?? null, b.sat3 ?? null,
        b.volumeTotal ?? b.vol1 ?? null, b.satuanTotal ?? b.sat1 ?? '',
        b.hargaSatuan ?? null, b.jumlah ?? 0, b.paguRkakl ?? null,
        b.status ?? 'DRAFT', b.catatan ?? '',
        b.fungsi ?? null, b.subFungsi ?? null, b.kewenangan ?? null, b.lokasi ?? null,
        b.kodeIb ?? null, b.flagManual ? 1 : 0, b.flagAuto === false ? 0 : 1,
        b.jenisBiaya ?? null, b.sifatBiaya ?? null);
      logAudit(key, 'CREATE', null, b.status ?? 'DRAFT', b.catatan ?? '');
      return send(res, 201, { data: toCamel(rowByKey(key)) });
    }

    // ---------- update umum ----------
    const putM = p.match(/^\/api\/nodes\/([^/]+)$/);
    if (putM && req.method === 'PUT') {
      const key = decodeURIComponent(putM[1]);
      const cur = rowByKey(key);
      if (!cur) return send(res, 404, { error: 'Data tidak ditemukan.' });
      const b = await readBody(req);
      const dari = cur.status;
      const ke = b.status ?? dari;
      if (ke !== dari) {
        const ok = (ALLOWED[dari] || []).includes(ke);
        if (!ok) return send(res, 400, { error: `Alur ${dari} -> ${ke} tidak diizinkan. Boleh: ${(ALLOWED[dari] || []).join(', ') || '-'}` });
        if ((ke === 'DITOLAK' || ke === 'DRAFT') && !(b.catatan ?? cur.catatan))
          return send(res, 400, { error: 'Catatan koreksi wajib diisi saat menolak / mengembalikan ke DRAFT.' });
      }
      db.prepare(`UPDATE nodes SET uraian=COALESCE(?,?,uraian), kode=COALESCE(?,?,kode),
        vol1=?, sat1=?, vol2=?, sat2=?, vol3=?, sat3=?,
        volume_total=?, satuan_total=?, harga_satuan=?, jumlah=?, pagu_rkakl=?,
        status=?, catatan=?, fungsi=?, sub_fungsi=?, kewenangan=?, lokasi=?,
        kode_ib=?, flag_manual=?, flag_auto=?, jenis_biaya=?, sifat_biaya=?,
        updated_at=datetime('now','localtime') WHERE key=?`).run(
        b.uraian ?? null, null, b.kode ?? null, null,
        b.vol1 ?? cur.vol1, b.sat1 ?? cur.sat1, b.vol2 ?? cur.vol2, b.sat2 ?? cur.sat2,
        b.vol3 ?? cur.vol3, b.sat3 ?? cur.sat3,
        b.volumeTotal ?? cur.volume_total, b.satuanTotal ?? cur.satuan_total,
        b.hargaSatuan ?? cur.harga_satuan, b.jumlah ?? cur.jumlah, b.paguRkakl ?? cur.pagu_rkakl,
        ke, b.catatan ?? cur.catatan ?? '',
        b.fungsi ?? cur.fungsi ?? null, b.subFungsi ?? cur.sub_fungsi ?? null,
        b.kewenangan ?? cur.kewenangan ?? null, b.lokasi ?? cur.lokasi ?? null,
        b.kodeIb ?? cur.kode_ib ?? null,
        b.flagManual !== undefined ? (b.flagManual ? 1 : 0) : (cur.flag_manual ?? 0),
        b.flagAuto !== undefined ? (b.flagAuto ? 1 : 0) : (cur.flag_auto ?? 1),
        b.jenisBiaya ?? cur.jenis_biaya ?? null, b.sifatBiaya ?? cur.sifat_biaya ?? null,
        key);
      logAudit(key, ke !== dari ? 'STATUS' : 'UPDATE', ke !== dari ? dari : null, ke !== dari ? ke : null, b.catatan ?? '');
      return send(res, 200, { data: toCamel(rowByKey(key)) });
    }

    // ---------- koreksi status eksplisit (untuk halaman Persetujuan) ----------
    const stM = p.match(/^\/api\/nodes\/([^/]+)\/status$/);
    if (stM && req.method === 'POST') {
      const key = decodeURIComponent(stM[1]);
      const cur = rowByKey(key);
      if (!cur) return send(res, 404, { error: 'Data tidak ditemukan.' });
      const b = await readBody(req);
      const ke = b.status;
      if (!ke) return send(res, 400, { error: 'Field status wajib.' });
      const ok = (ALLOWED[cur.status] || []).includes(ke);
      if (!ok) return send(res, 400, { error: `Alur ${cur.status} -> ${ke} tidak diizinkan. Boleh: ${(ALLOWED[cur.status] || []).join(', ') || '-'}` });
      if ((ke === 'DITOLAK' || (ke === 'DRAFT' && cur.status !== 'DRAFT')) && !String(b.catatan || '').trim())
        return send(res, 400, { error: 'Catatan koreksi wajib diisi.' });
      db.prepare(`UPDATE nodes SET status=?, catatan=?, updated_at=datetime('now','localtime') WHERE key=?`)
        .run(ke, String(b.catatan || '').trim(), key);
      logAudit(key, 'KOREKSI', cur.status, ke, String(b.catatan || ''));
      return send(res, 200, { data: toCamel(rowByKey(key)) });
    }

    // ---------- delete cascade ----------
    if (putM && req.method === 'DELETE') {
      const key = decodeURIComponent(putM[1]);
      const cur = rowByKey(key);
      if (!cur) return send(res, 404, { error: 'Data tidak ditemukan.' });
      const keys = descKeys(key).reverse();
      const del = db.prepare('DELETE FROM nodes WHERE key = ?');
      for (const k of keys) del.run(k);
      logAudit(key, 'DELETE', cur.status, null, `${cur.kode} — ${cur.uraian} (+${keys.length - 1} turunan)`);
      return send(res, 200, { ok: true, deleted: keys.length });
    }

    // ---------- audit ----------
    if (p === '/api/audit' && req.method === 'GET') {
      const nk = url.searchParams.get('nodeKey');
      const rows = nk
        ? db.prepare('SELECT * FROM audit_log WHERE node_key = ? ORDER BY id DESC LIMIT 200').all(nk)
        : db.prepare('SELECT * FROM audit_log ORDER BY id DESC LIMIT 200').all();
      return send(res, 200, { data: rows });
    }

    // ---------- masters ----------
    if (p === '/api/masters' && req.method === 'GET') {
      const t = url.searchParams.get('type');
      const rows = t
        ? db.prepare('SELECT kode, deskripsi, extra FROM masters WHERE type = ? ORDER BY kode').all(t)
        : db.prepare('SELECT type, kode, deskripsi, extra FROM masters ORDER BY type, kode').all();
      return send(res, 200, { data: rows });
    }

    // ---------- reset demo ----------
    if (p === '/api/reset' && req.method === 'POST') {
      seedAll();
      return send(res, 200, { ok: true });
    }

    return send(res, 404, { error: 'Endpoint tidak dikenal: ' + p });
  } catch (e) {
    return send(res, 500, { error: String(e.message || e) });
  }
});

server.listen(PORT, () => {
  console.log(`[e-RKK] backend SQLite jalan di http://localhost:${PORT}`);
  console.log(`[e-RKK] DB file: data/rkk.db`);
});
