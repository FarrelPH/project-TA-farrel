import { HomeOutlined, FileTextOutlined } from '@ant-design/icons';
import RuhTable from '../components/RuhTable';
import RekamModal from '../components/RekamModal';
import RekamRoModal from '../components/RekamRoModal';
import RekamKomponenModal from '../components/RekamKomponenModal';
import RabModal from '../components/RabModal';
import LookupHost from '../components/LookupHost';
import { useRkkStore } from '../stores/useRkkStore';
import { formatRupiah } from '../types';

export default function BelanjaUsulan() {
  const { rows, satkerKode, tahun } = useRkkStore();
  const total = rows[0]?.jumlah ?? rows[0]?.paguRkakl ?? 0;

  return (
    <div>
      <div className="crumb-bar">
        <HomeOutlined />
        <span>Penganggaran</span>
        <span>›</span>
        <span>RUH</span>
        <span>›</span>
        <b>Belanja</b>
        <span className="spacer" />
        <span className="periode">Periode: 01 Jan {tahun} — 31 Des {tahun}</span>
        <span className="aktif-badge">• AKTIF</span>
      </div>

      <div className="ruh-card">
        <div className="ruh-card-head">
          <FileTextOutlined />
          <span>RUH Belanja — Rincian Usulan Harga</span>
          <span className="spacer" />
          <span className="ruh-card-info">
            Satker: <b>{satkerKode} / PENS</b> &nbsp;|&nbsp; TA: <b>{tahun}</b> &nbsp;|&nbsp; Total Pagu: <b>Rp {formatRupiah(total)}</b>
          </span>
        </div>
        <RuhTable />
      </div>

      <RekamModal />
      <RekamRoModal />
      <RekamKomponenModal />
      <RabModal />
      <LookupHost />
    </div>
  );
}
