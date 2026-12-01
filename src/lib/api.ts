// Wrapper fetch ke backend SQLite lokal (via proxy Vite /api -> localhost:3001).
// Kalau backend mati, lempar error supaya store bisa fallback ke mock in-memory.

import type { LookupRow, RabItem } from '../types';

export interface ApiNode extends RabItem {
  parentKey: string | null;
  catatan?: string;
  // Meta form Rekam (disimpan di level KRO)
  fungsi?: string;
  subFungsi?: string;
  kewenangan?: string;
  lokasi?: string;
  kodeIb?: string;
  flagManual?: boolean;
  flagAuto?: boolean;
  // Meta form Rekam Komponen (ala SAKTI)
  jenisBiaya?: string;
  sifatBiaya?: string;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((body as { error?: string }).error || `HTTP ${r.status}`);
  return body as T;
}

export const api = {
  health: () => req<{ ok: boolean; nodes: number }>('/api/health'),
  listNodes: async (): Promise<ApiNode[]> => {
    const b = await req<{ data: ApiNode[] }>('/api/nodes');
    return b.data;
  },
  createNode: async (payload: Partial<ApiNode> & { parentKey?: string | null; uraian: string }) => {
    const b = await req<{ data: ApiNode }>('/api/nodes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return b.data;
  },
  updateNode: async (key: string, patch: Partial<ApiNode>) => {
    const b = await req<{ data: ApiNode }>(`/api/nodes/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
    return b.data;
  },
  setStatus: async (key: string, status: string, catatan = '') => {
    const b = await req<{ data: ApiNode }>(`/api/nodes/${encodeURIComponent(key)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status, catatan }),
    });
    return b.data;
  },
  removeNode: async (key: string) => {
    const b = await req<{ ok: boolean }>(`/api/nodes/${encodeURIComponent(key)}`, { method: 'DELETE' });
    return b;
  },
  audit: async (nodeKey?: string) => {
    const q = nodeKey ? `?nodeKey=${encodeURIComponent(nodeKey)}` : '';
    const b = await req<{ data: AuditRow[] }>(`/api/audit${q}`);
    return b.data;
  },
  masters: async (type?: string): Promise<LookupRow[]> => {
    const q = type ? `?type=${encodeURIComponent(type)}` : '';
    const b = await req<{ data: LookupRow[] }>(`/api/masters${q}`);
    return b.data;
  },
  reset: () => req<{ ok: boolean }>('/api/reset', { method: 'POST' }),
};

export interface AuditRow {
  id: number;
  node_key: string;
  aksi: string;
  dari_status: string | null;
  ke_status: string | null;
  catatan: string;
  created_at: string;
}

// Rakitan flat list backend -> tree RabItem untuk RuhTable.
export function buildTree(flat: ApiNode[]): RabItem[] {
  const byKey = new Map<string, RabItem & { parentKey?: string | null }>();
  const roots: RabItem[] = [];
  for (const f of flat) byKey.set(f.key, { ...f, children: [] });
  for (const f of flat) {
    const node = byKey.get(f.key)!;
    if (f.parentKey && byKey.has(f.parentKey)) {
      const p = byKey.get(f.parentKey)!;
      p.children = [...(p.children ?? []), node];
    } else {
      roots.push(node);
    }
  }
  return roots;
}
