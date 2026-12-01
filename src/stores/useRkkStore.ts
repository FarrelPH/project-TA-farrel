import { create } from 'zustand';
import type { HierarchySelection, LookupRow, RabItem } from '../types';
import { findFirstKind, findNode, insertChild, nextChildKode, nextKind, KIND_LABEL } from '../types';
import { RUH_TREE } from '../mocks/rkkMock';
import { api, buildTree, type AuditRow } from '../lib/api';

export type LookupTarget =
  | 'program'
  | 'kegiatan'
  | 'kro'
  | 'ro'
  | 'komponen'
  | 'subKomponen'
  | 'akun'
  | 'lokasi';

export interface ChildDraft {
  uraian: string;
  volumeTotal: number | null;
  satuanTotal: string;
  status?: RabItem['status'];
  lokasi?: string;
  kewenangan?: string;
  kodeIb?: string;
  paguRkakl?: number | null;
}

interface RkkState {
  tahun: string;
  satkerKode: string;
  satkerNama: string;
  rows: RabItem[];
  selection: HierarchySelection;
  rekamOpen: boolean;
  rabOpen: boolean;
  rabParentKey: string | null;
  rekamRoOpen: boolean;
  rekamRoParentKey: string | null;
  rekamKomponenOpen: boolean;
  rekamKomponenParentKey: string | null;
  lookupOpen: boolean;
  lookupTarget: LookupTarget | null;
  lookupTitle: string;
  editingItem: RabItem | null;
  lokasi: string;
  focusKey: string | null;
  // --- backend SQLite lokal ---
  backendOnline: boolean;
  loading: boolean;
  loadError: string | null;
  audit: AuditRow[];
  auditLoading: boolean;
  refresh: () => Promise<void>;
  loadAudit: (nodeKey?: string) => Promise<void>;
  setNodeStatus: (key: string, status: RabItem['status'], catatan?: string) => Promise<void>;
  resetDemo: () => Promise<void>;
  setTahun: (t: string) => void;
  openRekam: () => void;
  closeRekam: () => void;
  openRekamRo: (parentKey: string) => void;
  closeRekamRo: () => void;
  openRekamKomponen: (parentKey: string) => void;
  closeRekamKomponen: () => void;
  saveKomponen: (parentKey: string, draft: KomponenDraft) => Promise<void>;
  openRab: (item?: RabItem | null, parentKey?: string | null) => void;
  closeRab: () => void;
  openLookup: (target: LookupTarget, title: string) => void;
  closeLookup: () => void;
  pickLookup: (row: LookupRow) => void;
  addChild: (parentKey: string, draft: ChildDraft) => Promise<void>;
  addItem: (item: RabItem, parentKey?: string | null) => Promise<void>;
  updateItem: (key: string, patch: Partial<RabItem>) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
  // Simpan jalur hierarki form Rekam (find-or-create per tingkat) lalu buka form Item RAB.
  rekamHierarchy: (meta: RekamMeta) => Promise<void>;
  setFocus: (key: string | null) => void;
}

const emptySelection: HierarchySelection = {
  program: { kode: '139.03.DK', deskripsi: 'Program Pendidikan Tinggi' },
  kegiatan: { kode: '7731', deskripsi: 'Penyediaan Dana Bantuan Operasional PTN Vokasi' },
  kro: null,
  ro: null,
  komponen: null,
  subKomponen: null,
  akun: null,
};

function removeDeep(nodes: RabItem[], key: string): RabItem[] {
  return nodes
    .filter((n) => n.key !== key)
    .map((n) => (n.children ? { ...n, children: removeDeep(n.children, key) } : n));
}

// Cari anak langsung dengan kind+kode yang sama (untuk find-or-create jalur Rekam).
function findChildByKode(rows: RabItem[], parentKey: string | null, kind: string, kode: string): RabItem | null {
  const pool = parentKey ? (findNode(rows, parentKey)?.children ?? []) : rows;
  return pool.find((n) => n.kind === kind && n.kode === kode && !n.isSummary) ?? null;
}

