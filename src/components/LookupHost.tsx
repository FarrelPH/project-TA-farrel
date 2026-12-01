import { useEffect, useState } from 'react';
import LookupModal from './LookupModal';
import { useRkkStore } from '../stores/useRkkStore';
import type { LookupRow } from '../types';
import { api } from '../lib/api';
import {
  MASTER_AKUN,
  MASTER_KEGIATAN,
  MASTER_KOMPONEN,
  MASTER_KRO,
  MASTER_LOKASI,
  MASTER_PROGRAM,
  MASTER_RO,
  MASTER_SUB_KOMPONEN,
} from '../mocks/rkkMock';

const FALLBACK: Record<string, LookupRow[]> = {
  program: MASTER_PROGRAM,
  kegiatan: MASTER_KEGIATAN,
  kro: MASTER_KRO,
  ro: MASTER_RO,
  komponen: MASTER_KOMPONEN,
  subkomponen: MASTER_SUB_KOMPONEN,
  subKomponen: MASTER_SUB_KOMPONEN,
  akun: MASTER_AKUN,
  lokasi: MASTER_LOKASI,
};

// Lookup master: ambil dari SQLite bila online, fallback ke mock bila backend mati.
export default function LookupHost() {
  const { lookupOpen, lookupTarget, lookupTitle, pickLookup, closeLookup, backendOnline } = useRkkStore();
  const [remote, setRemote] = useState<LookupRow[] | null>(null);

  useEffect(() => {
    if (!lookupOpen || !backendOnline || !lookupTarget) {
      setRemote(null);
      return;
    }
    const typeMap: Record<string, string> = {
      program: 'program', kegiatan: 'kegiatan', kro: 'kro', ro: 'ro',
      komponen: 'komponen', subKomponen: 'subkomponen', akun: 'akun', lokasi: 'lokasi',
    };
    const t = typeMap[lookupTarget];
    if (!t) return;
    api.masters(t).then(setRemote).catch(() => setRemote(null));
  }, [lookupOpen, lookupTarget, backendOnline]);

  const rows = remote ?? FALLBACK[lookupTarget ?? ''] ?? MASTER_LOKASI;

  return (
    <LookupModal
      open={lookupOpen}
      title={lookupTitle || 'Pilih Data'}
      rows={rows}
      onPick={pickLookup}
      onClose={closeLookup}
    />
  );
}
