// Export tree RUH ke .xlsx — kolom persis dataset RKK_2026_693472_All.xlsx:
// Kode | Uraian | Vol | Sat | Harga | Jumlah (+ Pagu, Selisih, Status).
import * as XLSX from 'xlsx';
import type { RabItem } from '../types';

function flatRows(nodes: RabItem[]): (string | number | null)[][] {
  const out: (string | number | null)[][] = [];
  const walk = (ns: RabItem[]) => {
    for (const n of ns) {
      if (n.isSummary) continue;
      out.push([
        n.kode || '',
        n.uraian,
        n.volumeTotal ?? '',
        n.satuanTotal || '',
        n.hargaSatuan ?? '',
        n.jumlah ?? '',
        n.paguRkakl ?? '',
        n.paguRkakl != null ? n.paguRkakl - (n.jumlah ?? 0) : '',
        n.status ?? '',
      ]);
      if (n.children?.length) walk(n.children);
    }
  };
  walk(nodes);
  return out;
}

export function exportRuhExcel(rows: RabItem[], filename = 'RKK_2026_693472.xlsx') {
  const data = [['Kode', 'Uraian', 'Vol', 'Sat', 'Harga', 'Jumlah', 'Pagu', 'Selisih', 'Status'], ...flatRows(rows)];
  const ws = XLSX.utils.aoa_to_sheet(data);
  ws['!cols'] = [{ wch: 22 }, { wch: 70 }, { wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 14 }, { wch: 10 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'RKK');
  XLSX.writeFile(wb, filename);
}