export interface RekamMeta {
  fungsi: string;
  subFungsi: string;
  kewenangan: string;
  volume: number | null;
  satuan: string;
  kodeIb: string;
  manualSub: boolean;
  autoValue: boolean;
  paguRkakl?: number | null;
}

export interface KomponenDraft {
  kode: string;
  uraian: string;
  jenisBiaya: string;
  sifatBiaya: string;
}

export const useRkkStore = create<RkkState>((set, get) => ({
  tahun: '2026',
  satkerKode: '693472',
  satkerNama: 'POLITEKNIK ELEKTRONIKA NEGERI SURABAYA',
  rows: RUH_TREE,
  selection: emptySelection,
  rekamOpen: false,
  rabOpen: false,
  rabParentKey: null,
  rekamRoOpen: false,
  rekamRoParentKey: null,
  rekamKomponenOpen: false,
  rekamKomponenParentKey: null,
  lookupOpen: false,
  lookupTarget: null,
  lookupTitle: '',
  editingItem: null,
  lokasi: 'KOTA SURABAYA',
  focusKey: null,
  backendOnline: false,
  loading: false,
  loadError: null,
  audit: [],
  auditLoading: false,

  // Ambil data dari SQLite lokal; kalau backend mati, tetap pakai mock in-memory.
  refresh: async () => {
    set({ loading: true, loadError: null });
    try {
      const flat = await api.listNodes();
      set({ rows: buildTree(flat), backendOnline: true, loading: false });
    } catch (e) {
      set({ backendOnline: false, loading: false, loadError: String((e as Error).message || e) });
    }
  },

  loadAudit: async (nodeKey) => {
    set({ auditLoading: true });
    try {
      const rows = await api.audit(nodeKey);
      set({ audit: rows, auditLoading: false });
    } catch {
      set({ audit: [], auditLoading: false });
    }
  },

  // Koreksi dospem: ganti status + wajibkan catatan saat tolak/kembalikan.
  setNodeStatus: async (key, status, catatan = '') => {
    if (!status) throw new Error('Status wajib diisi.');
    const cur = findNode(get().rows, key);
    await api.setStatus(key, status, catatan);
    set((s) => {
      const walk = (nodes: RabItem[]): RabItem[] =>
        nodes.map((n) =>
          n.key === key
            ? { ...n, status, catatan }
            : n.children
              ? { ...n, children: walk(n.children) }
              : n,
        );
      return { rows: walk(s.rows) };
    });
    await get().loadAudit(key).catch(() => undefined);
    if (!cur) await get().refresh().catch(() => undefined);
  },

  resetDemo: async () => {
    await api.reset();
    await get().refresh();
  },

  setTahun: (t) => set({ tahun: t }),

  // Form "1. Rekam KRO" (Gambar 1&2): pastikan jalur Program→Kegiatan→KRO ada
  // di database. Tingkat yang kodenya sudah ada dipakai ulang, yang belum
  // dibuatkan. Meta form (fungsi, kode IB, volume, flag) disimpan di node KRO,
  // KRO baru otomatis terseleksi sehingga tombol [2. Rekam RO] muncul.
  // Drill-down ke RO → Komponen → … dilakukan via tombol cascading di tabel.
  rekamHierarchy: async (meta) => {
    const sel = get().selection;
    const levels = [
      { kind: 'program', row: sel.program, label: 'Program' },
      { kind: 'kegiatan', row: sel.kegiatan, label: 'Kegiatan' },
      { kind: 'kro', row: sel.kro, label: 'KRO' },
    ] as const;
    const missing = levels.filter((l) => !l.row).map((l) => l.label);
    if (missing.length) throw new Error(`Belum dipilih: ${missing.join(', ')}. Klik tombol [...] pada baris tersebut.`);
    if (meta.volume != null && !(meta.volume > 0)) throw new Error('Volume harus lebih dari 0.');

    let online = true;
    let parentKey: string | null = null;
    const keys: Record<string, string> = {};
    for (const l of levels) {
      const row = l.row!;
      const desc = row.deskripsi?.trim() || `${KIND_LABEL[l.kind as keyof typeof KIND_LABEL] ?? l.kind} ${row.kode}`;
      const found = findChildByKode(get().rows, parentKey, l.kind, row.kode);
      if (found) {
        parentKey = found.key;
        keys[l.kind] = found.key;
        continue;
      }
      const key = `${l.kind}-${Date.now().toString(36)}${Math.floor(Math.random() * 999)}`;
      try {
        if (!online) throw new Error('offline');
        const saved = await api.createNode({
          parentKey,
          kind: l.kind as RabItem['kind'],
          kode: row.kode,
          uraian: desc,
          status: 'DRAFT',
        });
        const pk0 = parentKey;
        set((st) => ({
          rows: pk0 ? insertChild(st.rows, pk0, { ...saved, children: [] }) : [...st.rows, { ...saved, children: [] }],
        }));
        parentKey = saved.key;
      } catch {
        online = false;
        const node: RabItem = {
          key, kode: row.kode, uraian: desc, volumeTotal: null, satuanTotal: '',
          hargaSatuan: null, jumlah: 0, status: 'DRAFT', kind: l.kind as RabItem['kind'],
        };
        const pk = parentKey;
        set((st) => ({
          rows: pk ? insertChild(st.rows, pk, node) : [...st.rows, node],
          backendOnline: false,
        }));
        parentKey = key;
      }
      keys[l.kind] = parentKey;
    }

    // Meta form menempel di node KRO.
    const kroPatch = {
      volumeTotal: meta.volume,
      satuanTotal: meta.satuan,
      fungsi: meta.fungsi,
      subFungsi: meta.subFungsi,
      kewenangan: meta.kewenangan,
      lokasi: get().lokasi,
      kodeIb: meta.kodeIb,
      flagManual: meta.manualSub,
      flagAuto: meta.autoValue,
      paguRkakl: meta.paguRkakl ?? null,
    };
    try {
      if (!online) throw new Error('offline');
      const saved = await api.updateNode(keys.kro, kroPatch);
      set((s) => {
        const walk = (ns: RabItem[]): RabItem[] =>
          ns.map((n) => (n.key === keys.kro ? { ...n, ...saved } : n.children ? { ...n, children: walk(n.children) } : n));
        return { rows: walk(s.rows), backendOnline: true };
      });
    } catch {
      set((s) => {
        const walk = (ns: RabItem[]): RabItem[] =>
          ns.map((n) => (n.key === keys.kro ? { ...n, ...kroPatch } : n.children ? { ...n, children: walk(n.children) } : n));
        return { rows: walk(s.rows) };
      });
    }

    const kroKey = keys.kro;
    set({
      rekamOpen: false,
      focusKey: kroKey,
    });
  },
  openRekam: () => set({ rekamOpen: true }),
  closeRekam: () => set({ rekamOpen: false }),
  openRekamRo: (parentKey) => set({ rekamRoOpen: true, rekamRoParentKey: parentKey }),
  closeRekamRo: () => set({ rekamRoOpen: false, rekamRoParentKey: null }),
  openRekamKomponen: (parentKey) => set({ rekamKomponenOpen: true, rekamKomponenParentKey: parentKey }),
  closeRekamKomponen: () => set({ rekamKomponenOpen: false, rekamKomponenParentKey: null }),

  // Form "2. Rekam Komponen" ala SAKTI: find-or-create komponen berkode sama
  // di bawah RO induk, simpan Jenis + Sifat Biaya, lalu seleksi hasilnya.
  saveKomponen: async (parentKey, draft) => {
    if (!draft.kode.trim()) throw new Error('Pilih dulu Komponen via tombol [...].');
    if (draft.uraian.trim().length < 4) throw new Error('Uraian komponen minimal 4 karakter.');
    const found = findChildByKode(get().rows, parentKey, 'komponen', draft.kode.trim());
    const meta = { jenisBiaya: draft.jenisBiaya, sifatBiaya: draft.sifatBiaya };
    if (found) {
      try {
        const saved = await api.updateNode(found.key, { uraian: draft.uraian.trim(), ...meta });
        set((s) => {
          const walk = (ns: RabItem[]): RabItem[] =>
            ns.map((n) => (n.key === found.key ? { ...n, ...saved } : n.children ? { ...n, children: walk(n.children) } : n));
          return { rows: walk(s.rows), backendOnline: true };
        });
      } catch {
        set((s) => {
          const walk = (ns: RabItem[]): RabItem[] =>
            ns.map((n) => (n.key === found.key ? { ...n, uraian: draft.uraian.trim(), ...meta } : n.children ? { ...n, children: walk(n.children) } : n));
          return { rows: walk(s.rows) };
        });
      }
      set({ rekamKomponenOpen: false, rekamKomponenParentKey: null, focusKey: found.key });
      return;
    }
    try {
      const saved = await api.createNode({
        parentKey,
        kind: 'komponen',
        kode: draft.kode.trim(),
        uraian: draft.uraian.trim(),
        status: 'DRAFT',
        ...meta,
      });
      set((st) => ({
        rows: insertChild(st.rows, parentKey, { ...saved, children: [] }),
        rekamKomponenOpen: false,
        rekamKomponenParentKey: null,
        focusKey: saved.key,
        backendOnline: true,
      }));
    } catch {
      const key = `komponen-${Date.now().toString(36)}`;
      const node: RabItem = {
        key,
        kode: draft.kode.trim(),
        uraian: draft.uraian.trim(),
        volumeTotal: null,
        satuanTotal: '',
        hargaSatuan: null,
        jumlah: 0,
        status: 'DRAFT',
        kind: 'komponen',
        ...meta,
      };
      set((st) => ({
        rows: insertChild(st.rows, parentKey, node),
        rekamKomponenOpen: false,
        rekamKomponenParentKey: null,
        focusKey: key,
        backendOnline: false,
      }));
    }
  },
  openRab: (item, parentKey) =>
    set({ rabOpen: true, editingItem: item ?? null, rabParentKey: parentKey ?? null }),
  closeRab: () => set({ rabOpen: false, editingItem: null, rabParentKey: null }),
  setFocus: (key) => set({ focusKey: key }),
  openLookup: (target, title) => set({ lookupOpen: true, lookupTarget: target, lookupTitle: title }),
  closeLookup: () => set({ lookupOpen: false, lookupTarget: null }),
  pickLookup: (row) =>
    set((s) => {
      const sel = { ...s.selection };
      switch (s.lookupTarget) {
        case 'program':
          sel.program = row;
          sel.kegiatan = null;
          sel.kro = null;
          sel.ro = null;
          break;
        case 'kegiatan':
          sel.kegiatan = row;
          sel.kro = null;
          sel.ro = null;
          break;
        case 'kro':
          sel.kro = row;
          sel.ro = null;
          break;
        case 'ro':
          sel.ro = row;
          break;
        case 'komponen':
          sel.komponen = row;
          sel.subKomponen = null;
          break;
        case 'subKomponen':
          sel.subKomponen = row;
          sel.akun = null;
          break;
        case 'akun':
          sel.akun = row;
          break;
        case 'lokasi':
          return { selection: sel, lokasi: row.deskripsi, lookupOpen: false, lookupTarget: null };
        default:
          break;
      }
      return { selection: sel, lookupOpen: false, lookupTarget: null };
    }),
  // "Rekam RO": sisipkan satu record tepat di bawah node yang dipilih.
  // KODE mengikuti pola SAKTI — kode induk + nomor urut 3 digit, level berikutnya mengikuti KIND_ORDER.
  // Tersimpan ke SQLite bila backend online, kalau tidak fallback ke memori (mock lama).
  addChild: async (parentKey, draft) => {
    const s = get();
    const parent = findNode(s.rows, parentKey);
    const kind = parent ? nextKind(parent.kind) : null;
    if (!parent || !kind) return;
    try {
      const saved = await api.createNode({
        parentKey,
        uraian: draft.uraian,
        volumeTotal: draft.volumeTotal,
        satuanTotal: draft.satuanTotal,
        status: draft.status ?? 'DRAFT',
        lokasi: draft.lokasi,
        kewenangan: draft.kewenangan,
        kodeIb: draft.kodeIb,
        paguRkakl: draft.paguRkakl,
      });
      set((st) => ({
        rows: insertChild(st.rows, parentKey, { ...saved, children: [] }),
        rekamRoOpen: false,
        rekamRoParentKey: null,
        focusKey: saved.key,
        backendOnline: true,
      }));
    } catch {
      const kode = nextChildKode(
        parent.kode,
        (parent.children ?? []).map((c) => c.kode),
      );
      const key = `${kind}-${Date.now().toString(36)}`;
      const node: RabItem = {
        key,
        kode,
        uraian: draft.uraian,
        volumeTotal: draft.volumeTotal,
        satuanTotal: draft.satuanTotal,
        hargaSatuan: null,
        jumlah: 0,
        paguRkakl: draft.paguRkakl ?? null,
        status: draft.status ?? 'DRAFT',
        kind,
        lokasi: draft.lokasi,
        kewenangan: draft.kewenangan,
        kodeIb: draft.kodeIb,
      };
      set((st) => ({
        rows: insertChild(st.rows, parentKey, node),
        rekamRoOpen: false,
        rekamRoParentKey: null,
        focusKey: key,
        backendOnline: false,
      }));
    }
  },
  addItem: async (item, parentKey) => {
    // Sisipkan item di bawah akun terpilih (fallback: akun pertama).
    const target = parentKey ?? findFirstKind(get().rows, 'akun')?.key;
    if (!target) return;
    try {
      const saved = await api.createNode({
        parentKey: target,
        kind: 'item',
        kode: item.kode ?? '',
        uraian: item.uraian,
        vol1: item.vol1 ?? null,
        sat1: item.sat1 ?? '',
        vol2: item.vol2 ?? null,
        sat2: item.sat2 ?? '',
        vol3: item.vol3 ?? null,
        sat3: item.sat3 ?? '',
        volumeTotal: item.volumeTotal,
        satuanTotal: item.satuanTotal,
        hargaSatuan: item.hargaSatuan,
        jumlah: item.jumlah,
        status: item.status ?? 'DRAFT',
      });
      set((st) => ({
        rows: insertChild(st.rows, target, { ...saved, children: [] }),
        rabOpen: false,
        editingItem: null,
        rabParentKey: null,
        focusKey: saved.key,
        backendOnline: true,
      }));
    } catch {
      set((st) => ({
        rows: insertChild(st.rows, target, item),
        rabOpen: false,
        editingItem: null,
        rabParentKey: null,
        focusKey: item.key,
        backendOnline: false,
      }));
    }
  },
  updateItem: async (key, patch) => {
    try {
      const saved = await api.updateNode(key, {
        uraian: patch.uraian,
        kode: patch.kode,
        vol1: patch.vol1,
        sat1: patch.sat1,
        vol2: patch.vol2,
        sat2: patch.sat2,
        vol3: patch.vol3,
        sat3: patch.sat3,
        volumeTotal: patch.volumeTotal,
        satuanTotal: patch.satuanTotal,
        hargaSatuan: patch.hargaSatuan,
        jumlah: patch.jumlah,
        paguRkakl: patch.paguRkakl,
        status: patch.status,
        catatan: patch.catatan,
        fungsi: patch.fungsi,
        subFungsi: patch.subFungsi,
        kewenangan: patch.kewenangan,
        lokasi: patch.lokasi,
        kodeIb: patch.kodeIb,
        jenisBiaya: patch.jenisBiaya,
        sifatBiaya: patch.sifatBiaya,
      });
      set((s) => {
        const walk = (nodes: RabItem[]): RabItem[] =>
          nodes.map((n) =>
            n.key === key ? { ...n, ...saved } : n.children ? { ...n, children: walk(n.children) } : n,
          );
        return { rows: walk(s.rows), rabOpen: false, editingItem: null, backendOnline: true };
      });
    } catch {
      set((s) => {
        const walk = (nodes: RabItem[]): RabItem[] =>
          nodes.map((n) => (n.key === key ? { ...n, ...patch } : n.children ? { ...n, children: walk(n.children) } : n));
        return { rows: walk(s.rows), rabOpen: false, editingItem: null };
      });
    }
  },
  removeItem: async (key) => {
    try {
      await api.removeNode(key);
      set((s) => ({ rows: removeDeep(s.rows, key), backendOnline: true }));
    } catch {
      set((s) => ({ rows: removeDeep(s.rows, key) }));
    }
  },
}));
