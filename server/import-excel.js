// Impor dataset RKK_2026_693472_All.xlsx (sheet Rev1) ke SQLite lokal.
// Membangun ulang tree Program→…→Item + mengisi master lookup dari data asli.
// Cara pakai: npm run import-excel [path-ke-xlsx]
// Default: data/RKK_2026_693472_All.xlsx

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';
import { db, ensureMasters, logAudit } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const XLSX_PATH = process.argv[2] || path.join(__dirname, '..', 'data', 'RKK_2026_693472_All.xlsx');

const KIND_ORDER = ['program', 'kegiatan', 'kro', 'ro', 'komponen', 'subkomponen', 'akun', 'item'];
const KIND_IDX = Object.fromEntries(KIND_ORDER.map((k, i) => [k, i]));

function classify(kode) {
  if (kode == null || kode === '') return 'item';
  const s = String(kode).trim();
  if (/^\d{3}\.\d{2}\.[A-Z]{2}$/.test(s)) return 'program';
  if (/^\d{4}$/.test(s)) return 'kegiatan';
  if (/^\d{4}\.[A-Z]+$/.test(s)) return 'kro';
  if (/^\d{4}\.[A-Z]+\..+$/.test(s)) return 'ro';
  if (/^\d{3}$/.test(s)) return 'komponen';
  if (/^[A-Z]{1,2}$/.test(s)) return 'subkomponen';
  if (/^\d{6}$/.test(s)) return 'akun';
  return 'UNKNOWN';
}

const clean = (v) => String(v ?? '').replace(/ /g, ' ').trim();
const san = (s) => String(s).replace(/[^A-Za-z0-9]/g, '') || 'x';

const wb = XLSX.readFile(XLSX_PATH);
const sheet = wb.Sheets['Rev1'] || wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
console.log(`[import] ${XLSX_PATH} — ${rows.length - 1} baris data (header: ${JSON.stringify(rows[0].slice(0, 8))})`);

// Bangun ulang dari nol (data contoh lama diganti data asli)
db.prepare('DELETE FROM audit_log').run();
db.prepare('DELETE FROM nodes').run();
ensureMasters();

const ins = db.prepare(`INSERT INTO nodes
  (key, parent_key, kind, kode, uraian, vol1, sat1, volume_total, satuan_total,
   harga_satuan, jumlah, status, catatan, kode_ib)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const upMaster = db.prepare('INSERT OR REPLACE INTO masters (type, kode, deskripsi, extra) VALUES (?,?,?,?)');

const stack = []; // {kind, key}
const seenKey = new Set();
const seenMaster = new Set();
const itemNo = new Map();
let skipped = 0;

function uniqueKey(base) {
  let k = base, n = 2;
  while (seenKey.has(k)) k = `${base}-${n++}`;
  seenKey.add(k);
  return k;
}

for (let i = 1; i < rows.length; i++) {
  const r = rows[i];
  const kind = classify(r[0]);
  if (kind === 'UNKNOWN') { skipped++; console.log(`[import] baris ${i + 1} tak dikenal: ${JSON.stringify(r.slice(0, 2))}`); continue; }
  const uraian = clean(r[1]);
  if (!uraian) { skipped++; continue; }
  const vol = r[2] ?? null, sat = clean(r[3]), harga = r[4] ?? null, jumlah = r[5] ?? null;

  if (kind === 'item') {
    // Item menempel pada akun terdekat di stack
    let p = null;
    for (let s = stack.length - 1; s >= 0; s--) {
      if (stack[s].kind === 'akun') { p = stack[s]; break; }
    }
    if (!p) { skipped++; console.log(`[import] baris ${i + 1} item tanpa induk akun: ${uraian.slice(0, 60)}`); continue; }
    const n = (itemNo.get(p.key) || 0) + 1;
    itemNo.set(p.key, n);
    const key = uniqueKey(`${p.key}__item-${n}`);
    ins.run(key, p.key, 'item', '', uraian,
      vol, sat || null, vol, sat, harga, jumlah,
      'DIAJUKAN', 'Impor RKK_2026_693472_All.xlsx (Rev1)', null);
    continue;
  }

  while (stack.length && KIND_IDX[stack[stack.length - 1].kind] >= KIND_IDX[kind]) stack.pop();
  const parent = stack.length ? stack[stack.length - 1] : null;
  const kode = String(r[0]).trim();
  const key = uniqueKey(parent ? `${parent.key}__${kind}-${san(kode)}` : `${kind}-${san(kode)}`);
  const kodeIb = r[7] != null && String(r[7]).trim() !== '' ? String(r[7]).trim() : null;
  ins.run(key, parent ? parent.key : null, kind, kode, uraian,
    vol, sat || null, vol, sat, harga, jumlah,
    'DIAJUKAN', 'Impor RKK_2026_693472_All.xlsx (Rev1)', kodeIb);
  stack.push({ kind, key });

  const mk = kind + '|' + kode;
  if (!seenMaster.has(mk)) {
    seenMaster.add(mk);
    const type = kind === 'subkomponen' ? 'subkomponen' : kind;
    if (['program', 'kegiatan', 'kro', 'ro', 'komponen', 'subkomponen', 'akun'].includes(type)) {
      upMaster.run(type, kode, uraian, '');
    }
  }
}

const c = db.prepare('SELECT COUNT(*) AS c FROM nodes').get().c;
const roots = db.prepare("SELECT kind, kode FROM nodes WHERE parent_key IS NULL").all();
logAudit(roots[0] ? db.prepare('SELECT key AS k FROM nodes WHERE parent_key IS NULL LIMIT 1').get().k : '-', 'IMPORT', null, 'DIAJUKAN', `Impor ${c} node dari RKK_2026_693472_All.xlsx`);
console.log(`[import] selesai: ${c} node, dilewati: ${skipped}`);
console.log('[import] akar:', roots.map((x) => `${x.kind}:${x.kode}`).join(' | '));
